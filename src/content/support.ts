/** Teks chat menu Support di HP dalam game. Halaman admin memakai ADMIN.messages. */

import type { Problem } from "@/lib/authApi";
import type { Translated } from "@/lib/locale";
import { AUTH_UI } from "./account";

/** Sama dengan MESSAGE_LENGTH di auth_service/settings.py. */
export const MESSAGE_LENGTH = 1000;

export const SUPPORT = {
  title: "Support",
  subtitle: "Chat dengan pengelola BINUSVERSE",
  other: "Pengelola",
  back: "Kembali",
  notice:
    "Bagian ini sungguhan, bukan simulasi. Pesanmu dibaca pengelola BINUSVERSE, seorang mahasiswa, bukan layanan resmi BINUS. Balasannya muncul di sini dan bisa butuh waktu. Jangan kirim kata sandi atau kode.",
  privacy: "Pemberitahuan privasi",
  loading: "Memuat pesan…",
  empty: "Belum ada pesan. Tulis pertanyaan atau masalahmu di bawah.",
  signIn: "Login lagi di tab baru",
  off: "Chat ini perlu akun, dan akun sedang dimatikan di situs ini.",
  unread: (n: number) => `${n} balasan baru`,
  /** Tombol P tidak menutup HP selama chatnya terbuka. */
  closeHint: "Tekan Esc untuk menutup",
} as const;

/** Dipakai di HP dan di halaman admin. */
export const CHAT = {
  label: "Isi percakapan",
  you: "Kamu",
  older: "Pesan yang lebih lama tidak ditampilkan.",
  input: "Tulis pesan",
  send: "Kirim",
  sending: "Mengirim…",
  length: (n: number, max: number) => `${n}/${max}`,
} as const;

/** Yang dipakai Live Agent di landing berbahasa Inggris (/en). */
export const SUPPORT_EN: Translated<
  Pick<typeof SUPPORT, "other" | "privacy" | "loading" | "signIn" | "unread">
> = {
  other: "Site manager",
  privacy: "Privacy notice (in Indonesian)",
  loading: "Loading messages…",
  signIn: "Log in again in a new tab",
  unread: (n) => `${n} new ${n === 1 ? "reply" : "replies"}`,
};

export const CHAT_EN: Translated<typeof CHAT> = {
  label: "Conversation",
  you: "You",
  older: "Older messages are not shown.",
  input: "Write a message",
  send: "Send",
  sending: "Sending…",
  length: (n, max) => `${n}/${max}`,
};

/** Layanan akun menjelaskan galatnya dalam bahasa Indonesia, jadi di /en teksnya dari sini. */
export function chatProblemInEnglish({ code, message }: Problem): string {
  if (code === "SIGNED_OUT") return "Your login has expired. Please log in again.";
  if (code === "MESSAGE_LIMIT") return "You have sent a lot of messages. Try again later.";
  if (code === "INVALID_INPUT")
    return "This message could not be sent. Check the text, then retry.";
  if (code === "RATE_LIMITED" || message === AUTH_UI.crowded)
    return "Too many requests. Wait a minute, then try again.";
  if (message === AUTH_UI.offline)
    return "The server cannot be reached. Check your connection, then try again.";
  return "The chat is not available right now. Try again later.";
}
