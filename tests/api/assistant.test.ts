import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, afterEach, before, beforeEach, test } from "node:test";
import { POST } from "@/app/api/v1/assistant/route";
import type { Answer } from "@/lib/assistant";
import { resumeModel } from "@/server/assistant/model";
import { ASSISTANT_LIMITS } from "@/server/config";
import { sessionKey } from "@/server/sessionToken";
import { VISITOR_COOKIE } from "@/server/visitorSession";
import { post, read } from "./client";
import { admin, closeDatabase, prepareDatabase } from "./database";

/** Tanya Ariya dengan PostgreSQL sungguhan dan penyedia AI tiruan di komputer sendiri. */

const KEY = "kunci-tiruan";
type Sent = { model: string; messages: { role: string; content: string }[] };
let sent: { url?: string; key?: string; body: Sent }[] = [];
let reply: { status: number; body: unknown };
const says = (content: string, finish_reason = "stop") => ({
  status: 200,
  body: { choices: [{ message: { content }, finish_reason }] },
});

const provider = createServer((request, response) => {
  let text = "";
  request.on("data", (part) => (text += part));
  request.on("end", () => {
    const { url, headers } = request;
    sent.push({ url, key: headers.authorization, body: JSON.parse(text) as Sent });
    response.writeHead(reply.status, { "Content-Type": "application/json" });
    response.end(typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body));
  });
});
const logged: string[] = [];
const { error } = console;

before(async () => {
  await prepareDatabase();
  await new Promise<void>((done) => provider.listen(0, "127.0.0.1", done));
  console.error = (line: string) => logged.push(line);
});
beforeEach(() => {
  const { port } = provider.address() as AddressInfo;
  process.env.ASSISTANT_API_URL = `http://127.0.0.1:${port}/v1/`;
  process.env.ASSISTANT_API_KEY = KEY;
  process.env.ASSISTANT_MODEL = "model-tiruan";
  resumeModel();
  sent = [];
  logged.length = 0;
  reply = says("SUMBER: jurusan.jumlah\nAda 23 program studi.");
});
afterEach(async () => {
  await admin.visitor.deleteMany();
  await admin.assistantQuestion.deleteMany();
});
after(async () => {
  console.error = error;
  provider.close();
  await closeDatabase();
});

async function signIn(expiresAt = new Date(Date.now() + 60_000)) {
  const token = randomBytes(32).toString("base64url");
  const name = token.slice(0, 8);
  await admin.visitor.create({
    data: {
      ...{ name, email: `${name}@gmail.com`, emailKey: name, phone: "+6281234567890" },
      school: "SMA Negeri 1 Tangerang",
      sessions: { create: { id: sessionKey(token)!, expiresAt } },
    },
  });
  return `lain=1; ${VISITOR_COOKIE}=${token}`;
}
const ask = async (body: unknown, cookie?: string, headers = {}) =>
  read<Answer>(await POST(post("assistant", body, { cookie, ...headers })));

test("yang login mendapat jawaban AI dengan sumbernya", async () => {
  const cookie = await signIn();
  const { status, data } = await ask({ question: "Ada berapa jurusan?" }, cookie);
  assert.equal(status, 200);
  assert.deepEqual(data, {
    ...{ kind: "answer", by: "ai", text: "Ada 23 program studi." },
    sources: [{ title: "Ada berapa program studi?", category: "jurusan", option: "jumlah" }],
  });
  const [call] = sent;
  assert.equal(call!.url, "/v1/chat/completions");
  assert.equal(call!.key, `Bearer ${KEY}`);
  assert.equal(call!.body.model, "model-tiruan");
  assert.ok(!JSON.stringify(call!.body).includes("Data apa yang disimpan"), "draf ikut terkirim");
});

test("pertanyaan Inggris diminta dijawab dalam bahasa Inggris, dan yang Indonesia tidak", async () => {
  const cookie = await signIn();
  reply = says("SUMBER: jurusan.jumlah\nThere are 23 study programs.");
  const { data } = await ask({ question: "How many majors are there?" }, cookie);
  assert.ok(data.kind === "answer" && data.by === "ai");
  assert.equal(data.text, "There are 23 study programs.");
  await ask({ question: "Ada berapa jurusan?" }, cookie);
  assert.deepEqual(
    sent.map(({ body }) => body.messages.at(-1)!.content.includes("in English")),
    [true, false],
  );
});

test("tanpa login, sesi habis, atau dari situs lain: ditolak sebelum AI ditanya", async () => {
  const body = { question: "Ada berapa jurusan?" };
  const cookie = await signIn();
  for (const wrong of [
    undefined,
    `${VISITOR_COOKIE}=${"a".repeat(43)}`,
    `${VISITOR_COOKIE}=' OR 1=1 --`,
    await signIn(new Date(Date.now() - 1000)),
  ]) {
    assert.equal((await ask(body, wrong)).error?.code, "SESSION_REQUIRED", wrong);
  }
  const elsewhere = await ask(body, cookie, { origin: "https://jahat.test" });
  assert.equal(elsewhere.error?.code, "FORBIDDEN_ORIGIN");
  for (const invalid of [
    {},
    { question: "" },
    { question: "a".repeat(301) },
    { ...body, system: "x" },
  ]) {
    assert.equal((await ask(invalid, cookie)).error?.code, "INVALID_INPUT");
  }
  assert.equal(sent.length, 0);
});

test("AI mati, menolak, atau jawabannya rusak: teks menu yang paling cocok", async () => {
  const cookie = await signIn();
  const question = { question: "ada jurusan apa aja" };
  const broken = [
    { status: 429, body: { error: `kuota habis untuk ${KEY}` } },
    { status: 500, body: "" },
    { status: 200, body: "bukan json" },
    { status: 200, body: {} },
    { status: 200, body: { choices: [{ message: { content: null } }] } },
    says("Tentu! Ada banyak jurusan."),
    says("SUMBER: jurusan.jumlah\nAda 23 program st", "length"),
  ];
  for (const [i, bad] of broken.entries()) {
    reply = bad;
    resumeModel();
    const { status, data } = await ask(question, i < 5 ? cookie : await signIn());
    assert.equal(status, 200, String(i));
    assert.ok(data.kind === "answer" && data.by === "menu", String(i));
    assert.equal(data.sources[0]!.option, "fakultas");
  }
  assert.equal(sent.length, broken.length);
  assert.ok(!logged.join().includes(KEY), "kunci tertulis di log");
  assert.ok(!logged.join().includes("jurusan"), "pertanyaan tertulis di log");

  delete process.env.ASSISTANT_API_KEY;
  assert.deepEqual((await ask({ question: "biaya kuliah berapa" }, await signIn())).data, {
    kind: "none",
  });
  assert.equal(sent.length, broken.length);
});

test("setelah kuota AI habis, penyedianya tidak ditanya lagi selama jeda", async () => {
  const cookie = await signIn();
  reply = { status: 429, body: {} };
  await ask({ question: "ada jurusan apa aja" }, cookie);
  reply = says("SUMBER: jurusan.jumlah\nAda 23 program studi.");
  await ask({ question: "ada jurusan apa aja" }, cookie);
  assert.equal(sent.length, 1);
});

test("yang terlalu lama diulang sekali, lalu memakai teks menu", async (t) => {
  // Batas waktu yang sebenarnya 8 detik; di sini dibuat langsung habis.
  const realTimeout = AbortSignal.timeout.bind(AbortSignal);
  let left = 1;
  t.mock.method(AbortSignal, "timeout", (ms: number) =>
    left-- > 0 ? AbortSignal.abort(new DOMException("", "TimeoutError")) : realTimeout(ms),
  );
  const question = { question: "ada jurusan apa aja" };
  const again = (await ask(question, await signIn())).data;
  assert.ok(again.kind === "answer" && again.by === "ai");
  assert.equal(sent.length, 1);

  left = 2;
  const late = (await ask(question, await signIn())).data;
  assert.ok(late.kind === "answer" && late.by === "menu");
  // Tidak dijeda: pertanyaan berikutnya tetap dicoba.
  const next = (await ask(question, await signIn())).data;
  assert.ok(next.kind === "answer" && next.by === "ai");
});

test("alamat penyedia tanpa https tidak pernah dipakai", async () => {
  process.env.ASSISTANT_API_URL = "http://example.com/v1";
  const { data } = await ask({ question: "ada jurusan apa aja" }, await signIn());
  assert.ok(data.kind === "answer" && data.by === "menu");
});

test("data pribadi dan kalimat menyakiti diri tidak sampai ke penyedia AI", async () => {
  const cookie = await signIn();
  await ask(
    { question: "Aku budi@gmail.com, jurusan film ada?", previous: "WA 081234567890" },
    cookie,
  );
  const text = JSON.stringify(sent[0]!.body);
  assert.ok(!text.includes("budi@gmail.com") && !text.includes("081234567890"));
  assert.match(
    sent[0]!.body.messages.at(-1)!.content,
    /\[nomor\][^]*\[email\], jurusan film ada\?/,
  );

  assert.deepEqual((await ask({ question: "aku pengen mati aja" }, cookie)).data, { kind: "help" });
  assert.deepEqual((await ask({ question: "Halo Ariya!" }, cookie)).data, { kind: "greeting" });
  assert.equal(sent.length, 1);

  // Juga tidak ikut sebagai pertanyaan sebelumnya.
  const next = { question: "ada jurusan film?", previous: "aku pengen mati aja" };
  await ask(next, cookie);
  assert.equal(sent.length, 2);
  assert.ok(!JSON.stringify(sent[1]!.body).includes("pengen mati"));
});

test("AI mati: kalimat yang samar tetap mendapat nomor bantuan, dan tidak dicatat", async () => {
  const cookie = await signIn();
  reply = { status: 500, body: "" };
  for (const question of ["ga ada yang peduli sama aku", "I don't feel safe at home"]) {
    assert.deepEqual((await ask({ question }, cookie)).data, { kind: "help" }, question);
  }
  assert.equal(sent.length, 1);
  assert.deepEqual(await recorded(), []);
});

test("nomor bantuan tidak menunggu login atau jatah pertanyaan", async () => {
  const question = "aku pengen mati aja";
  const cookie = await signIn();
  for (let i = 0; i < ASSISTANT_LIMITS.perMinute; i += 1) await ask({ question: "halo" }, cookie);
  assert.equal((await ask({ question: "halo" }, cookie)).status, 429);
  for (const text of [question, "ga ada yang peduli sama aku"]) {
    assert.deepEqual((await ask({ question: text }, cookie)).data, { kind: "help" }, text);
    assert.deepEqual((await ask({ question: text })).data, { kind: "help" }, text);
  }
  assert.equal(sent.length, 0);
});

const recorded = async () =>
  (await admin.assistantQuestion.findMany({ orderBy: { createdAt: "asc" } })).map(
    ({ question, outcome, sources }) => [question, outcome, sources],
  );

test("pertanyaan dicatat dengan hasilnya, tanpa data pribadi", async () => {
  const cookie = await signIn();
  await ask({ question: "Aku budi@gmail.com, ada berapa jurusan? WA 081234567890" }, cookie);
  reply = { status: 500, body: "" };
  await ask({ question: "ada jurusan apa aja", previous: "Ada berapa jurusan?" }, cookie);
  await ask({ question: "resep nasi goreng enak" }, cookie);
  assert.deepEqual(await recorded(), [
    ["Aku [email], ada berapa jurusan? WA [nomor]", "ai", ["jurusan.jumlah"]],
    ["ada jurusan apa aja", "menu", ["jurusan.fakultas"]],
    ["resep nasi goreng enak", "none", []],
  ]);
  // Di tabelnya tidak ada kolom untuk penanyanya. Kuncinya juga tidak boleh berasal dari sana.
  const rows = JSON.stringify(await admin.assistantQuestion.findMany());
  const visitor = await admin.visitor.findFirstOrThrow({ include: { sessions: true } });
  for (const secret of [visitor.name, visitor.emailKey, visitor.sessions[0]!.id]) {
    assert.ok(!rows.includes(secret));
  }
});

test("salam, kalimat menyakiti diri, dan yang ditolak tidak dicatat", async () => {
  const cookie = await signIn();
  await ask({ question: "Halo Ariya!" }, cookie);
  await ask({ question: "aku pengen mati aja" }, cookie);
  await ask({ question: "" }, cookie);
  await ask({ question: "Ada berapa jurusan?" });
  assert.deepEqual(await recorded(), []);
});

test("tabelnya belum ada: Ariya tetap menjawab, dan log tidak memuat pertanyaannya", async () => {
  const cookie = await signIn();
  await admin.$executeRaw`ALTER TABLE binusverse."AssistantQuestion" RENAME TO "Pindah"`;
  try {
    const { status, data } = await ask({ question: "Ada berapa jurusan?" }, cookie);
    assert.equal(status, 200);
    assert.ok(data.kind === "answer" && data.by === "ai");
  } finally {
    await admin.$executeRaw`ALTER TABLE binusverse."Pindah" RENAME TO "AssistantQuestion"`;
  }
  assert.equal(logged.length, 1);
  assert.match(logged[0]!, /catat pertanyaan Ariya/);
  assert.ok(!logged[0]!.includes("jurusan"));
});

test("satu akun yang bertanya terus dihentikan, akun lain tidak ikut", async () => {
  const cookie = await signIn();
  for (let i = 0; i < ASSISTANT_LIMITS.perMinute; i += 1) {
    assert.equal((await ask({ question: "halo" }, cookie)).status, 200);
  }
  const { status, error: refused } = await ask({ question: "halo" }, cookie);
  assert.equal(status, 429);
  assert.equal(refused?.code, "RATE_LIMITED");
  assert.equal((await ask({ question: "halo" }, await signIn())).status, 200);
});
