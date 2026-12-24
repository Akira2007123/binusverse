import "server-only";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { ADMIN_COOKIE, findAdmin } from "./adminSession";
import { ApiError, toApiError } from "./errors";
import { logError } from "./log";
import { limitByIp } from "./rateLimit";

/**
 * Wajib dipanggil di setiap halaman, Server Action, dan Route Handler admin,
 * tepat sebelum datanya dibaca atau diubah. Mengandalkan layout atau tombol yang
 * disembunyikan tidak cukup, karena keduanya bisa dilewati.
 */
export const requireAdmin = cache(async () => {
  // Tanpa database, halaman admin tidak ada sama sekali.
  if (!process.env.DATABASE_URL) notFound();
  // Sesi diperiksa di setiap permintaan, tidak pernah saat build atau prefetch.
  await connection();
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const requestHeaders = await headers();
  let admin: Awaited<ReturnType<typeof findAdmin>>;
  try {
    if (token) limitByIp(requestHeaders, "read");
    admin = await findAdmin(token);
  } catch (caught) {
    logError("admin", caught);
    // Pesan galat asli bisa memuat nama host dan akun database.
    throw new ApiError(toApiError(caught).code);
  }
  if (!admin) redirect("/admin/login");
  return admin;
});
