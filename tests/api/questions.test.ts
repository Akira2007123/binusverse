import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { admin, closeDatabase, prepareDatabase } from "./database";
import { command, request, startService, stopServices } from "./pythonService";

/** /admin/pertanyaan lewat HTTP sungguhan: layanan Python (auth_service/) dan PostgreSQL. */

const PORT = 8122;
const PATH = "admin/visitors?view=questions";
const PASSWORD = "kuda baterai staples benar";
const ALL = { page: "1", search: "", outcome: "" };
type Page = {
  total: number;
  pageSize: number;
  counts: Record<string, number>;
  questions: Record<string, unknown>[];
};
let asAdmin: string;

before(async () => {
  await prepareDatabase();
  command(["buat", "admin"], `${PASSWORD}\n${PASSWORD}\n`);
  await startService(PORT);
  const { token } = await send("admin/session", "POST", { username: "admin", password: PASSWORD });
  asAdmin = `bv_admin=${token}`;
});
after(async () => {
  try {
    stopServices();
  } finally {
    await closeDatabase();
  }
});
afterEach(() => admin.assistantQuestion.deleteMany());

const send = (path: string, method: string, body?: object, cookie?: string) =>
  request(path, { port: PORT, method, headers: { cookie }, body: body && JSON.stringify(body) });
async function find(filters: Partial<typeof ALL> = {}) {
  const { status, data, text } = await send(PATH, "POST", { ...ALL, ...filters }, asAdmin);
  assert.equal(status, 200, text);
  return data as Page;
}
const texts = (page: Page) => page.questions.map(({ question }) => question);

const idOf = (i: number) => `01900000-0000-7000-8000-${String(i).padStart(12, "0")}`;
/** Yang pertama paling lama. */
const fill = (rows: [question: string, outcome: string, sources?: string[]][]) =>
  admin.assistantQuestion.createMany({
    data: rows.map(([question, outcome, sources = []], i) => ({
      ...{ id: idOf(i), question, outcome, sources },
      createdAt: new Date(Date.UTC(2026, 11, 25, 1, i)),
    })),
  });

test("daftar: terbaru di atas, dengan hasil, sumber, dan jumlah per hasil", async () => {
  assert.deepEqual(await find(), {
    ...{ total: 0, pageSize: 50, questions: [] },
    counts: { ai: 0, menu: 0, none: 0 },
  });
  await fill([
    ["Ada berapa jurusan?", "ai", ["jurusan.jumlah"]],
    ["ada jurusan apa aja", "menu", ["jurusan.fakultas"]],
    ["berapa biaya kuliahnya", "none"],
    ["jam buka perpustakaan", "none"],
  ]);
  const page = await find();
  assert.deepEqual(page.counts, { ai: 1, menu: 1, none: 2 });
  assert.equal(page.total, 4);
  assert.deepEqual(page.questions.at(-1), {
    ...{ id: idOf(0), question: "Ada berapa jurusan?", outcome: "ai" },
    ...{ sources: ["jurusan.jumlah"], createdAt: "2026-12-25T01:00:00Z" },
  });
  assert.equal(texts(page)[0], "jam buka perpustakaan");
});

test("cari dan saring: apa adanya, jumlahnya ikut pencarian", async () => {
  await fill([
    ["Diskon 100% ada?", "none"],
    ["Ada berapa JURUSAN?", "ai"],
    ["jurusan film ada", "none"],
  ]);
  assert.deepEqual(texts(await find({ search: "  jurusan " })), [
    "jurusan film ada",
    "Ada berapa JURUSAN?",
  ]);
  const page = await find({ search: "jurusan", outcome: "none" });
  assert.deepEqual([page.total, texts(page)], [1, ["jurusan film ada"]]);
  assert.deepEqual(page.counts, { ai: 1, menu: 0, none: 1 });
  assert.deepEqual(texts(await find({ search: "%" })), ["Diskon 100% ada?"]);
  assert.deepEqual(texts(await find({ search: "' OR 1=1 -- " })), []);
});

test("50 per halaman, tanpa ada yang terlewat atau berulang", async () => {
  await admin.assistantQuestion.createMany({
    data: Array.from({ length: 51 }, (_, i) => ({ question: `tanya ${i}`, outcome: "ai" })),
  });
  const pages = [await find(), await find({ page: "2" })];
  assert.deepEqual(
    pages.map(({ total, questions }) => [total, questions.length]),
    [
      [51, 50],
      [51, 1],
    ],
  );
  assert.equal(new Set(pages.flatMap(texts)).size, 51);
});

test("hapus satu: hanya itu, dan pendaftar tidak tersentuh", async () => {
  await fill([
    ["satu", "ai"],
    ["dua", "ai"],
  ]);
  const visitor = { name: "Budi", phone: "+6281234567890", school: "SMA Negeri 1" };
  const { id } = await admin.visitor.create({
    data: { ...visitor, email: "budi@gmail.com", emailKey: "budi" },
  });
  const gone = await send(PATH, "DELETE", { id: idOf(0) }, asAdmin);
  assert.deepEqual([gone.status, gone.data], [200, { deleted: true }]);
  const again = await send(PATH, "DELETE", { id: idOf(0) }, asAdmin);
  assert.deepEqual([again.status, again.data], [200, { deleted: false }]);
  // Nomor pendaftar bukan ID pertanyaan, jadi alamat yang tertukar tidak menghapus apa pun.
  assert.equal((await send(PATH, "DELETE", { id: String(id) }, asAdmin)).code, "INVALID_INPUT");
  const swapped = await send("admin/visitors", "DELETE", { id: idOf(1) }, asAdmin);
  assert.equal(swapped.code, "INVALID_INPUT");
  assert.equal(await admin.visitor.count(), 1);
  assert.deepEqual(texts(await find()), ["dua"]);
  await admin.visitor.deleteMany();
});

test("hanya untuk admin yang login, dan isian yang salah ditolak", async () => {
  await fill([["satu", "ai"]]);
  for (const cookie of [
    undefined,
    `bv_admin=${"A".repeat(43)}`,
    asAdmin.replace("admin", "account"),
  ]) {
    for (const [method, body] of [
      ["POST", ALL],
      ["DELETE", { id: idOf(0) }],
    ] as const) {
      const { status, text } = await send(PATH, method, body, cookie);
      assert.equal(status, 401, text);
      assert.ok(!text.includes("satu"));
    }
  }
  for (const wrong of [
    { ...ALL, outcome: "' OR 1=1 -- " },
    { ...ALL, page: "0" },
    { ...ALL, search: "x".repeat(151) },
    { ...ALL, search: "a\0b" },
    { ...ALL, school: "" },
    {},
  ]) {
    const { status, code } = await send(PATH, "POST", wrong, asAdmin);
    assert.deepEqual([status, code], [400, "INVALID_INPUT"], JSON.stringify(wrong));
  }
  for (const id of ["", "' OR 1=1 -- ", "x".repeat(200)]) {
    assert.equal((await send(PATH, "DELETE", { id }, asAdmin)).code, "INVALID_INPUT", id);
  }
  assert.equal(await admin.assistantQuestion.count(), 1);
});
