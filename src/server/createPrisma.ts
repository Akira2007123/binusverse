import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Pengaturan koneksi dari alamat `mysql://pengguna:kata-sandi@host:port/database`.
 *
 * Di luar komputer sendiri koneksi selalu terenkripsi dan sertifikatnya
 * diperiksa, apa pun isi alamatnya. Penyedia yang memakai sertifikat buatan
 * sendiri (misalnya Aiven) butuh isi CA-nya di DATABASE_CA_CERT.
 */
export function connectionConfig(databaseUrl: string, ca = process.env.DATABASE_CA_CERT) {
  const url = new URL(databaseUrl);
  if (url.protocol !== "mysql:" && url.protocol !== "mariadb:") {
    throw new Error("Alamat database harus diawali mysql://");
  }
  const local = LOCAL_HOSTS.has(url.hostname);
  return {
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: local ? false : { rejectUnauthorized: true, ...(ca && { ca: ca.replace(/\\n/g, "\n") }) },
    // Akun MySQL 8 tanpa TLS meminta kunci publik server; hanya boleh di komputer sendiri.
    allowPublicKeyRetrieval: local,
    // Kecil, karena tiap server Vercel punya kumpulan koneksinya sendiri.
    connectionLimit: 5,
    minimumIdle: 0,
    idleTimeout: 5,
    // Database mati harus cepat ketahuan, bukan membuat pengunjung menunggu.
    connectTimeout: 3_000,
    acquireTimeout: 4_000,
  };
}

/** Dipakai website dan skrip seed. Website memakainya lewat db() di db.ts. */
export function createPrisma(databaseUrl: string): PrismaClient {
  const config = connectionConfig(databaseUrl);
  return new PrismaClient({
    adapter: new PrismaMariaDb(config, { database: config.database }),
  });
}
