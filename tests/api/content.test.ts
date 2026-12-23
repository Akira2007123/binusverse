import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { GET as guideOptions } from "@/app/api/v1/ai-guide/options/route";
import { POST as selectOption } from "@/app/api/v1/ai-guide/selections/route";
import { GET as hotspots } from "@/app/api/v1/campus/hotspots/route";
import { GET as zones } from "@/app/api/v1/campus/zones/route";
import { GET as health } from "@/app/api/v1/health/route";
import { GET as checkpoints } from "@/app/api/v1/tour/checkpoints/route";
import { POST as tourEvent } from "@/app/api/v1/tour/events/route";
import { SEED } from "../../prisma/seed/content";
import { syncContent } from "../../prisma/seed/sync";
import { get, newSession, post, read } from "./client";
import { admin, clearVisitors, closeDatabase, prepareDatabase } from "./database";

type Item = { id: string } & Record<string, unknown>;
type Category = Item & { options: (Item & { parentId: string | null })[] };

before(prepareDatabase);
after(closeDatabase);
afterEach(async () => {
  await clearVisitors();
  await admin.guideOption.deleteMany({ where: { id: { startsWith: "tes" } } });
  await syncContent(admin, SEED, { overwrite: true });
});

const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

test("zona, checkpoint, dan hotspot terbit sesuai urutan, dengan kolom yang disebut saja", async () => {
  const z = await read<Item[]>(await zones(get("campus/zones")));
  assert.equal(z.status, 200);
  assert.deepEqual(ids(z.data), ids([...SEED.zones]));
  assert.deepEqual(Object.keys(z.data[0]!), ["id", "slug", "name", "description", "order"]);

  const c = await read<Item[]>(await checkpoints(get("tour/checkpoints")));
  assert.deepEqual(
    c.data.map((row) => row.sequence),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(Object.keys(c.data[0]!), [
    ...["id", "zoneId", "title", "description", "sequence", "position", "radius"],
  ]);

  const h = await read<Item[]>(await hotspots(get("campus/hotspots")));
  assert.equal(h.data.length, SEED.hotspots.length);
  assert.deepEqual(h.data.find((row) => row.id === "taman")?.position, { x: -5.3, y: 0, z: -16.7 });
  assert.deepEqual(Object.keys(h.data[0]!), [
    ...["id", "zoneId", "title", "description", "position", "imageUrl"],
  ]);
});

test("posisi dan radius checkpoint keluar bila sudah diisi", async () => {
  await admin.tourCheckpoint.update({
    where: { id: "outdoor" },
    data: { positionX: 8.6, positionY: 0.05, positionZ: -8, radius: 2 },
  });
  const { data } = await read<Item[]>(await checkpoints(get("tour/checkpoints")));
  const outdoor = data.find((row) => row.id === "outdoor");
  assert.deepEqual([outdoor?.position, outdoor?.radius], [{ x: 8.6, y: 0.05, z: -8 }, 2]);
});

test("hotspot bisa disaring per zona, parameter lain ditolak", async () => {
  const outdoor = await read<Item[]>(await hotspots(get("campus/hotspots?zone=outdoor")));
  assert.equal(outdoor.data.length, 7);
  const lobby = await read<Item[]>(await hotspots(get("campus/hotspots?zone=lobby")));
  assert.deepEqual(lobby.data, []);
  for (const query of ["zone=a%27%20OR%201=1", "zone=a&zone=b", "published=false", "zone="]) {
    const { status, error } = await read(await hotspots(get(`campus/hotspots?${query}`)));
    assert.deepEqual([status, error?.code], [400, "INVALID_INPUT"], query);
  }
  assert.equal((await zones(get("campus/zones?all=1"))).status, 400);
});

test("isi yang belum terbit tidak keluar, termasuk isi dari zona yang belum terbit", async () => {
  await admin.hotspot.update({ where: { id: "taman" }, data: { isPublished: false } });
  await admin.tourCheckpoint.update({ where: { id: "kelas" }, data: { isPublished: false } });
  const h = await read<Item[]>(await hotspots(get("campus/hotspots")));
  assert.ok(!ids(h.data).includes("taman"));

  await admin.campusZone.update({ where: { id: "outdoor" }, data: { isPublished: false } });
  assert.ok(!ids((await read<Item[]>(await zones(get("campus/zones")))).data).includes("outdoor"));
  assert.deepEqual((await read<Item[]>(await hotspots(get("campus/hotspots")))).data, []);
  const byZone = await hotspots(get("campus/hotspots?zone=outdoor"));
  assert.deepEqual((await read<Item[]>(byZone)).data, []);
  const c = await read<Item[]>(await checkpoints(get("tour/checkpoints")));
  assert.deepEqual(ids(c.data), ["lobby", "koridor", "perpustakaan"]);

  const cookie = await newSession();
  for (const checkpointId of ["kelas", "outdoor", "tidak-ada"]) {
    const body = { checkpointId, eventType: "reached" };
    const { status, error } = await read(await tourEvent(post("tour/events", body, { cookie })));
    assert.deepEqual([status, error?.code], [404, "NOT_FOUND"], checkpointId);
  }
  assert.equal(await admin.tourEvent.count(), 0);
});

test("menu Ariya: yang draf, di kategori tertutup, atau di submenu tertutup tidak bisa dibuka", async () => {
  const base = { responseText: "Rahasia", displayOrder: 99, reviewStatus: "reviewed" };
  await admin.guideCategory.create({
    data: { id: "tes-staf", name: "Staf", description: "", displayOrder: 99, isPublished: false },
  });
  const option = (id: string, extra: object) =>
    admin.guideOption.create({
      data: { ...base, id, title: id, categoryId: "tentang", isPublished: true, ...extra },
    });
  await option("tes-kategori-tertutup", { categoryId: "tes-staf" });
  await option("tes-induk", {});
  await option("tes-anak", { parentOptionId: "tes-induk" });
  await option("tes-induk-draf", { isPublished: false });
  await option("tes-anak-draf", { parentOptionId: "tes-induk-draf" });
  await option("tes-cucu-draf", { parentOptionId: "tes-anak-draf" });

  const menu = await read<Category[]>(await guideOptions(get("ai-guide/options")));
  assert.ok(!JSON.stringify(menu.data).includes("Rahasia"), "teks jawaban tidak ikut di menu");
  const listed = menu.data.flatMap((c) => c.options);
  assert.equal(listed.find((o) => o.id === "tes-anak")?.parentId, "tes-induk");
  const hidden = ["tes-kategori-tertutup", "tes-induk-draf", "tes-anak-draf", "tes-cucu-draf"];
  for (const id of [...hidden, "tentang.data"]) assert.ok(!ids(listed).includes(id), id);

  const cookie = await newSession();
  const open = async (optionId: string) =>
    read<Item>(await selectOption(post("ai-guide/selections", { optionId }, { cookie })));
  const child = await open("tes-anak");
  assert.deepEqual([child.status, child.data.responseText], [201, "Rahasia"]);
  for (const id of [...hidden, "tentang.data", "tidak-ada"]) {
    const { status, error } = await open(id);
    assert.deepEqual([status, error?.code], [404, "NOT_FOUND"], id);
  }
  assert.equal(await admin.guideSelection.count(), 1);
  await admin.guideSelection.deleteMany();
  await admin.guideOption.deleteMany({ where: { parentOptionId: "tes-anak-draf" } });
  await admin.guideOption.deleteMany({ where: { parentOptionId: { startsWith: "tes" } } });
  await admin.guideOption.deleteMany({ where: { id: { startsWith: "tes" } } });
  await admin.guideCategory.delete({ where: { id: "tes-staf" } });
});

test("memilih pertanyaan Ariya mengembalikan teks dan sumbernya", async () => {
  const cookie = await newSession();
  const wanted = SEED.guideOptions.find((o) => o.id === "tentang.resmi")!;
  const body = { optionId: wanted.id };
  const { status, data } = await read(
    await selectOption(post("ai-guide/selections", body, { cookie })),
  );
  assert.equal(status, 201);
  assert.deepEqual(data, {
    id: wanted.id,
    title: wanted.title,
    responseText: wanted.responseText,
    source: { name: wanted.sourceName, url: null },
  });
});

test("isi kampus boleh disimpan CDN sebentar, health dan galat tidak", async () => {
  const ok = await zones(get("campus/zones"));
  assert.match(ok.headers.get("cache-control") ?? "", /s-maxage=300/);
  assert.equal((await zones(get("campus/zones?x=1"))).headers.get("cache-control"), "no-store");
  const up = await health(get("health"));
  assert.equal(up.headers.get("cache-control"), "no-store");
  assert.deepEqual(await read(up), {
    status: 200,
    data: { status: "ok", database: "ok" },
    error: undefined,
  });
  // Next.js melayani HEAD dengan fungsi GET; pemantau situs sering memakainya.
  const head = new Request(get("health"), { method: "HEAD" });
  assert.equal((await health(head)).status, 200);
});
