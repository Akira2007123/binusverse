import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { parseBackup, plan, readBackup, restore, SAVED, SKIPPED } from "../../prisma/backup/data";
import type { Backup } from "../../prisma/backup/data";
import { lock, unlock } from "../../prisma/backup/file";
import { admin, closeDatabase, prepareDatabase } from "./database";

const at = (day: number) => new Date(Date.UTC(2026, 11, day, 3, 4, 5, 678));
const register = (emailKey: string, school = "SMA Negeri 8 Jakarta") =>
  admin.visitor.create({
    data: {
      ...{ name: "Siti Nur'aini 😀", email: `${emailKey}@gmail.com`, emailKey },
      ...{ phone: "+6281234567890", school, createdAt: at(1), updatedAt: at(2) },
      credential: { create: { passwordHash: `$argon2id$${emailKey}` } },
      consents: {
        create: { id: emailKey, policyVersion: "x", agreedAt: at(1) },
      },
      messages: {
        create: { id: emailKey, fromAdmin: false, body: "Halo\nkak 😀", readAt: at(2) },
      },
    },
  });
const saved = async () => parseBackup(JSON.stringify(await readBackup(admin)));
/** Semua yang disimpan, tanpa jam pembuatannya. */
const contents = ({ admins, visitors, events }: Backup) => ({
  ...{ admins, visitors },
  events: events.filter(({ kind }) => kind !== "backup_restored"),
});
const bringBack = async (backup: Backup, withDeleted = false) => {
  const { lost, deleted, taken, admins, events } = await plan(admin, backup);
  const visitors = withDeleted ? [...lost, ...deleted] : lost;
  await restore(admin, backup, { visitors, admins, events });
  const ids = (list: Backup["visitors"]) => list.map(({ id }) => id);
  return { lost: ids(lost), deleted: ids(deleted), taken: ids(taken) };
};
const empty = async () => {
  await admin.visitor.deleteMany();
  await admin.adminUser.deleteMany();
  await admin.securityEvent.deleteMany();
};

before(prepareDatabase);
after(closeDatabase);
beforeEach(async () => {
  await empty();
  await admin.$executeRaw`ALTER SEQUENCE binusverse."Visitor_id_seq" RESTART`;
  await admin.adminUser.create({
    data: {
      ...{ id: "a1", username: "admin", createdAt: at(1), updatedAt: at(1) },
      credential: { create: { passwordHash: "$argon2id$admin" } },
    },
  });
  await admin.securityEvent.create({
    data: { id: "e1", kind: "admin_login", detail: "admin", createdAt: at(3), notifiedAt: at(3) },
  });
  for (const name of ["ani", "budi", "citra"]) await register(name);
});

test("setiap tabel ada di cadangan, atau sengaja dilewati", async () => {
  const rows = await admin.$queryRaw<{ name: string }[]>`
    SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'binusverse'`;
  assert.deepEqual(
    [...SAVED, ...Object.values(SKIPPED).flat(), "_prisma_migrations"].sort(),
    rows.map(({ name }) => name).sort(),
  );
});

test("database kosong terisi lagi persis sama, dan nomor pendaftar berlanjut", async () => {
  await admin.visitor.deleteMany({ where: { emailKey: "citra" } });
  const backup = await saved();
  assert.equal(backup.visitors.length, 2);
  await empty();
  await admin.$executeRaw`ALTER SEQUENCE binusverse."Visitor_id_seq" RESTART`;

  // Cadangan lama masih memuat kunci kode HP admin dan umur pendaftar. Itu diabaikan. Yang lebih
  // lama dari chat Support tidak memuat pesan, seperti milik budi di sini.
  const twoFactor = { adminId: "a1", secret: "ABC", confirmedAt: at(3), lastStep: 59_000_000 };
  const old = {
    ...backup,
    admins: backup.admins.map((row) => ({ ...row, twoFactor })),
    visitors: backup.visitors.map((row) => ({
      ...row,
      messages: row.id === 1 ? undefined : row.messages,
      consents: row.consents.map((consent) => ({ ...consent, ageBasis: "adult" })),
    })),
  };
  await bringBack(parseBackup(JSON.stringify(old)));
  const now = await saved();
  backup.visitors[1]!.messages = [];
  assert.deepEqual(contents(now), contents(backup));
  assert.equal(now.events.length, 2, "pemulihannya ikut tercatat");
  assert.equal((await register("dewi")).id, 3, "nomor 2 pernah dipakai citra");

  // Semua kolom ikut, juga yang ditambahkan nanti.
  const columns = await admin.$queryRaw<{ name: string; count: number }[]>`
    SELECT table_name AS name, count(*)::int AS count FROM information_schema.columns
    WHERE table_schema = 'binusverse' GROUP BY 1`;
  const { admins, visitors, events } = backup;
  const { credential: adminKey, ...user } = admins[0]!;
  const { credential, consents, messages, ...visitor } = visitors[0]!;
  const rows = [user, adminKey, events[0], visitor, credential, consents[0], messages[0]];
  SAVED.forEach((table, i) =>
    assert.equal(
      Object.keys(rows[i]!).length,
      columns.find(({ name }) => name === table)?.count,
      table,
    ),
  );
});

test("hanya yang hilang yang kembali; yang masih ada, dihapus admin, atau bentrok dilewati", async () => {
  await register("eka");
  await admin.adminUser.create({ data: { id: "a0", username: "lama" } });
  const backup = await saved();
  assert.equal(backup.admins.length, 2);
  // 0 tetap ada dan isinya sudah lebih baru, 1 hilang, 2 dihapus admin, 3 mendaftar ulang.
  const newer = { passwordHash: "$argon2id$baru" };
  await admin.visitorCredential.update({ where: { visitorId: 0 }, data: newer });
  await admin.visitor.deleteMany({ where: { id: { gt: 0 } } });
  await admin.securityEvent.create({
    data: { id: "e2", kind: "visitor_deleted", detail: "ID 2 oleh admin" },
  });
  const again = await register("eka", "SMK 1");
  // Admin yang dibuat lagi dengan nama yang sama tidak ditimpa akun lamanya.
  await admin.adminUser.deleteMany();
  await admin.adminUser.create({ data: { id: "a2", username: "admin" } });

  await admin.securityEvent.create({
    data: { id: "e3", kind: "admin_account", detail: "lama dihapus" },
  });

  assert.deepEqual(await bringBack(backup), { lost: [1], deleted: [2], taken: [3] });
  const now = await saved();
  assert.deepEqual(
    now.visitors.map(({ id }) => id),
    [0, 1, again.id],
  );
  assert.equal(now.visitors[0]!.credential?.passwordHash, "$argon2id$baru");
  assert.deepEqual(now.visitors[1], backup.visitors[1]);
  assert.equal(now.visitors[2]!.school, "SMK 1");
  assert.deepEqual(
    now.admins.map(({ id }) => id),
    ["a2"],
  );

  const second = await bringBack(backup, true);
  assert.deepEqual(second, { lost: [], deleted: [2], taken: [3] });
  assert.deepEqual((await saved()).visitors[2], backup.visitors[2], "kalau diminta, ikut kembali");
});

test("nomor yang sudah dipakai orang lain tidak pernah tercampur", async () => {
  const backup = await saved();
  await empty();
  await admin.$executeRaw`ALTER SEQUENCE binusverse."Visitor_id_seq" RESTART`;
  await register("orangbaru");
  assert.deepEqual((await bringBack(backup)).taken, [0]);
  const [first, ...rest] = (await saved()).visitors;
  assert.equal(first!.emailKey, "orangbaru");
  assert.deepEqual(
    first!.consents.map(({ id }) => id),
    ["orangbaru"],
  );
  assert.deepEqual(rest, backup.visitors.slice(1));
});

test("pemulihan yang gagal di tengah tidak meninggalkan apa pun", async () => {
  const backup = await saved();
  await empty();
  const { admins, events } = backup;
  const visitors = [...backup.visitors, { ...backup.visitors[0]!, id: 9 }];
  await assert.rejects(restore(admin, backup, { visitors, admins, events }));
  assert.deepEqual(contents(await saved()), { admins: [], visitors: [], events: [] });
});

test("cadangan dari database yang lebih baru ditolak", async () => {
  const backup = await saved();
  const newer = { ...backup, migrations: [...backup.migrations, "20991231000000_nanti"] };
  await assert.rejects(plan(admin, newer), /db:setup/);
});

test("ribuan pendaftar tetap bisa dicadangkan dan dipulihkan", async () => {
  const [{ credential, consents, messages, ...one }] = (await saved()).visitors as [
    Backup["visitors"][0],
  ];
  const visitors = Array.from({ length: 33_000 }, (_, id) => ({
    ...{ ...one, id, emailKey: `v${id}` },
    credential: { ...credential!, visitorId: id },
    consents: [{ ...consents[0]!, id: `c${id}`, visitorId: id }],
    messages: [{ ...messages[0]!, id: `m${id}`, visitorId: id }],
  }));
  const backup = { ...(await saved()), visitors, nextVisitorId: 33_000 };
  await empty();
  await bringBack(backup);
  assert.deepEqual((await saved()).visitors, visitors);
});

test("filenya terkunci: tidak terbaca, dan yang diubah atau salah kata sandi ditolak", () => {
  const text = JSON.stringify({ email: "budi.santoso@gmail.com" });
  const password = "sungai tenang di pagi buta";
  const file = lock(text, password);
  assert.equal(unlock(file, password), text);
  assert.ok(!file.includes("gmail"));
  assert.notDeepEqual(lock(text, password), file, "salt dan nonce selalu baru");
  assert.throws(() => unlock(file, `${password}.`), /salah, atau filenya rusak/);
  for (const position of [30, 40, 60, file.length - 1]) {
    const changed = Buffer.from(file);
    changed[position]! ^= 1;
    assert.throws(() => unlock(changed, password), /salah, atau filenya rusak/, String(position));
  }
  assert.throws(() => unlock(file.subarray(0, 40), password), /bukan file cadangan/);
  assert.throws(() => unlock(Buffer.from("x".repeat(500)), password), /bukan file cadangan/);
});
