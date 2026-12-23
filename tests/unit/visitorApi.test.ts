import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";

type Call = { path: string; body: unknown };
let calls: Call[] = [];
let answer: (path: string) => number = () => 201;

beforeEach(() => {
  calls = [];
  answer = () => 201;
  mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    calls.push({ path, body: JSON.parse(String(init.body)) });
    return new Response(null, { status: answer(path) });
  });
});
afterEach(() => mock.restoreAll());

/** Modul baru tiap kali: sesi dan tanda berhentinya disimpan di modul. */
let version = 0;
async function load(backend: string): Promise<typeof import("@/lib/visitorApi")> {
  process.env.NEXT_PUBLIC_BACKEND = backend;
  version += 1;
  return import(`../../src/lib/visitorApi.ts?v=${version}`);
}
const settle = () => new Promise((done) => setTimeout(done, 20));

test("tanpa NEXT_PUBLIC_BACKEND tidak ada permintaan sama sekali", async () => {
  const api = await load("");
  api.recordGuideSelection("tentang", "apa");
  api.recordCheckIn("present");
  await settle();
  assert.deepEqual(calls, []);
});

test("satu sesi dipakai untuk semua kejadian", async () => {
  const api = await load("1");
  api.recordGuideSelection("tentang", "apa");
  api.recordCheckIn("early");
  await settle();
  assert.deepEqual(calls, [
    { path: "/api/v1/sessions", body: {} },
    { path: "/api/v1/ai-guide/selections", body: { optionId: "tentang.apa" } },
    { path: "/api/v1/attendance-demo/check-in", body: { status: "early" } },
  ]);
});

test("sesi yang berakhir dibuat ulang sekali saja", async () => {
  const api = await load("1");
  answer = (path) => (path.endsWith("sessions") ? 201 : 401);
  api.recordCheckIn("present");
  await settle();
  assert.equal(calls.length, 4);
  api.recordCheckIn("present");
  await settle();
  assert.equal(calls.length, 4);
});

test("database mati: berhenti mencoba, tanpa galat yang lolos", async () => {
  const api = await load("1");
  answer = () => 503;
  api.recordCheckIn("present");
  await settle();
  api.recordGuideSelection("tentang", "apa");
  await settle();
  assert.equal(calls.length, 1);
});
