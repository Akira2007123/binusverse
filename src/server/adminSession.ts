import "server-only";
import { db } from "./db";
import { sessionKey } from "./sessionToken";

/**
 * Pemeriksaan sesi admin. Sesinya dibuat dan dihapus oleh layanan Python
 * (auth_service/); di sini hanya dibaca. Akun database website tidak bisa
 * membaca hash kata sandi atau membuat sesi sendiri.
 */

/** Harus sama dengan cookie admin di auth_service. */
export const ADMIN_COOKIE = process.env.NODE_ENV === "production" ? "__Host-bv_admin" : "bv_admin";

/** Pemilik sesi yang masih berlaku, atau null. */
export async function findAdmin(token: string | undefined) {
  const id = sessionKey(token);
  if (!id) return null;
  const session = await db().adminSession.findFirst({
    where: { id, expiresAt: { gt: new Date() } },
    select: { expiresAt: true, admin: { select: { id: true, username: true } } },
  });
  return session && { ...session.admin, expiresAt: session.expiresAt };
}
