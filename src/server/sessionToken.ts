import "server-only";
import { createHash } from "node:crypto";

/** Kunci sesi di database: SHA-256 dari token acak di cookie, sama dengan yang ditulis auth_service. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Kunci sesi dari isi cookie. null bila bentuknya tidak sah, jadi database tidak perlu ditanya. */
export function sessionKey(token: string | undefined): string | null {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return hashToken(token);
}
