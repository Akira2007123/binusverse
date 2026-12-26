import "server-only";
import { LIMITS } from "./config";
import { db } from "./db";
import { ApiError } from "./errors";

let size = { bytes: 0, checkedAt: -Infinity };

/** Menolak catatan anonim baru bila databasenya hampir penuh. Ukurannya dicek sekali semenit. */
export async function assertRoom() {
  if (Date.now() - size.checkedAt > LIMITS.windowMs) {
    const [row] = await db().$queryRaw<[{ bytes: bigint }]>`
      SELECT pg_database_size(current_database()) AS bytes`;
    size = { bytes: Number(row.bytes), checkedAt: Date.now() };
  }
  if (size.bytes > LIMITS.databaseBytes) throw new ApiError("RATE_LIMITED");
}
