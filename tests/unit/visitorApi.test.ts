import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { createVisitorApi } from "@/lib/visitorApi";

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

const settle = () => new Promise((done) => setTimeout(done, 20));
const isSession = (path: string) => path.endsWith("sessions");

test("tanpa NEXT_PUBLIC_BACKEND tidak ada permintaan sama sekali", async () => {
  const api = createVisitorApi(false);
  api.recordGuideSelection("tentang", "apa");
  api.recordCheckIn("present");
  await settle();
  assert.deepEqual(calls, []);
});

test("satu sesi dipakai untuk semua kejadian", async () => {
  const api = createVisitorApi(true);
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
  const api = createVisitorApi(true);
  answer = (path) => (isSession(path) ? 201 : 401);
  api.recordCheckIn("present");
  await settle();
  assert.equal(calls.length, 4);
  api.recordCheckIn("present");
  await settle();
  assert.equal(calls.length, 4);
});

test("database mati: berhenti mencoba, tanpa galat yang lolos", async () => {
  for (const down of [() => 503, (path: string) => (isSession(path) ? 201 : 503)]) {
    calls = [];
    answer = down;
    const api = createVisitorApi(true);
    api.recordCheckIn("present");
    await settle();
    const before = calls.length;
    api.recordGuideSelection("tentang", "apa");
    await settle();
    assert.equal(calls.length, before);
  }
});

test("terlalu ramai (429): kejadian itu dilewati, berikutnya dicoba lagi", async () => {
  for (const busy of [isSession, (path: string) => !isSession(path)]) {
    calls = [];
    const api = createVisitorApi(true);
    answer = (path) => (busy(path) ? 429 : 201);
    api.recordCheckIn("present");
    await settle();
    answer = () => 201;
    api.recordCheckIn("early");
    await settle();
    assert.deepEqual(calls.at(-1), {
      path: "/api/v1/attendance-demo/check-in",
      body: { status: "early" },
    });
  }
});
