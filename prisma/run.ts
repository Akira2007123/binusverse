import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "@/server/createPrisma";
import { errorCodes } from "@/server/errors";

/** Yang sama di semua perintah database: membuka koneksi, dan menjelaskan galatnya. */

/** Penolakan masuk: dari PostgreSQL, atau dari pooler yang belum mengenal akunnya. */
export const DENIED = ["28P01", "28000", "08P01", "XX000"];

export async function using<T>(
  url: string,
  work: (prisma: PrismaClient) => Promise<T>,
  options?: Parameters<typeof createPrisma>[1],
): Promise<T> {
  const prisma = createPrisma(url, options);
  try {
    return await work(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

/** Pesan untuk galat yang umum. Pesan aslinya bisa memuat nama akun, jadi hanya kodenya. */
function explain(error: unknown): string {
  const codes = errorCodes(error);
  const has = (pattern: RegExp) => codes.some((code) => pattern.test(code));
  if (codes.length === 0 && error instanceof Error) return error.message;
  if (has(/^TlsConnectionError$/)) {
    return `Sertifikatnya bukan milik Supabase (${codes.join(", ")}). Coba jaringan lain, atau matikan pemeriksaan HTTPS di antivirus.`;
  }
  if (has(/^(DatabaseNotReachable|ConnectionClosed|SocketTimeout|CONNECTION_LOST)$/)) {
    return `Supabase tidak bisa dihubungi (${codes.join(", ")}). Periksa internet. Kalau memakai WiFi kampus atau kantor, coba hotspot HP.`;
  }
  if (codes.some((code) => DENIED.includes(code))) {
    return `Alamat atau kata sandi database di .env.local ditolak (${codes.join(", ")}). Jalankan npm run db:setup.`;
  }
  if (has(/^(P2021|P2022|42P01|42703)$/)) {
    return "Tabel di database ini lebih lama dari kodenya. Jalankan npm run db:setup dulu.";
  }
  return `Gagal dengan kode ${codes.join(", ")}. ${error instanceof Error ? error.name : ""}`;
}

export const run = (main: () => Promise<void>) =>
  main().catch((error: unknown) => {
    console.error(`\nBERHENTI: ${explain(error)}`);
    process.exitCode = 1;
  });
