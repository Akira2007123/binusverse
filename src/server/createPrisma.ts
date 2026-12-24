import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { certificate, DATABASE_SCHEMA, isLocalHost } from "@/lib/database";

/**
 * Pengaturan koneksi dari alamat `postgresql://pengguna:kata-sandi@host:port/database`.
 *
 * Di luar komputer sendiri koneksi selalu terenkripsi dan sertifikatnya
 * diperiksa, apa pun isi alamatnya. Supabase memakai sertifikat buatan sendiri,
 * jadi isi CA-nya harus ada di DATABASE_CA_CERT.
 */
export function connectionConfig(databaseUrl: string, ca = process.env.DATABASE_CA_CERT) {
  const url = new URL(databaseUrl);
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error("Alamat database harus diawali postgresql://");
  }
  return {
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: isLocalHost(url.hostname)
      ? false
      : { rejectUnauthorized: true, ...(ca && { ca: certificate(ca) }) },
    // Kecil, karena tiap server Vercel punya kumpulan koneksinya sendiri.
    max: 5,
    idleTimeoutMillis: 5_000,
    // Database mati harus cepat ketahuan, bukan membuat pengunjung menunggu.
    connectionTimeoutMillis: 4_000,
    // Sedikit di atas statement_timeout akunnya, untuk pooler yang menerima lalu diam.
    query_timeout: 7_000,
  };
}

/**
 * Dipakai website dan skrip di prisma/. Website memakainya lewat db() di db.ts. `options` untuk
 * skrip yang satu perintahnya boleh lebih lama.
 */
export function createPrisma(
  databaseUrl: string,
  options?: { query_timeout: number },
): PrismaClient {
  const config = { ...connectionConfig(databaseUrl), ...options };
  return new PrismaClient({ adapter: new PrismaPg(config, { schema: DATABASE_SCHEMA }) });
}
