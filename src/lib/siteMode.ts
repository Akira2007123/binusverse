/**
 * SITE_MODE: kode yang sama dipasang sebagai dua website di Vercel, masing-masing dengan
 * isi variabel ini. Lihat docs/akun.md.
 *
 * - "admin": hanya halaman admin. Alamat lain dialihkan ke sana (next.config.ts).
 * - "publik": semuanya kecuali halaman admin.
 * - kosong: semuanya di satu alamat, untuk komputer sendiri.
 *
 * Layanan Python memeriksanya juga: serves() di auth_service/settings.py.
 */
const mode = process.env.SITE_MODE || "";
// Salah ketik harus menggagalkan build, bukan diam-diam membuka halaman admin di situs publik.
if (!["", "admin", "publik"].includes(mode)) {
  throw new Error('SITE_MODE harus "admin", "publik", atau kosong.');
}

export const ADMIN_SITE = mode === "admin";
export const HAS_ADMIN_PAGES = mode !== "publik";
