import "server-only";
import type { z } from "zod";
import { MAX_BODY_BYTES } from "./config";
import { ApiError } from "./errors";

/**
 * Permintaan yang mengubah data hanya diterima dari halaman situs ini sendiri
 * (perlindungan CSRF, bersama cookie SameSite=Strict). Browser selalu mengirim
 * header Origin untuk POST.
 */
export function assertSameOrigin(headers: Headers) {
  const origin = headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== headers.get("host")) {
    throw new ApiError("FORBIDDEN_ORIGIN");
  }
}

export function readCookie(headers: Headers, name: string): string | undefined {
  const start = `${name}=`;
  const parts = (headers.get("cookie") ?? "").split(";").map((part) => part.trim());
  return parts.find((part) => part.startsWith(start))?.slice(start.length);
}

/** Membaca isi permintaan dan berhenti begitu melewati batas, berapa pun Content-Length-nya. */
async function readText(request: Request): Promise<string> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    throw new ApiError("PAYLOAD_TOO_LARGE");
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new ApiError("PAYLOAD_TOO_LARGE");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function check<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fields = result.error.issues.map((issue) => issue.path.join(".")).filter(Boolean);
  throw new ApiError("INVALID_INPUT", [...new Set(fields)]);
}

export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const type = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") throw new ApiError("UNSUPPORTED_MEDIA");
  const text = await readText(request);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ApiError("INVALID_INPUT");
  }
  return check(schema, value);
}

/** Parameter alamat. Yang tidak dikenal atau ditulis dua kali ditolak. */
export function parseQuery<T>(request: Request, schema: z.ZodType<T>): T {
  const params = new URL(request.url).searchParams;
  const keys = [...params.keys()];
  if (new Set(keys).size !== keys.length) throw new ApiError("INVALID_INPUT");
  return check(schema, Object.fromEntries(params));
}
