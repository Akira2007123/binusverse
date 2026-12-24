import { AUTH_UI } from "@/content/account";

/**
 * Permintaan ke layanan akun (auth_service/routes.py), dipakai halaman admin dan
 * halaman akun pengunjung.
 */

/**
 * NEXT_PUBLIC_ACCOUNTS. "1": pendaftaran dibuka. "tutup": tidak ada akun baru, tapi yang sudah
 * mendaftar tetap bisa masuk, melihat, dan menghapus datanya. Kosong: halaman akun tidak ada.
 */
const accounts = process.env.NEXT_PUBLIC_ACCOUNTS;
export const REGISTRATION_OPEN = accounts === "1";
export const ACCOUNTS_ENABLED = REGISTRATION_OPEN || accounts === "tutup";

/** `field`: nama isian yang perlu diperbaiki, bila masalahnya ada di satu isian. */
export type Problem = { message: string; code?: string; field?: string };
type Result<T> = { data: T; problem?: undefined } | { data?: undefined; problem: Problem };

export async function callAuth<T = unknown>(
  path: "admin/session" | "admin/visitors" | `admin/visitors?page=${number}` | AccountPath,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: Record<string, string>,
): Promise<Result<T>> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    return { problem: { message: AUTH_UI.offline } };
  }
  const json = (await response.json().catch(() => null)) as Reply<T> | null;
  if (response.ok && json?.data) return { data: json.data };
  // Hanya jawaban layanan akun yang punya requestId; yang lain bisa berbahasa Inggris.
  if (json?.error?.requestId) return { problem: json.error };
  return { problem: { message: response.status === 429 ? AUTH_UI.crowded : AUTH_UI.unavailable } };
}

type Reply<T> = { data?: T; error?: Problem & { requestId?: string } };

type AccountPath = "account" | "account/session" | "account/register" | "account/password";
