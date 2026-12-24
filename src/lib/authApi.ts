import { AUTH_UI } from "@/content/account";

/**
 * Permintaan ke layanan akun (auth_service/routes.py), dipakai halaman admin dan
 * halaman akun pengunjung.
 */

/** Pendaftaran pengunjung. Tanpa ini halamannya tidak ada dan tidak ditautkan. */
export const ACCOUNTS_ENABLED = process.env.NEXT_PUBLIC_ACCOUNTS === "1";

/** `field`: nama isian yang perlu diperbaiki, bila masalahnya ada di satu isian. */
export type Problem = { message: string; code?: string; field?: string };
type Result<T> = { data: T; problem?: undefined } | { data?: undefined; problem: Problem };

export async function callAuth<T = unknown>(
  path: "admin/session" | "admin/visitors" | `admin/visitors?page=${number}` | AccountPath,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: Record<string, string>,
): Promise<Result<T>> {
  const offline = { problem: { message: AUTH_UI.offline } };
  try {
    const response = await fetch(`/api/${path}`, {
      method,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    const json = (await response.json()) as { data: T; error?: Problem };
    return response.ok ? { data: json.data } : { problem: json.error ?? offline.problem };
  } catch {
    return offline;
  }
}

type AccountPath = "account" | "account/session" | "account/register" | "account/password";
