import { Prisma } from "@/generated/prisma/client";

/** Kode galat API. Kodenya tetap; pesannya umum dan aman ditampilkan. */
const ERRORS = {
  INVALID_INPUT: [400, "Isi permintaan tidak sesuai."],
  SESSION_REQUIRED: [401, "Sesi belum ada atau sudah berakhir."],
  FORBIDDEN_ORIGIN: [403, "Permintaan harus berasal dari situs BINUSVERSE."],
  NOT_FOUND: [404, "Data tidak ditemukan atau belum terbit."],
  PAYLOAD_TOO_LARGE: [413, "Isi permintaan terlalu besar."],
  UNSUPPORTED_MEDIA: [415, "Isi permintaan harus berformat JSON."],
  RATE_LIMITED: [429, "Terlalu banyak permintaan. Coba lagi sebentar lagi."],
  INTERNAL: [500, "Terjadi kesalahan di server."],
  DATABASE_UNAVAILABLE: [503, "Layanan data sedang tidak tersedia."],
} as const satisfies Record<string, readonly [number, string]>;

export type ErrorCode = keyof typeof ERRORS;

export class ApiError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    /** Nama field yang salah. Isinya tidak pernah dikembalikan. */
    readonly fields?: readonly string[],
  ) {
    super(ERRORS[code][1]);
    this.name = "ApiError";
    this.status = ERRORS[code][0];
  }
}

/**
 * Kode yang berarti database tidak bisa dihubungi atau menolak koneksi:
 * P1xxx, P2024, P2037 dari Prisma; lima karakter dari PostgreSQL (koneksi putus,
 * akun ditolak, database tidak ada, penuh, sedang dimatikan, hanya bisa dibaca karena
 * jatahnya habis); XX000 dari pooler Supabase, misalnya proyek yang tidak dikenal atau
 * sedang dijeda; E... dari jaringan, atau namanya di Prisma untuk $queryRaw; ERR_INVALID_URL
 * bila alamatnya salah tulis.
 */
const UNAVAILABLE = new RegExp(
  "^(" +
    [
      "P1\\d{3}|P2024|P2037",
      "(08|28|53|57|58)\\w{3}|25006|3D000|42501|XX000",
      "ECONN\\w+|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EPIPE|EHOSTUNREACH|ENETUNREACH",
      "DatabaseNotReachable|ConnectionClosed|SocketTimeout|TlsConnectionError",
      "ERR_INVALID_URL|CONNECTION_LOST",
    ].join("|") +
    ")$",
);

/** Driver pg tidak memberi kode untuk koneksi yang putus atau terlalu lama. */
const LOST = /^(Connection terminated|timeout exceeded when trying to connect|Query read timeout)/;

/**
 * Kode galat di seluruh rantai penyebab. Pesannya sendiri tidak dikembalikan
 * karena bisa memuat nama host dan akun.
 */
export function errorCodes(error: unknown): string[] {
  const codes = new Set<string>();
  let current: unknown = error;
  for (let depth = 0; current && typeof current === "object" && depth < 6; depth += 1) {
    const { code, originalCode, kind, message, cause, meta } = current as {
      code?: unknown;
      originalCode?: unknown;
      kind?: unknown;
      message?: unknown;
      cause?: unknown;
      meta?: { driverAdapterError?: unknown };
    };
    for (const value of [code, originalCode]) {
      if (typeof value === "string") codes.add(value);
    }
    // Jenis galat Prisma. Hanya yang tidak punya kode sendiri.
    if (typeof kind === "string" && !originalCode) codes.add(kind);
    if (typeof message === "string" && LOST.test(message)) codes.add("CONNECTION_LOST");
    current = cause ?? meta?.driverAdapterError;
  }
  return [...codes];
}

/** Semua galat menjadi ApiError. Rincian yang tidak dikenal tidak pernah keluar ke pengunjung. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return new ApiError("DATABASE_UNAVAILABLE");
  }
  const unavailable = errorCodes(error).some((code) => UNAVAILABLE.test(code));
  return new ApiError(unavailable ? "DATABASE_UNAVAILABLE" : "INTERNAL");
}
