import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS } from "@/server/config";
import { connectionConfig } from "@/server/createPrisma";
import { ApiError, errorCodes, toApiError } from "@/server/errors";
import { limitByIp } from "@/server/rateLimit";
import { checkInBody, guideSelectionBody, tourEventBody } from "@/server/schemas";

const LOCAL = "mysql://web:password@localhost:3306/binusverse";
const REMOTE = `mysql://a.web:${encodeURIComponent("p@ss")}@db.example.com:4000/binusverse`;

test("koneksi ke luar selalu TLS dengan sertifikat diperiksa", () => {
  const strict = { rejectUnauthorized: true, servername: "db.example.com" };
  assert.deepEqual(connectionConfig(REMOTE).ssl, strict);
  assert.deepEqual(connectionConfig(`${REMOTE}?sslaccept=accept_invalid_certs`).ssl, strict);
  assert.deepEqual(connectionConfig(REMOTE, "-----A\\nB").ssl, { ...strict, ca: "-----A\nB" });
  assert.equal(connectionConfig(REMOTE).allowPublicKeyRetrieval, false);
  assert.equal(connectionConfig(LOCAL).ssl, false);
});

test("alamat database diurai termasuk karakter khusus di kata sandi", () => {
  const { host, port, user, password, database } = connectionConfig(REMOTE);
  assert.deepEqual(
    { host, port, user, password, database },
    { host: "db.example.com", port: 4000, user: "a.web", password: "p@ss", database: "binusverse" },
  );
  assert.equal(connectionConfig("mysql://a:pass@localhost/x").port, 3306);
  assert.throws(() => connectionConfig("postgres://a:pass@localhost/x"));
});

test("galat koneksi menjadi 503, yang lain 500, tanpa membawa pesan aslinya", () => {
  // Bentuk asli dari Prisma 7 + adapter mariadb saat kata sandi salah.
  const denied = Object.assign(new Error("Invalid invocation at db.example.com"), {
    code: "P2039",
    meta: {
      driverAdapterError: {
        cause: {
          originalCode: "45028",
          code: 45028,
          cause: "(conn:57, no: 1045, SQLState: 28000) Access denied for user 'web'@'10.0.0.1'",
        },
      },
    },
  });
  assert.deepEqual(errorCodes(denied), ["P2039", "45028", "1045"]);
  assert.equal(toApiError(denied).code, "DATABASE_UNAVAILABLE");

  const refused = Object.assign(new Error("x"), {
    code: "P2010",
    meta: { driverAdapterError: { cause: { code: 1, cause: "connect ECONNREFUSED 10.0.0.1:1" } } },
  });
  assert.equal(toApiError(refused).code, "DATABASE_UNAVAILABLE");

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
