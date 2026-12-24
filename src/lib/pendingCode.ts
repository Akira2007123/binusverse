import { useSyncExternalStore } from "react";

/**
 * Langkah "masukkan kode" yang sedang ditunggu di tab ini. Di HP, membuka aplikasi Gmail sering
 * membuat tab dimuat ulang; tanpa ini kode yang baru diterima tidak bisa dimasukkan di mana pun.
 * Yang diingat hanya alamat email dan batas waktunya, tidak pernah kata sandi.
 */
type Purpose = "daftar" | "sandi";

/** Sama dengan CODE_MINUTES di auth_service/settings.py. */
const LIFETIME = 15 * 60 * 1000;

const key = (purpose: Purpose) => `bv-kode-${purpose}`;
const emails = new Map<Purpose, string | null>();
const listeners = new Set<() => void>();

function stored(purpose: Purpose): string | null {
  try {
    const { email, until } = JSON.parse(sessionStorage.getItem(key(purpose)) ?? "{}") as {
      email?: unknown;
      until?: unknown;
    };
    return typeof email === "string" && Number(until) > Date.now() ? email : null;
  } catch {
    return null; // penyimpanan diblokir atau isinya rusak
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Alamat email yang ditunggu kodenya, atau null bila belum meminta. */
export function usePendingCode(purpose: Purpose): string | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (!emails.has(purpose)) emails.set(purpose, stored(purpose));
      return emails.get(purpose) ?? null;
    },
    () => null,
  );
}

function store(purpose: Purpose, email: string | null) {
  try {
    if (email) {
      const until = Date.now() + LIFETIME;
      sessionStorage.setItem(key(purpose), JSON.stringify({ email, until }));
    } else sessionStorage.removeItem(key(purpose));
  } catch {
    // Tanpa penyimpanan, langkahnya tetap jalan selama tab tidak dimuat ulang.
  }
}

/** null: kembali ke formulir. */
export function setPendingCode(purpose: Purpose, email: string | null) {
  store(purpose, email);
  emails.set(purpose, email);
  listeners.forEach((listener) => listener());
}

let typedEmail = "";

/** Tautan Lupa kata sandi: selalu mulai dari awal, dengan email yang sudah ditulis saat login. */
export function startReset(email: string) {
  typedEmail = email;
  setPendingCode("sandi", null);
}
export const useResetEmail = () =>
  useSyncExternalStore(
    subscribe,
    () => typedEmail,
    () => "",
  );

/** Setelah kodenya diterima. Tampilannya dibiarkan, karena halamannya sedang berpindah. */
export const forgetPendingCode = (purpose: Purpose) => store(purpose, null);
