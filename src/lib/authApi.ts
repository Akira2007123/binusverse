import { AUTH_UI } from "@/content/account";

/**
 * Permintaan ke layanan akun (auth_service/routes.py), dipakai halaman admin dan
 * halaman akun pengunjung.
 */

/**
 * NEXT_PUBLIC_ACCOUNTS. "1": pendaftaran dibuka. "tutup": tidak ada akun baru, tapi yang sudah
 * mendaftar tetap bisa masuk dan melihat datanya. Kosong: halaman akun tidak ada.
 */
const accounts = process.env.NEXT_PUBLIC_ACCOUNTS;
export const REGISTRATION_OPEN = accounts === "1";
/** Selama akun aktif, kampus 3D (/explore) hanya bisa dibuka setelah login. */
export const ACCOUNTS_ENABLED = REGISTRATION_OPEN || accounts === "tutup";

/**
 * Tujuan orang yang membuka /explore tanpa login. Penandanya satu kata tetap, bukan alamat,
 * jadi tautan ini tidak bisa dipakai mengalihkan orang ke situs lain.
 */
export const CAMPUS_QUERY = "?lanjut=explore";
export const SIGN_IN_FOR_CAMPUS = `/masuk${CAMPUS_QUERY}`;

/** `field`: nama isian yang perlu diperbaiki, bila masalahnya ada di satu isian. */
export type Problem = { message: string; code?: string; field?: string };
export type Result<T> = { data: T; problem?: undefined } | { data?: undefined; problem: Problem };

export async function callAuth<T = unknown>(
  path: AdminPath | AccountPath,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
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

export type AdminPath =
  | "admin/session"
  | "admin/visitors"
  | "admin/visitors?view=questions"
  | `admin/visitors?id=${number}`;
type AccountPath =
  "account" | "account?view=messages" | "account/session" | "account/register" | "account/password";
