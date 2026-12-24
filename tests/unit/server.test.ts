import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS } from "@/server/config";
import { connectionConfig } from "@/server/createPrisma";
import { ApiError, errorCodes, toApiError } from "@/server/errors";
import { limitByIp } from "@/server/rateLimit";
import { checkInBody, guideSelectionBody, tourEventBody } from "@/server/schemas";

const LOCAL = "postgresql://web:password@localhost:5432/binusverse";
const REMOTE = `postgresql://web.abc:${encodeURIComponent("p@ss")}@db.example.com:6543/postgres`;

test("koneksi ke luar selalu TLS dengan sertifikat diperiksa", () => {
  const strict = { rejectUnauthorized: true };
  assert.deepEqual(connectionConfig(REMOTE, "").ssl, strict);
  assert.deepEqual(connectionConfig(`${REMOTE}?sslmode=disable`, "").ssl, strict);
  assert.deepEqual(connectionConfig(REMOTE, "-----A\\nB").ssl, { ...strict, ca: "-----A\nB" });
  assert.equal(connectionConfig(LOCAL).ssl, false);
});

test("alamat database diurai termasuk karakter khusus di kata sandi", () => {
  const { host, port, user, password, database } = connectionConfig(REMOTE);
  assert.deepEqual(
    { host, port, user, password, database },
    {
      ...{ host: "db.example.com", port: 6543, database: "postgres" },
      ...{ user: "web.abc", password: "p@ss" },
    },
  );
  assert.equal(connectionConfig("postgres://a:pass@localhost/x").port, 5432);
  assert.throws(() => connectionConfig("mysql://a:pass@localhost/x"));
});

test("galat koneksi menjadi 503, yang lain 500, tanpa membawa pesan aslinya", () => {
  // Bentuk asli dari Prisma 7 + adapter pg.
  const fromDriver = (code: string, cause: object) =>
    Object.assign(new Error("Invalid invocation at db.example.com"), {
      code,
      meta: { driverAdapterError: { cause } },
    });
  const denied = fromDriver("P1000", {
    originalCode: "28P01",
    originalMessage: 'password authentication failed for user "web"',
    kind: "AuthenticationFailed",
  });
  assert.deepEqual(errorCodes(denied), ["P1000", "28P01"]);
  assert.equal(toApiError(denied).code, "DATABASE_UNAVAILABLE");

  // Pooler Supabase: proyek dijeda atau alamatnya salah. Lalu database yang hanya bisa dibaca.
  for (const code of ["XX000", "25006", "42501", "57P01"]) {
    const cause = {
      originalCode: code,
      code,
      kind: "postgres",
      message: "Tenant or user not found",
    };
    assert.equal(toApiError(fromDriver("P2039", cause)).code, "DATABASE_UNAVAILABLE", code);
  }
  assert.equal(toApiError(fromDriver("P2010", { originalCode: "42601" })).code, "INTERNAL");
  // $queryRaw tidak meneruskan kode jaringannya, hanya jenisnya.
  for (const kind of ["DatabaseNotReachable", "TlsConnectionError", "SocketTimeout"]) {
    const offline = fromDriver("P2010", { kind });
    assert.deepEqual(errorCodes(offline), ["P2010", kind]);
    assert.equal(toApiError(offline).code, "DATABASE_UNAVAILABLE", kind);
  }

  for (const message of [
    "Connection terminated unexpectedly",
    "Connection terminated due to connection timeout",
    "timeout exceeded when trying to connect",
    "Query read timeout",
  ]) {
    assert.deepEqual(errorCodes(new Error(message)), ["CONNECTION_LOST"]);
    assert.equal(toApiError(new Error(message)).code, "DATABASE_UNAVAILABLE");
  }

  const unique = Object.assign(new Error("rahasia"), { code: "P2002" });
  assert.equal(toApiError(unique).code, "INTERNAL");
  assert.doesNotMatch(toApiError(unique).message, /rahasia/);
  assert.equal(toApiError("teks").code, "INTERNAL");

  const known = new ApiError("NOT_FOUND");
  assert.equal(toApiError(known), known);
});

test("rantai galat yang berputar tidak membuat server macet", () => {
  const loop: { code: string; cause?: unknown } = { code: "P2002" };
  loop.cause = loop;
  assert.deepEqual(errorCodes(loop), ["P2002"]);
});

test("batas per alamat: jatah habis ditolak, menit berikutnya boleh lagi", () => {
  const visitor = new Headers({ "x-real-ip": "203.0.113.7" });
  const other = new Headers({ "x-real-ip": "203.0.113.8" });
  const now = 1_000_000;
  for (let i = 0; i < LIMITS.perIp.session; i += 1) limitByIp(visitor, "session", now);
  assert.throws(() => limitByIp(visitor, "session", now), { code: "RATE_LIMITED" });
  limitByIp(other, "session", now);
  limitByIp(visitor, "read", now);
  limitByIp(visitor, "session", now + LIMITS.windowMs);
});

test("masukan API menolak field asing, nilai di luar daftar, dan ID aneh", () => {
  const event = { checkpointId: "lobby", eventType: "reached" };
  tourEventBody.parse(event);
  assert.ok(!tourEventBody.safeParse({ ...event, sessionId: "x" }).success);
  assert.ok(!tourEventBody.safeParse({ ...event, eventType: "deleted" }).success);
  assert.ok(!checkInBody.safeParse({ status: "hadir" }).success);
  for (const optionId of ["", "a'b", "a b", "../a", "a..b", ".a", "a%", "a".repeat(65), 1, null]) {
    assert.ok(!guideSelectionBody.safeParse({ optionId }).success, String(optionId));
  }
});
