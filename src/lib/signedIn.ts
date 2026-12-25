import { useSyncExternalStore } from "react";
import { callAuth } from "@/lib/authApi";

/**
 * Catatan di browser bahwa pengunjung sudah login, supaya landing yang statis bisa menampilkan
 * "Akun saya", bukan "Daftar" dan "Login". Hanya untuk tampilan: izin membuka /explore selalu
 * diperiksa di server dari cookie sesi.
 */
const KEY = "bv-login";
/** Sama dengan VISITOR_SESSION_HOURS di auth_service/settings.py. */
const LIFETIME = 7 * 24 * 60 * 60 * 1000;

export function rememberSignedIn(signedIn: boolean) {
  try {
    if (!signedIn) localStorage.removeItem(KEY);
    // Sesi tidak diperpanjang saat dipakai, jadi catatannya juga tidak.
    else if (!signedInHere()) localStorage.setItem(KEY, String(Date.now() + LIFETIME));
  } catch {
    // Penyimpanan diblokir: landing tetap menampilkan Daftar dan Login.
  }
}

function signedInHere(): boolean {
  try {
    return Number(localStorage.getItem(KEY)) > Date.now();
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

export const useSignedIn = () => useSyncExternalStore(subscribe, signedInHere, () => false);

/** Berganti setiap kali ada yang login atau keluar di browser ini, juga dari tab lain. */
const mark = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
export const useAccountMark = () => useSyncExternalStore(subscribe, mark, () => null);

/** Datang dari /explore (SIGN_IN_FOR_CAMPUS)? Penandanya dibawa sampai login selesai. */
const wantsCampus = () => new URLSearchParams(window.location.search).get("lanjut") === "explore";

export const useWantsCampus = () => useSyncExternalStore(subscribe, wantsCampus, () => false);

/** Setelah login, mendaftar, atau mengganti kata sandi berhasil. */
export function enterAccount() {
  rememberSignedIn(false);
  rememberSignedIn(true);
  // Pindah halaman penuh, supaya tidak ada sisa tampilan sebelum masuk.
  window.location.replace(wantsCampus() ? "/explore" : "/akun");
}

/**
 * Dialihkan dari /explore, padahal browser ini mencatat sudah login. Tautan di situs lain,
 * misalnya WhatsApp Web, tidak membawa cookie sesi (SameSite=Strict), jadi sesinya ditanyakan
 * lagi dari halaman sendiri sebelum pengunjung diminta mengetik kata sandi.
 */
export async function resumeCampus() {
  if (!signedInHere()) return;
  const { problem } = await callAuth("account", "GET");
  if (problem?.code === "SIGNED_OUT") rememberSignedIn(false);
  else if (!problem && firstResume()) window.location.replace("/explore");
}

/** Sekali saja berturut-turut, supaya tidak bolak-balik kalau /explore tetap menolak. */
function firstResume(): boolean {
  try {
    const tried = sessionStorage.getItem(KEY) !== null;
    if (tried) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, "1");
    return !tried;
  } catch {
    return false;
  }
}
