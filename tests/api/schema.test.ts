import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createPrisma } from "@/server/createPrisma";
import { SEED } from "../../prisma/seed/content";
import { syncContent } from "../../prisma/seed/sync";
import { admin, closeDatabase, prepareDatabase, webUrl } from "./database";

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
/** Tambahan di luar ERD v1.0 (K-12). */
const EXTRA: Record<string, string[]> = {
  Hotspot: ["image_url"],
  TourCheckpoint: ["position_x", "position_y", "position_z", "radius"],
  GuideOption: ["source_name", "source_url", "review_status", "reviewed_at", "content_version"],
};

test("migrasi di database kosong membuat tepat 10 tabel ERD dengan kolomnya (F-17)", async () => {
  const rows = await admin.$queryRaw<{ t: string; c: string }[]>`
    SELECT TABLE_NAME AS t, COLUMN_NAME AS c FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME <> '_prisma_migrations'`;
  const actual: Record<string, string[]> = {};
  for (const { t, c } of rows) (actual[t] ??= []).push(c);
  const expected = Object.fromEntries(
    Object.entries(ERD).map(([table, columns]) => [
      table,
      [...columns, "created_at", "updated_at", ...(EXTRA[table] ?? [])].sort(),
    ]),
  );
  for (const columns of Object.values(actual)) columns.sort();
  assert.deepEqual(actual, expected);
});

test("semua relasi ERD punya foreign key", async () => {
  const rows = await admin.$queryRaw<{ link: string }[]>`
    SELECT CONCAT(TABLE_NAME, '.', COLUMN_NAME, ' -> ', REFERENCED_TABLE_NAME) AS link
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL`;
  assert.deepEqual(rows.map((row) => row.link).sort(), [
    "Asset.zone_id -> CampusZone",
    "AttendanceDemo.session_id -> AnonymousSession",
    "GuideOption.category_id -> GuideCategory",
    "GuideOption.parent_option_id -> GuideOption",
    "GuideSelection.option_id -> GuideOption",
    "GuideSelection.session_id -> AnonymousSession",
    "Hotspot.zone_id -> CampusZone",
    "TourCheckpoint.zone_id -> CampusZone",
    "TourEvent.checkpoint_id -> TourCheckpoint",
    "TourEvent.session_id -> AnonymousSession",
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
    await assert.rejects(web.$executeRaw`DROP TABLE TourEvent`);
    await assert.rejects(web.$queryRaw`SELECT * FROM _prisma_migrations`);
  } finally {
    await web.$disconnect();
  }
});
