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
 * P1xxx, P2024, P2037 dari Prisma; 45xxx dari driver mariadb (koneksi ditutup, habis
 * waktu, TLS); 10xx dan 12xx dari server MySQL (akun ditolak, koneksi penuh,
 * database tidak ada, jatah habis); E... dari jaringan; ERR_INVALID_URL bila
 * alamatnya salah tulis.
 */
const UNAVAILABLE = new RegExp(
  "^(" +
    [
      "P1\\d{3}|P2024|P2037",
      "450(01|04|08|09|12|13|19|23|24|25|26|27|28|35|37|39|42|44|47|56|57|59|60|61|62|63|64)",
      "1040|1044|1045|1049|1053|1129|1130|1142|1203|1226",
      "ECONN\\w+|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EPIPE|EHOSTUNREACH|ENETUNREACH",
      "ERR_INVALID_URL",
    ].join("|") +
    ")$",
);

/**
 * Kode galat di seluruh rantai penyebab. Pesannya sendiri tidak dikembalikan
 * karena bisa memuat nama host dan akun; hanya nomornya yang diambil.
 */
export function errorCodes(error: unknown): string[] {
  const codes = new Set<string>();
  let current: unknown = error;
  for (let depth = 0; current && depth < 6; depth += 1) {
    if (typeof current === "string") {
      // Driver mariadb menyimpan sebab terakhir sebagai teks, misalnya
      // "(conn:57, no: 1045, ...) Access denied ..." atau "connect ECONNREFUSED ...".
      const code = /\bno: (\d{4,5})\b/.exec(current)?.[1] ?? /\bE[A-Z_]{4,}\b/.exec(current)?.[0];
      if (code) codes.add(code);
      break;
    }
    if (typeof current !== "object") break;
    const { code, originalCode, cause, meta } = current as {
      code?: unknown;
      originalCode?: unknown;
      cause?: unknown;
      meta?: { driverAdapterError?: unknown };
    };
    for (const value of [code, originalCode]) {
      if (typeof value === "string" || typeof value === "number") codes.add(String(value));
    }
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
