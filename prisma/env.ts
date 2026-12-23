/**
 * Alamat database untuk migrasi dan seed: DATABASE_ADMIN_URL, akun yang boleh
 * mengubah tabel dan isi kampus. Website memakai DATABASE_URL (hak minimum).
 * Di komputer sendiri cukup DATABASE_URL saja. Lihat docs/database.md.
 *
 * Prisma 7 tidak membaca file .env sendiri, jadi dibaca di sini. Variabel yang
 * sudah terpasang di terminal tidak ditimpa.
 */
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // File itu tidak ada: cukup memakai variabel yang sudah terpasang.
  }
}

export const adminDatabaseUrl = process.env.DATABASE_ADMIN_URL ?? process.env.DATABASE_URL;
