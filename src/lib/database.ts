/** Dipakai website (src/server/) dan perintah Prisma (prisma/), jadi file ini tanpa impor. */

/**
 * Semua tabel ada di schema ini, bukan di `public`: isi `public` di Supabase
 * bisa dibuka dari luar lewat Data API. auth_service/ menulis nama yang sama.
 */
export const DATABASE_SCHEMA = "binusverse";

/** Nama host komputer sendiri, dari `new URL(alamat).hostname`. */
export const isLocalHost = (hostname: string) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(hostname);

/** Isi DATABASE_CA_CERT. Di file env sertifikat ditulis satu baris dengan `\n`. */
export const certificate = (text: string) => text.replace(/\\n/g, "\n");
