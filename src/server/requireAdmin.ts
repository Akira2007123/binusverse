import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ADMIN_COOKIE, findAdmin } from "./adminSession";
import { readSession } from "./readSession";

/**
 * Wajib dipanggil di setiap halaman, Server Action, dan Route Handler admin,
 * tepat sebelum datanya dibaca atau diubah. Mengandalkan layout atau tombol yang
 * disembunyikan tidak cukup, karena keduanya bisa dilewati.
 */
export const requireAdmin = cache(async () => {
  // Tanpa database, halaman admin tidak ada sama sekali.
  if (!process.env.DATABASE_URL) notFound();
  const admin = await readSession("admin", ADMIN_COOKIE, findAdmin);
  if (!admin) redirect("/admin/login");
  return admin;
});
