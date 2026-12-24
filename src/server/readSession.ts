import "server-only";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { ApiError, toApiError } from "./errors";
import { logError } from "./log";
import { limitByIp } from "./rateLimit";

/** Memeriksa cookie sesi di setiap permintaan, tidak pernah saat build atau prefetch. */
export async function readSession<T>(
  scope: string,
  cookieName: string,
  find: (token: string | undefined) => Promise<T>,
): Promise<T> {
  await connection();
  const token = (await cookies()).get(cookieName)?.value;
  const requestHeaders = await headers();
  try {
    if (token) limitByIp(requestHeaders, "read");
    return await find(token);
  } catch (caught) {
    logError(scope, caught);
    // Pesan galat asli bisa memuat nama host dan akun database.
    throw new ApiError(toApiError(caught).code);
  }
}
