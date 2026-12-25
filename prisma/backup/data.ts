import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";

/** Yang disimpan di cadangan. */
export const SAVED = [
  "AdminUser",
  "AdminCredential",
  "SecurityEvent",
  "Visitor",
  "VisitorCredential",
  "VisitorConsent",
  "SupportMessage",
] as const;

/** Yang sengaja tidak disimpan, dan alasannya. Tes memastikan tidak ada tabel yang terlewat. */
export const SKIPPED = {
  "disalin lagi dari src/content/ oleh npm run db:setup": [
    ...["CampusZone", "Hotspot", "TourCheckpoint", "Asset", "GuideCategory", "GuideOption"],
  ],
  "catatan anonim yang memang dihapus setelah 30 hari": [
    ...["AnonymousSession", "TourEvent", "AttendanceDemo", "GuideSelection"],
  ],
  "pertanyaan ke Ariya, yang memang dihapus setelah 90 hari": ["AssistantQuestion"],
  "berlaku sebentar; setelah pemulihan semua orang login lagi": [
    ...["AdminSession", "VisitorSession", "VisitorCode", "AuthAttempt"],
  ],
};

const LONG = { maxWait: 10_000, timeout: 600_000 }; // internet yang lambat

export const readBackup = (prisma: PrismaClient) =>
  prisma.$transaction(
    async (tx) => ({
      // Jam database, sama dengan yang dipakai catatan keamanan. `nextVisitorId` supaya nomor
      // pendaftar yang sudah dihapus tetap tidak dipakai lagi.
      ...(
        await tx.$queryRaw<[{ madeAt: Date; nextVisitorId: number }]>`
          SELECT now() AS "madeAt", (last_value + is_called::int)::int AS "nextVisitorId"
          FROM binusverse."Visitor_id_seq"`
      )[0],
      migrations: (
        await tx.$queryRaw<{ name: string }[]>`
          SELECT migration_name AS name FROM binusverse."_prisma_migrations"
          WHERE finished_at IS NOT NULL ORDER BY 1`
      ).map(({ name }) => name),
      admins: await tx.adminUser.findMany({
        include: { credential: true },
        orderBy: { id: "asc" },
      }),
      visitors: await tx.visitor.findMany({
        include: { credential: true, consents: true, messages: true },
        orderBy: { id: "asc" },
      }),
      events: await tx.securityEvent.findMany({ orderBy: { id: "asc" } }),
    }),
    // Semua tabel dibaca dari keadaan yang sama, walau ada yang mendaftar di tengahnya.
    { isolationLevel: "RepeatableRead", ...LONG },
  );

export type Backup = Awaited<ReturnType<typeof readBackup>>;

/** Waktu di JSON berupa teks, jadi dikembalikan menjadi Date. */
export const parseBackup = (text: string): Backup =>
  JSON.parse(text, (key, value) => (key.endsWith("At") && value ? new Date(value) : value));

/** Dicatat supaya pengingat mingguan berhenti dan tampil di /admin. */
export const record = (prisma: Pick<PrismaClient, "securityEvent">, kind: string, count: number) =>
  prisma.securityEvent.create({
    data: { id: randomUUID(), kind, detail: `${count} pendaftar` },
  });

/**
 * Yang akan terjadi kalau cadangannya dipulihkan. Hanya yang hilang yang dikembalikan; yang masih
 * ada tidak diubah, karena isinya bisa lebih baru.
 */
export async function plan(prisma: PrismaClient, backup: Backup) {
  const now = await readBackup(prisma);
  const newer = backup.migrations.filter((name) => !now.migrations.includes(name));
  if (newer.length > 0) {
    throw new Error(
      "Tabel di database ini lebih lama dari cadangannya. Jalankan npm run db:setup.",
    );
  }
  const ids = new Map(now.visitors.map((visitor) => [visitor.id, visitor.emailKey]));
  const emails = new Set(now.visitors.map((visitor) => visitor.emailKey));
  const names = new Set(now.admins.flatMap(({ id, username }) => [id, username]));
  // Kedua kalimat di bawah ditulis auth_service/routes.py dan auth_service/__main__.py.
  const deleted = new Set(
    now.events
      .filter(({ kind, createdAt }) => kind === "visitor_deleted" && createdAt > backup.madeAt)
      .map(({ detail }) => Number(/^ID (\d+) /.exec(detail)?.[1])),
  );
  const gone = backup.visitors.filter(({ id, emailKey }) => ids.get(id) !== emailKey);
  const missing = gone.filter(({ id, emailKey }) => !ids.has(id) && !emails.has(emailKey));
  /** Admin yang sengaja dihapus tidak dikembalikan; membuatnya lagi cukup dengan npm run admin. */
  const removed = new Set(
    now.events
      .filter(({ kind, createdAt }) => kind === "admin_account" && createdAt > backup.madeAt)
      .map(({ detail }) => /^(\S+) dihapus$/.exec(detail)?.[1]),
  );
  return {
    /** Hilang begitu saja, misalnya karena databasenya rusak atau diganti. */
    lost: missing.filter(({ id }) => !deleted.has(id)),
    /** Dihapus admin sesudah cadangan ini dibuat, mungkin karena diminta pemiliknya. */
    deleted: missing.filter(({ id }) => deleted.has(id)),
    /** Nomor atau emailnya sudah dipakai pendaftar yang baru. */
    taken: gone.filter((visitor) => !missing.includes(visitor)),
    admins: backup.admins.filter(
      ({ id, username }) => !names.has(id) && !names.has(username) && !removed.has(username),
    ),
    events: backup.events.filter(({ id }) => !now.events.some((event) => event.id === id)),
  };
}

/** Semuanya masuk, atau tidak sama sekali. */
export async function restore(
  prisma: PrismaClient,
  { nextVisitorId }: Backup,
  { visitors, admins, events }: Pick<Backup, "visitors" | "admins" | "events">,
) {
  const present = <T>(row: T | null): row is T => row !== null;
  await prisma.$transaction(async (tx) => {
    await tx.adminUser.createMany({
      data: admins.map(({ id, username, createdAt, updatedAt }) => ({
        ...{ id, username, createdAt, updatedAt },
      })),
    });
    await tx.adminCredential.createMany({
      data: admins.map(({ credential }) => credential).filter(present),
    });
    // Nomornya biasanya dibuat PostgreSQL sendiri. Di sini nomor lamanya yang dipakai.
    await tx.$executeRaw`
      INSERT INTO binusverse."Visitor"
        (id, name, email, email_key, phone, school, created_at, updated_at)
      OVERRIDING SYSTEM VALUE
      SELECT id, name, email, "emailKey", phone, school, "createdAt", "updatedAt"
      FROM json_to_recordset(${JSON.stringify(visitors)}::json) AS visitor
        (id int, name text, email text, "emailKey" text, phone text, school text,
         "createdAt" timestamp, "updatedAt" timestamp)`;
    await tx.visitorCredential.createMany({
      data: visitors.map(({ credential }) => credential).filter(present),
    });
    // Kolomnya disebut satu per satu: cadangan lama masih memuat umur, yang tidak disimpan lagi.
    await tx.visitorConsent.createMany({
      data: visitors.flatMap(({ consents }) =>
        consents.map(({ id, visitorId, policyVersion, agreedAt, createdAt, updatedAt }) => ({
          ...{ id, visitorId, policyVersion, agreedAt, createdAt, updatedAt },
        })),
      ),
    });
    // Cadangan dari sebelum ada chat Support tidak memuat pesan.
    await tx.supportMessage.createMany({
      data: visitors.flatMap(({ messages = [] }) => messages),
    });
    await tx.securityEvent.createMany({ data: events });
    await tx.$queryRaw`
      SELECT setval('binusverse."Visitor_id_seq"', GREATEST(
        nextval('binusverse."Visitor_id_seq"'), ${nextVisitorId}::bigint), false)::text`;
    await record(tx, "backup_restored", visitors.length);
  }, LONG);
}
