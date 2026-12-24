import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, afterEach, before, mock, test } from "node:test";
import { POST as selectOption } from "@/app/api/v1/ai-guide/selections/route";
import { POST as checkIn } from "@/app/api/v1/attendance-demo/check-in/route";
import { GET as zones } from "@/app/api/v1/campus/zones/route";
import { GET as health } from "@/app/api/v1/health/route";
import { POST as startSession } from "@/app/api/v1/sessions/route";
import { POST as tourEvent } from "@/app/api/v1/tour/events/route";
import type { PrismaClient } from "@/generated/prisma/client";
import { LIMITS, MAX_BODY_BYTES, SESSION } from "@/server/config";
import { createPrisma } from "@/server/createPrisma";
import { get, newSession, post, read } from "./client";
import { admin, clearVisitors, closeDatabase, prepareDatabase, WEB } from "./database";

before(prepareDatabase);
after(closeDatabase);
afterEach(clearVisitors);

const HOUR = 3_600_000;
const event = { checkpointId: "lobby", eventType: "reached" };
const idOf = (cookie: string) =>
  createHash("sha256")
    .update(cookie.slice(cookie.indexOf("=") + 1))
    .digest("hex");

test("sesi baru: cookie terkunci, token asli tidak ada di database atau jawaban", async () => {
  const response = await startSession(post("sessions", {}));
  const cookie = response.headers.get("set-cookie") ?? "";
  const token = /=([\w-]{43});/.exec(cookie)?.[1] ?? "";
  assert.match(cookie, /; HttpOnly; SameSite=Strict/);
  assert.match(cookie, /; Path=\/;/);
  const text = await response.text();
  assert.ok(token && !text.includes(token));
  assert.deepEqual(Object.keys(JSON.parse(text).data), ["expiresAt"]);

  const rows = await admin.anonymousSession.findMany();
  assert.deepEqual(
    rows.map((row) => row.id),
    [createHash("sha256").update(token).digest("hex")],
  );
  const hours = (rows[0]!.expiresAt.getTime() - rows[0]!.createdAt.getTime()) / HOUR;
  assert.ok(Math.abs(hours - SESSION.hours) < 0.01, `umur sesi ${hours} jam`);
});

test("sesi yang masih berlaku dipakai lagi, yang berakhir diganti", async () => {
  const cookie = await newSession();
  const again = await startSession(post("sessions", {}, { cookie }));
  assert.deepEqual([again.status, again.headers.get("set-cookie")], [200, null]);
  assert.equal(await admin.anonymousSession.count(), 1);

  await admin.anonymousSession.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  const late = await read(await tourEvent(post("tour/events", event, { cookie })));
  assert.deepEqual([late.status, late.error?.code], [401, "SESSION_REQUIRED"]);
  assert.equal((await startSession(post("sessions", {}, { cookie }))).status, 201);
  assert.equal(await admin.anonymousSession.count(), 2);
});

test("kejadian tercatat di sesi milik cookie, bukan sesi yang disebut di isi permintaan", async () => {
  const [mine, other] = [await newSession(), await newSession()];
  const ok = await read<Record<string, unknown>>(
    await tourEvent(post("tour/events", event, { cookie: mine })),
  );
  assert.equal(ok.status, 201);
  assert.deepEqual(Object.keys(ok.data), ["checkpointId", "eventType", "at"]);
  assert.equal((await admin.tourEvent.findFirstOrThrow()).sessionId, idOf(mine));

  const forged = { ...event, sessionId: idOf(other) };
  const denied = await read(await tourEvent(post("tour/events", forged, { cookie: mine })));
  assert.deepEqual([denied.status, denied.error?.code], [400, "INVALID_INPUT"]);

  // ID dari database (hash) tidak bisa dipakai sebagai cookie.
  const name = mine.slice(0, mine.indexOf("="));
  const bad = [undefined, `${name}=${idOf(other)}`, `${name}=${"A".repeat(43)}`, `${name}=`];
  for (const cookie of bad) {
    const { status } = await read(await tourEvent(post("tour/events", event, { cookie })));
    assert.equal(status, 401, String(cookie));
  }
  assert.equal(await admin.tourEvent.count(), 1);
});

test("absen demo: selalu berlabel demo, waktu dari server, tanpa nama kelas", async () => {
  const cookie = await newSession();
  const path = "attendance-demo/check-in";
  const { status, data } = await read<Record<string, unknown>>(
    await checkIn(post(path, { status: "early" }, { cookie })),
  );
  assert.equal(status, 201);
  assert.equal(data.demo, true);
  assert.match(String(data.notice), /bukan absensi resmi/);
  const row = await admin.attendanceDemo.findFirstOrThrow();
  assert.equal(row.status, "early");
  assert.ok(Math.abs(Date.now() - row.checkedAt.getTime()) < 10_000, "waktu tersimpan sebagai UTC");
  for (const body of [{}, { status: "hadir" }, { status: "present", name: "Budi" }]) {
    assert.equal((await checkIn(post(path, body, { cookie }))).status, 400);
  }
});

test("isi yang rusak, terlalu besar, bukan JSON, atau berisi SQL ditolak sebelum ke database", async () => {
  const cookie = await newSession();
  const big = JSON.stringify({ ...event, x: "a".repeat(MAX_BODY_BYTES) });
  const cases: [string, unknown, Record<string, string>, number][] = [
    ["JSON rusak", "{", {}, 400],
    ["kosong", "", {}, 400],
    ["array", [], {}, 400],
    ["__proto__", '{"__proto__":{"checkpointId":"lobby"},"eventType":"reached"}', {}, 400],
    ["SQL", { ...event, checkpointId: "lobby' OR '1'='1" }, {}, 400],
    ["objek Prisma", { ...event, checkpointId: { not: "" } }, {}, 400],
    ["terlalu besar", big, {}, 413],
    ["Content-Length palsu", big, { "content-length": "10" }, 413],
    ["bukan JSON", event, { "content-type": "text/plain" }, 415],
    ["form", "a=b", { "content-type": "application/x-www-form-urlencoded" }, 415],
  ];
  for (const [name, body, headers, status] of cases) {
    const response = await tourEvent(post("tour/events", body, { cookie, ...headers }));
    assert.equal(response.status, status, name);
  }
  assert.equal(await admin.tourEvent.count(), 0);
});

test("permintaan tulis dari situs lain ditolak", async () => {
  const cookie = await newSession();
  const origins = [
    undefined,
    "null",
    "https://jahat.example",
    "https://binusverse.test.jahat.example",
  ];
  for (const origin of origins) {
    for (const [route, path, body] of [
      [startSession, "sessions", {}],
      [tourEvent, "tour/events", event],
      [checkIn, "attendance-demo/check-in", { status: "present" }],
      [selectOption, "ai-guide/selections", { optionId: "tentang.apa" }],
    ] as const) {
      const { status, error } = await read(await route(post(path, body, { cookie, origin })));
      assert.deepEqual([status, error?.code], [403, "FORBIDDEN_ORIGIN"], `${path} ${origin}`);
    }
  }
});

test("batas kejadian per sesi, sesi baru, dan per alamat", async () => {
  const cookie = await newSession();
  const sessionId = idOf(cookie);
  const row = { sessionId, checkpointId: "lobby", eventType: "reached" };
  await admin.tourEvent.createMany({ data: Array(LIMITS.perSession - 1).fill(row) });
  assert.equal((await tourEvent(post("tour/events", event, { cookie }))).status, 201);
  const full = await tourEvent(post("tour/events", event, { cookie }));
  assert.deepEqual([full.status, full.headers.get("retry-after")], [429, "60"]);
  // Jenis kejadian lain punya hitungan sendiri, dan menit berikutnya boleh lagi.
  assert.equal(
    (await checkIn(post("attendance-demo/check-in", { status: "present" }, { cookie }))).status,
    201,
  );
  const old = new Date(Date.now() - LIMITS.windowMs - 1000);
  await admin.tourEvent.updateMany({ data: { createdAt: old } });
  assert.equal((await tourEvent(post("tour/events", event, { cookie }))).status, 201);

  const lifetime = LIMITS.perSessionTotal - LIMITS.perSession - 1;
  await admin.tourEvent.createMany({ data: Array(lifetime).fill({ ...row, createdAt: old }) });
  assert.equal((await tourEvent(post("tour/events", event, { cookie }))).status, 429);

  const expiresAt = new Date(Date.now() + HOUR);
  await admin.anonymousSession.createMany({
    data: Array.from({ length: LIMITS.newSessions }, (_, i) => ({ id: `banjir-${i}`, expiresAt })),
  });
  assert.equal((await startSession(post("sessions", {}))).status, 429);
  // Pengunjung yang sudah punya sesi tidak terganggu.
  assert.equal((await startSession(post("sessions", {}, { cookie }))).status, 200);

  const ip = { "x-real-ip": "203.0.113.9" };
  for (let i = 0; i < LIMITS.perIp.read; i += 1) {
    assert.equal((await zones(get("campus/zones?x=1", ip))).status, 400);
  }
  assert.equal((await zones(get("campus/zones", ip))).status, 429);
});

test("sesi lama dihapus bersama kejadiannya, yang belum lewat masa simpan tetap ada", async () => {
  const day = 24 * HOUR;
  const past = (days: number) => new Date(Date.now() - days * day);
  for (const [id, days] of [
    ["lama", SESSION.retentionDays + 1],
    ["baru", SESSION.retentionDays - 1],
  ] as const) {
    await admin.anonymousSession.create({
      data: {
        id,
        createdAt: past(days + 1),
        expiresAt: past(days),
        tourEvents: { create: { checkpointId: "lobby", eventType: "reached" } },
        attendanceDemos: { create: { status: "present", checkedAt: past(days) } },
        guideSelections: { create: { optionId: "tentang.apa" } },
      },
    });
  }
  await newSession();
  assert.equal(await admin.anonymousSession.count({ where: { id: "lama" } }), 0);
  assert.equal(await admin.anonymousSession.count({ where: { id: "baru" } }), 1);
  for (const count of [
    await admin.tourEvent.count(),
    await admin.attendanceDemo.count(),
    await admin.guideSelection.count(),
  ]) {
    assert.equal(count, 1);
  }
});

test("pengunjung yang datang bersamaan tetap mendapat sesi saat sesi lama dihapus", async () => {
  const row = (id: string, days: number) => ({
    id,
    createdAt: new Date(Date.now() - 40 * 24 * HOUR),
    expiresAt: new Date(Date.now() + days * 24 * HOUR),
  });
  const rows = (name: string, count: number, days: number) =>
    admin.anonymousSession.createMany({
      data: Array.from({ length: count }, (_, i) => row(`${name}-${i}`, days)),
    });
  // Cukup banyak baris supaya indeksnya dipakai, seperti di database sungguhan.
  await rows("aktif", 2000, 1);
  for (let round = 0; round < 8; round += 1) {
    await rows(`lama-${round}`, 40, -(SESSION.retentionDays + 1));
    const started = await Promise.all([1, 2, 3].map(() => startSession(post("sessions", {}))));
    assert.deepEqual(
      started.map((res) => res.status),
      [201, 201, 201],
    );
  }
});

test("gagal menghapus sesi lama tidak menggagalkan sesi baru", async () => {
  const lines: string[] = [];
  mock.method(console, "error", (line: string) => lines.push(line));
  const expiresAt = new Date(Date.now() - (SESSION.retentionDays + 1) * 24 * HOUR);
  await admin.anonymousSession.create({ data: { id: "lama", expiresAt } });
  await admin.$executeRawUnsafe(`REVOKE DELETE ON binusverse."AnonymousSession" FROM ${WEB}`);
  try {
    assert.equal((await startSession(post("sessions", {}))).status, 201);
    assert.equal(JSON.parse(lines[0]!).route, "hapus sesi lama");
  } finally {
    await admin.$executeRawUnsafe(`GRANT DELETE ON binusverse."AnonymousSession" TO ${WEB}`);
    mock.restoreAll();
  }
});

test("database hampir penuh: kejadian anonim baru ditolak, sesinya tetap berlaku", async () => {
  const cookie = await newSession();
  const limits = LIMITS as { databaseBytes: number };
  const normal = limits.databaseBytes;
  limits.databaseBytes = 1;
  try {
    assert.equal((await startSession(post("sessions", {}))).status, 429);
    const status = { status: "present" };
    assert.equal((await checkIn(post("attendance-demo/check-in", status, { cookie }))).status, 429);
    assert.equal((await startSession(post("sessions", {}, { cookie }))).status, 200);
  } finally {
    limits.databaseBytes = normal;
  }
});

test("database mati atau belum dipasang: 503 yang sama, tanpa alamat atau nama akun", async () => {
  const store = globalThis as { bvPrisma?: PrismaClient };
  const working = store.bvPrisma;
  const lines: string[] = [];
  mock.method(console, "error", (line: string) => lines.push(line));
  try {
    // Kata sandi salah: PostgreSQL menjawab dengan nama akun di pesannya.
    const url = new URL(process.env.DATABASE_URL!);
    url.password = "salah";
    store.bvPrisma = createPrisma(url.href);
    const denied = await health(get("health"));
    const text = await denied.text();
    assert.equal(denied.status, 503);
    assert.equal(JSON.parse(text).error.code, "DATABASE_UNAVAILABLE");
    for (const secret of [url.username, url.hostname, "salah", "authentication failed"]) {
      assert.ok(!text.includes(secret) && !lines.join().includes(secret), secret);
    }
    const log = JSON.parse(lines[0]!);
    assert.deepEqual(
      [log.route, log.requestId],
      ["GET /health", denied.headers.get("x-request-id")],
    );
    assert.ok(log.causes.includes("28P01"), "kode sebabnya tetap ada di log");
    await store.bvPrisma.$disconnect();

    const saved = process.env.DATABASE_URL;
    store.bvPrisma = undefined;
    delete process.env.DATABASE_URL;
    assert.equal((await zones(get("campus/zones"))).status, 503);
    assert.equal((await startSession(post("sessions", {}))).status, 503);
    process.env.DATABASE_URL = saved;
  } finally {
    mock.restoreAll();
    store.bvPrisma = working;
  }
});
