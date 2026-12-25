import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { after, before, test } from "node:test";
import { createPrisma } from "@/server/createPrisma";
import { SEED } from "../../prisma/seed/content";
import { ACCOUNTS, setUpAccount } from "../../prisma/accounts";
import { syncContent } from "../../prisma/seed/sync";
import { admin, adminUrl, closeDatabase, prepareDatabase, WEB, webUrl } from "./database";

before(prepareDatabase);
after(closeDatabase);

/** ERD v1.0, kolom demi kolom. created_at dan updated_at ada di semua tabel. */
const ERD: Record<string, string[]> = {
  CampusZone: ["id", "name", "description", "slug", "display_order", "is_published"],
  Hotspot: [
    ...["id", "zone_id", "title", "description", "position_x", "position_y", "position_z"],
    "is_published",
  ],
  TourCheckpoint: ["id", "zone_id", "title", "description", "sequence", "is_published"],
  Asset: ["id", "zone_id", "name", "asset_url", "asset_type", "version"],
  AnonymousSession: ["id", "expires_at"],
  TourEvent: ["id", "session_id", "checkpoint_id", "event_type"],
  AttendanceDemo: ["id", "session_id", "status", "checked_at"],
  GuideCategory: ["id", "name", "description", "display_order", "is_published"],
  GuideOption: [
    ...["id", "category_id", "parent_option_id", "title", "response_text", "display_order"],
    "is_published",
  ],
  GuideSelection: ["id", "session_id", "option_id", "selected_at"],
};
/**
 * Akun admin dan pengunjung (auth_service/), dan pertanyaan ke Ariya. Di ERD v1.0 akun baru disebut
 * namanya, tanpa kolom.
 */
const ACCOUNT_TABLES: Record<string, string[]> = {
  AdminUser: ["id", "username"],
  AdminCredential: ["admin_id", "password_hash"],
  AdminSession: ["id", "admin_id", "expires_at"],
  SecurityEvent: ["id", "kind", "detail", "notified_at"],
  AuthAttempt: ["id", "attempt_key"],
  AssistantQuestion: ["id", "question", "outcome", "sources"],
  Visitor: ["id", "name", "email", "email_key", "phone", "school"],
  VisitorCredential: ["visitor_id", "password_hash"],
  VisitorConsent: ["id", "visitor_id", "policy_version", "agreed_at"],
  VisitorSession: ["id", "visitor_id", "expires_at"],
  VisitorCode: ["id", "purpose", "email_key", "code_hash", "payload", "tries", "expires_at"],
  SupportMessage: ["id", "visitor_id", "from_admin", "body", "read_at"],
};
/** Tambahan di luar ERD v1.0 (K-12). */
const EXTRA: Record<string, string[]> = {
  Hotspot: ["image_url"],
  TourCheckpoint: ["position_x", "position_y", "position_z", "radius"],
  GuideOption: ["source_name", "source_url", "review_status", "reviewed_at", "content_version"],
};

test("migrasi di database kosong membuat tepat 10 tabel ERD dan 12 tabel tambahan (F-17)", async () => {
  const rows = await admin.$queryRaw<{ t: string; c: string }[]>`
    SELECT table_name AS t, column_name AS c FROM information_schema.columns
    WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      AND table_name <> '_prisma_migrations'`;
  const actual: Record<string, string[]> = {};
  for (const { t, c } of rows) (actual[t] ??= []).push(c);
  const expected = Object.fromEntries(
    Object.entries({ ...ERD, ...ACCOUNT_TABLES }).map(([table, columns]) => [
      table,
      [...columns, "created_at", "updated_at", ...(EXTRA[table] ?? [])].sort(),
    ]),
  );
  for (const columns of Object.values(actual)) columns.sort();
  assert.deepEqual(actual, expected);
});

test("hasil migrasi sama dengan schema.prisma, sampai tipe kolom dan index", () => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [
      ...["node_modules/prisma/build/index.js", "migrate", "diff", "--exit-code"],
      ...["--from-config-datasource", "--to-schema", "prisma/schema.prisma"],
    ],
    { env: { ...process.env, DATABASE_ADMIN_URL: adminUrl() }, encoding: "utf8" },
  );
  // 0: sama persis. 2: ada yang berbeda, daftarnya di stdout.
  assert.equal(status, 0, `${stdout}${stderr}`);
});

test("semua relasi punya foreign key", async () => {
  const rows = await admin.$queryRaw<{ link: string }[]>`
    SELECT format('%s.%s -> %s', source.relname, attname, target.relname) AS link
    FROM pg_constraint
    JOIN pg_class source ON source.oid = conrelid
    JOIN pg_class target ON target.oid = confrelid
    JOIN pg_attribute ON attrelid = conrelid AND attnum = ANY (conkey)
    WHERE contype = 'f'`;
  assert.deepEqual(rows.map((row) => row.link).sort(), [
    "AdminCredential.admin_id -> AdminUser",
    "AdminSession.admin_id -> AdminUser",
    "Asset.zone_id -> CampusZone",
    "AttendanceDemo.session_id -> AnonymousSession",
    "GuideOption.category_id -> GuideCategory",
    "GuideOption.parent_option_id -> GuideOption",
    "GuideSelection.option_id -> GuideOption",
    "GuideSelection.session_id -> AnonymousSession",
    "Hotspot.zone_id -> CampusZone",
    "SupportMessage.visitor_id -> Visitor",
    "TourCheckpoint.zone_id -> CampusZone",
    "TourEvent.checkpoint_id -> TourCheckpoint",
    "TourEvent.session_id -> AnonymousSession",
    "VisitorConsent.visitor_id -> Visitor",
    "VisitorCredential.visitor_id -> Visitor",
    "VisitorSession.visitor_id -> Visitor",
  ]);
});

test("slug dan nomor urut checkpoint tidak boleh ganda", async () => {
  const [zone] = SEED.zones;
  await assert.rejects(admin.campusZone.create({ data: { ...zone!, id: "zona-lain" } }), {
    code: "P2002",
  });
  const [checkpoint] = SEED.checkpoints;
  await assert.rejects(
    admin.tourCheckpoint.create({ data: { ...checkpoint!, id: "titik-lain" } }),
    { code: "P2002" },
  );
});

test("seed kedua kali tidak mengubah apa pun, huruf khusus tetap utuh", async () => {
  const before = await admin.guideOption.findMany({ orderBy: { id: "asc" } });
  const reports = await syncContent(admin, SEED, { overwrite: true });
  for (const report of reports) {
    assert.deepEqual([report.added, report.changed, report.extra], [[], [], []], report.table);
  }
  assert.deepEqual(await admin.guideOption.findMany({ orderBy: { id: "asc" } }), before);
  const majors = before.find((option) => option.id === "jurusan.fakultas");
  assert.match(majors?.responseText ?? "", /\u2013 Global Class/);
});

test("seed biasa tidak menimpa isi yang diubah, --perbarui menimpanya", async () => {
  await admin.campusZone.update({ where: { id: "lobby" }, data: { name: "Diubah tangan" } });
  const name = async () =>
    (await admin.campusZone.findUniqueOrThrow({ where: { id: "lobby" } })).name;

  const [zones] = await syncContent(admin, SEED, { overwrite: false });
  assert.deepEqual(zones?.changed, ["lobby"]);
  assert.equal(await name(), "Diubah tangan");

  await syncContent(admin, SEED, { overwrite: true });
  assert.equal(await name(), SEED.zones[0]?.name);
});

test("mengganti susunan checkpoint tidak bentrok dan tidak menghapus kejadian tur", async () => {
  const session = await admin.anonymousSession.create({
    data: { id: "a".repeat(64), expiresAt: new Date(Date.now() + 60_000) },
  });
  await admin.tourEvent.create({
    data: { sessionId: session.id, checkpointId: "lobby", eventType: "reached" },
  });
  // Titik pertama diganti, sisanya dibalik.
  const [first, ...rest] = SEED.checkpoints;
  const checkpoints = [{ ...first!, id: "plazaDepan" }, ...rest.reverse()].map((c, i) => ({
    ...c,
    sequence: i + 1,
  }));
  const changed = { ...SEED, checkpoints };

  const careful = await syncContent(admin, changed, { overwrite: false });
  assert.deepEqual(careful.find((r) => r.table === "TourCheckpoint")?.added, []);

  await syncContent(admin, changed, { overwrite: true });
  const published = await admin.tourCheckpoint.findMany({
    where: { isPublished: true },
    orderBy: { sequence: "asc" },
  });
  assert.deepEqual(
    published.map((c) => [c.id, c.sequence]),
    checkpoints.map((c) => [c.id, c.sequence]),
  );
  assert.equal(await admin.tourEvent.count({ where: { checkpointId: "lobby" } }), 1);

  await syncContent(admin, SEED, { overwrite: true });
  await admin.anonymousSession.deleteMany();
});

test("akun website tidak bisa mengubah isi kampus, tabel, atau kejadian lama", async () => {
  const web = createPrisma(webUrl());
  try {
    assert.equal(await web.campusZone.count(), 5);
    await assert.rejects(
      web.campusZone.update({ where: { id: "lobby" }, data: { isPublished: false } }),
    );
    await assert.rejects(web.guideOption.deleteMany());
    await assert.rejects(web.tourEvent.updateMany({ data: { eventType: "x" } }));
    for (const statement of [
      'DROP TABLE binusverse."TourEvent"',
      'SELECT * FROM binusverse."_prisma_migrations"',
      'SELECT * FROM binusverse."Visitor"',
      "CREATE TABLE binusverse.baru (id int)",
      "CREATE TABLE public.baru (id int)",
    ]) {
      await assert.rejects(web.$executeRawUnsafe(statement), /42501|denied|owner/, statement);
    }
  } finally {
    await web.$disconnect();
  }
});

test("pengaturan yang dipasang akun untuk dirinya sendiri hilang saat haknya dipasang ulang", async () => {
  const web = createPrisma(webUrl());
  await web.$executeRawUnsafe(`ALTER ROLE ${WEB} SET default_transaction_read_only = on`);
  await web.$executeRawUnsafe(`ALTER ROLE ${WEB} IN DATABASE binusverse_tes SET lock_timeout = 1`);
  await web.$disconnect();
  await setUpAccount(admin, ACCOUNTS.web, undefined, WEB);
  const settings = await admin.$queryRaw<{ setting: string }[]>`
    SELECT unnest(setconfig) AS setting FROM pg_db_role_setting
    JOIN pg_roles ON pg_roles.oid = setrole WHERE rolname = ${WEB} ORDER BY 1`;
  assert.deepEqual(
    settings.map(({ setting }) => setting),
    ["idle_in_transaction_session_timeout=10s", "statement_timeout=5s"],
  );
});
