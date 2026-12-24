import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";

/**
 * Pemeriksaan sesi admin. Sesinya dibuat dan dihapus oleh layanan Python
 * (auth_service/); di sini hanya dibaca. Akun database website tidak bisa
 * membaca hash kata sandi atau membuat sesi sendiri.
 */

/** Harus sama dengan cookie admin di auth_service. */
export const ADMIN_COOKIE = process.env.NODE_ENV === "production" ? "__Host-bv_admin" : "bv_admin";

/** Pemilik sesi yang masih berlaku, atau null. */
export async function findAdmin(token: string | undefined) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const session = await db().adminSession.findFirst({
    where: {
      id: createHash("sha256").update(token).digest("hex"),
      expiresAt: { gt: new Date() },
    },
    select: { expiresAt: true, admin: { select: { id: true, username: true } } },
  });
  return session && { ...session.admin, expiresAt: session.expiresAt };
}
