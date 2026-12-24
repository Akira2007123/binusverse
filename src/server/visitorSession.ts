import "server-only";
import { db } from "./db";
import { sessionKey } from "./sessionToken";

/**
 * Pemeriksaan sesi pengunjung, untuk halaman yang wajib login. Website hanya tahu sesinya
 * masih berlaku atau tidak: hak database-nya cuma kolom id dan expires_at, jadi nama dan
 * data pemiliknya tidak bisa dibaca dari sini.
 */

/** Harus sama dengan cookie pengunjung di auth_service. */
export const VISITOR_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-bv_account" : "bv_account";

export async function isSignedIn(token: string | undefined): Promise<boolean> {
  const id = sessionKey(token);
  if (!id) return false;
  const session = await db().visitorSession.findFirst({
    where: { id, expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  return session !== null;
}
