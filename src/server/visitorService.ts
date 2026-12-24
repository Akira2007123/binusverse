import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { z } from "zod";
import { LIMITS, SESSION } from "./config";
import { openGuideOption } from "./contentService";
import { db } from "./db";
import { ApiError } from "./errors";
import { logError } from "./log";
import type { checkInBody, guideSelectionBody, tourEventBody } from "./schemas";

/**
 * Sesi pengunjung anonim dan kejadiannya. Kepemilikan sesi dibuktikan dengan
 * token acak di cookie HttpOnly. Database hanya menyimpan SHA-256-nya, jadi
 * isi database tidak bisa dipakai untuk melanjutkan sesi orang lain.
 */

const HOUR = 3_600_000;

/** Awalan __Host- membuat browser hanya menerima cookie ini lewat HTTPS dari situs ini sendiri. */
const SECURE = process.env.NODE_ENV === "production";
export const SESSION_COOKIE = SECURE ? "__Host-bv_sesi" : "bv_sesi";

const sessionId = (token: string) => createHash("sha256").update(token).digest("hex");

function readToken(headers: Headers): string | null {
  for (const part of (headers.get("cookie") ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === SESSION_COOKIE && value && /^[A-Za-z0-9_-]{43}$/.test(value)) return value;
  }
  return null;
}

async function findSession(headers: Headers) {
  const token = readToken(headers);
  if (!token) return null;
  return db().anonymousSession.findFirst({
    where: { id: sessionId(token), expiresAt: { gt: new Date() } },
  });
}

let size = { bytes: 0, checkedAt: -Infinity };

/** Menolak catatan anonim baru bila databasenya hampir penuh. Ukurannya dicek sekali semenit. */
async function assertRoom() {
  if (Date.now() - size.checkedAt > LIMITS.windowMs) {
    const [row] = await db().$queryRaw<[{ bytes: bigint }]>`
      SELECT pg_database_size(current_database()) AS bytes`;
    size = { bytes: Number(row.bytes), checkedAt: Date.now() };
  }
  if (size.bytes > LIMITS.databaseBytes) throw new ApiError("RATE_LIMITED");
}

/** Sesi yang masih berlaku dipakai lagi, supaya memuat ulang halaman tidak menambah baris. */
export async function startSession(headers: Headers) {
  const current = await findSession(headers);
  if (current) return { expiresAt: current.expiresAt };

  const now = Date.now();
  const recent = await db().anonymousSession.count({
    where: { createdAt: { gt: new Date(now - LIMITS.windowMs) } },
  });
  if (recent >= LIMITS.newSessions) throw new ApiError("RATE_LIMITED");
  await purgeOldSessions(now);
  await assertRoom();

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now + SESSION.hours * HOUR);
  await db().anonymousSession.create({ data: { id: sessionId(token), expiresAt } });
  const cookie = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    `Max-Age=${SESSION.hours * 3_600}`,
    "HttpOnly",
    "SameSite=Strict",
    ...(SECURE ? ["Secure"] : []),
  ].join("; ");
  return { expiresAt, cookie };
}

/**
 * Kejadian di sesi itu ikut terhapus (ON DELETE CASCADE). Dicari dulu lalu
 * dihapus menurut ID, supaya sekali jalan paling banyak SESSION.purgeBatch. Kalau
 * gagal, sesi baru tetap dibuat dan sesi berikutnya mencoba lagi.
 */
async function purgeOldSessions(now: number) {
  try {
    const old = await db().anonymousSession.findMany({
      where: { expiresAt: { lt: new Date(now - SESSION.retentionDays * 24 * HOUR) } },
      orderBy: { expiresAt: "asc" },
      take: SESSION.purgeBatch,
      select: { id: true },
    });
    if (old.length === 0) return;
    await db().anonymousSession.deleteMany({ where: { id: { in: old.map(({ id }) => id) } } });
  } catch (error) {
    logError("hapus sesi lama", error);
  }
}

/** `count` menghitung kejadian sesi ini di satu tabel, sejak waktu tertentu atau semuanya. */
async function requireSession(
  headers: Headers,
  count: (where: { sessionId: string; createdAt?: { gt: Date } }) => Promise<number>,
): Promise<string> {
  const session = await findSession(headers);
  if (!session) throw new ApiError("SESSION_REQUIRED");
  const [recent, total] = await Promise.all([
    count({ sessionId: session.id, createdAt: { gt: new Date(Date.now() - LIMITS.windowMs) } }),
    count({ sessionId: session.id }),
  ]);
  if (recent >= LIMITS.perSession || total >= LIMITS.perSessionTotal) {
    throw new ApiError("RATE_LIMITED");
  }
  await assertRoom();
  return session.id;
}

export async function recordTourEvent(headers: Headers, body: z.infer<typeof tourEventBody>) {
  const session = await requireSession(headers, (where) => db().tourEvent.count({ where }));
  const checkpoint = await db().tourCheckpoint.findFirst({
    where: { id: body.checkpointId, isPublished: true, zone: { isPublished: true } },
    select: { id: true },
  });
  if (!checkpoint) throw new ApiError("NOT_FOUND");
  const event = await db().tourEvent.create({
    data: { sessionId: session, checkpointId: checkpoint.id, eventType: body.eventType },
  });
  return { checkpointId: event.checkpointId, eventType: event.eventType, at: event.createdAt };
}

export async function recordCheckIn(headers: Headers, body: z.infer<typeof checkInBody>) {
  const session = await requireSession(headers, (where) => db().attendanceDemo.count({ where }));
  const demo = await db().attendanceDemo.create({
    data: { sessionId: session, status: body.status, checkedAt: new Date() },
  });
  return {
    demo: true,
    notice: "Simulasi BINUSVERSE, bukan absensi resmi BINUS.",
    status: demo.status,
    checkedAt: demo.checkedAt,
  };
}

export async function recordGuideSelection(
  headers: Headers,
  body: z.infer<typeof guideSelectionBody>,
) {
  const session = await requireSession(headers, (where) => db().guideSelection.count({ where }));
  const option = await openGuideOption(body.optionId);
  await db().guideSelection.create({ data: { sessionId: session, optionId: option.id } });
  return option;
}
