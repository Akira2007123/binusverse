import assert from "node:assert/strict";
import { test } from "node:test";
import { SEED } from "../../prisma/seed/content";
import { guideSelectionBody, hotspotQuery, tourEventBody } from "@/server/schemas";

const ids = (rows: readonly { id: string }[]) => rows.map((row) => row.id);

test("seed berisi lima zona dan lima checkpoint berurutan (F-17)", () => {
  assert.equal(SEED.zones.length, 5);
  assert.deepEqual(
    SEED.checkpoints.map((c) => c.sequence),
    [1, 2, 3, 4, 5],
  );
});

test("tidak ada ID ganda dan semua induknya ada", () => {
  for (const rows of Object.values(SEED)) {
    assert.equal(new Set(ids(rows)).size, rows.length);
  }
  const zones = new Set(ids(SEED.zones));
  for (const row of [...SEED.hotspots, ...SEED.checkpoints, ...SEED.assets]) {
    assert.ok(zones.has(row.zoneId), `${row.id}: zona ${row.zoneId} tidak ada`);
  }
  const categories = new Set(ids(SEED.guideCategories));
  for (const row of SEED.guideOptions) assert.ok(categories.has(row.categoryId), row.id);
});

test("semua ID isi diterima oleh validasi API", () => {
  for (const { slug } of SEED.zones) hotspotQuery.parse({ zone: slug });
  for (const { id } of SEED.checkpoints) {
    tourEventBody.parse({ checkpointId: id, eventType: "reached" });
  }
  for (const { id } of SEED.guideOptions) guideSelectionBody.parse({ optionId: id });
});

test("semua teks muat di kolomnya", () => {
  for (const { name } of [...SEED.zones, ...SEED.guideCategories]) assert.ok(name.length <= 100);
  for (const { title } of [...SEED.hotspots, ...SEED.checkpoints, ...SEED.guideOptions]) {
    assert.ok(title.length <= 150);
  }
  for (const { name } of SEED.assets) assert.ok(name.length <= 150, name);
  for (const { id, sourceName } of SEED.guideOptions) {
    assert.ok((sourceName ?? "").length <= 150, id);
  }
});

test("jawaban Ariya: draf tidak terbit, yang terbit punya sumber dan status (F-19)", () => {
  for (const option of SEED.guideOptions) {
    assert.ok(option.sourceName, `${option.id}: tanpa sumber`);
    assert.match(option.contentVersion ?? "", /^[0-9a-f]{10}$/);
    assert.equal(option.isPublished, option.reviewStatus !== "draft", option.id);
    assert.notEqual(option.responseText, "", option.id);
  }
});

test("jawaban soal data di database selalu versi pencatatan aktif, apa pun lingkungan seed-nya", () => {
  const answer = SEED.guideOptions.find((option) => option.id === "tentang.data");
  assert.match(answer?.responseText ?? "", /server mencatat pilihan dan waktunya/);
});
