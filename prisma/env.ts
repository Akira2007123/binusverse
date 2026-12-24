import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { certificate, DATABASE_SCHEMA, isLocalHost } from "../src/lib/database";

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

export const adminDatabaseUrl = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;

/**
 * Alamat untuk perintah `prisma`. TLS dan pemeriksaan sertifikat harus diminta di
 * alamatnya, jadi di sini selalu diminta untuk database di luar komputer sendiri,
 * sama seperti connectionConfig() di src/server/createPrisma.ts.
 */
export function cliDatabaseUrl(databaseUrl: string, ca = process.env.DATABASE_CA_CERT): string {
  const url = new URL(databaseUrl);
  url.searchParams.set("schema", DATABASE_SCHEMA);
  if (isLocalHost(url.hostname)) return url.href;
  url.searchParams.set("sslmode", "require");
  url.searchParams.set("sslaccept", "strict");
  if (ca) {
    const file = join(mkdtempSync(join(tmpdir(), "bv-ca-")), "ca.pem");
    writeFileSync(file, certificate(ca));
    url.searchParams.set("sslcert", file);
  }
  return url.href;
}

/**
 * `migrate dev`, `migrate reset`, dan `db push` bisa mengosongkan database, jadi
 * hanya boleh memakai database di komputer sendiri. Migrasi juga butuh satu koneksi
 * yang tetap, sedangkan port 6543 Supabase membaginya per transaksi.
 */
export function assertSafeCommand(args: readonly string[], databaseUrl: string) {
  const { hostname, port } = new URL(databaseUrl);
  if (isLocalHost(hostname)) return;
  if (args.some((arg) => ["dev", "reset", "push"].includes(arg))) {
    throw new Error(
      `Perintah ini bisa menghapus isi database, sedangkan alamatnya mengarah ke ${hostname}. ` +
        "Arahkan DATABASE_ADMIN_URL ke database di komputer sendiri. " +
        "Untuk database website pakai npm run db:migrate.",
    );
  }
  if (args.includes("migrate") && port === "6543") {
    throw new Error(
      "Migrasi memakai Session pooler: ganti port 6543 di DATABASE_ADMIN_URL jadi 5432.",
    );
  }
}
