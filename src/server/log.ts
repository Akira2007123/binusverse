import "server-only";
import { errorCodes, toApiError } from "./errors";

/**
 * Satu baris JSON per galat server. Pesan galat asli sengaja tidak ditulis,
 * sebab bisa memuat nama host, nama akun, atau isi query; kodenya cukup untuk
 * mencari sebabnya. Galat lengkap hanya tampil di `npm run dev`.
 */
export function logError(route: string, caught: unknown, requestId?: string) {
  console.error(
    JSON.stringify({
      level: "error",
      route,
      requestId,
      code: toApiError(caught).code,
      type: caught instanceof Error ? caught.name : typeof caught,
      causes: errorCodes(caught),
    }),
  );
  if (process.env.NODE_ENV === "development") console.error(caught);
}
