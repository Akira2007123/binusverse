import "server-only";
import { LIMITS } from "./config";
import { errorCodes, toApiError } from "./errors";
import { limitByIp } from "./rateLimit";
import { assertSameOrigin } from "./request";

type Result = {
  data: unknown;
  status?: number;
  /** Isi kampus boleh disimpan sebentar di CDN. Semua jawaban lain tidak pernah disimpan. */
  cache?: boolean;
  headers?: Record<string, string>;
};

const CACHED = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";

/**
 * Pembungkus semua endpoint /api/v1: batas permintaan, asal permintaan, format
 * jawaban, galat, dan log. Jawaban sukses selalu `{ data }`, galat selalu
 * `{ error: { code, message, requestId, fields? } }`.
 */
export function apiRoute(
  name: string,
  kind: keyof typeof LIMITS.perIp,
  run: (request: Request) => Promise<Result>,
) {
  return async (request: Request): Promise<Response> => {
    const { headers } = request;
    const requestId = crypto.randomUUID();
    const base = { "X-Request-Id": requestId };
    try {
      limitByIp(headers, kind);
      if (request.method !== "GET") assertSameOrigin(headers);
      const { data, status = 200, cache = false, headers: extra } = await run(request);
      return Response.json(
        { data },
        { status, headers: { ...base, ...extra, "Cache-Control": cache ? CACHED : "no-store" } },
      );
    } catch (caught) {
      const error = toApiError(caught);
      if (error.status >= 500) logError(name, requestId, error.code, caught);
      return Response.json(
        {
          error: {
            code: error.code,
            message: error.message,
            requestId,
            ...(error.fields?.length && { fields: error.fields }),
          },
        },
        {
          status: error.status,
          headers: {
            ...base,
            "Cache-Control": "no-store",
            ...(error.code === "RATE_LIMITED" && {
              "Retry-After": String(LIMITS.windowMs / 1000),
            }),
          },
        },
      );
    }
  };
}

/**
 * Satu baris JSON per galat server. Pesan galat asli sengaja tidak ditulis,
 * sebab bisa memuat nama host, nama akun, atau isi query; kodenya cukup untuk
 * mencari sebabnya. Galat lengkap hanya tampil di `npm run dev`.
 */
function logError(route: string, requestId: string, code: string, caught: unknown) {
  console.error(
    JSON.stringify({
      level: "error",
      route,
      requestId,
      code,
      type: caught instanceof Error ? caught.name : typeof caught,
      causes: errorCodes(caught),
    }),
  );
  if (process.env.NODE_ENV === "development") console.error(caught);
}
