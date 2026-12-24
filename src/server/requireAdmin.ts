import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { HAS_ADMIN_PAGES } from "@/lib/siteMode";
import { ADMIN_COOKIE, findAdmin } from "./adminSession";
import { readSession } from "./readSession";

/**
 * Wajib dipanggil di setiap halaman, Server Action, dan Route Handler admin,
 * tepat sebelum datanya dibaca atau diubah. Mengandalkan layout atau tombol yang
 * disembunyikan tidak cukup, karena keduanya bisa dilewati.
 */
export const requireAdmin = cache(async () => {
  // Tanpa database, atau di situs publik yang sudah dipisah, halaman admin tidak ada sama sekali.
  if (!process.env.DATABASE_URL || !HAS_ADMIN_PAGES) notFound();
  const admin = await readSession("admin", ADMIN_COOKIE, findAdmin);
  if (!admin) redirect("/admin/login");
  return admin;
});
