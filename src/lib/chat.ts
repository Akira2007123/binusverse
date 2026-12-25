import type { Problem, Result } from "./authApi";

/** Bentuk jawaban chat Support dari auth_service/messages.py. */

export type Message = { id: string; fromAdmin: boolean; text: string; createdAt: string };

/** `older`: ada pesan lebih lama yang tidak ikut dikirim. */
export type Thread = { messages: Message[]; older: boolean };

/** Percakapan pengunjung sendiri. `unread`: balasan yang belum dibuka. */
export type MyChat = Thread & { unread: number };

export type Conversation = {
  id: number;
  name: string;
  school: string;
  /** Awal pesan terakhir. */
  text: string;
  fromAdmin: boolean;
  createdAt: string;
  unread: number;
};

/** Untuk admin. `thread`: percakapan yang sedang dibuka, bila ada. */
export type Inbox = { conversations: Conversation[]; older: boolean; thread: Thread | null };

/** Pesan yang gagal terkirim, atau yang jawabannya hilang di jalan. */
export type Failed = { key: string; text: string; problem: Problem };

/**
 * Calon ID pesan. Teks yang dikirim ulang memakai kunci lamanya, jadi tidak tersimpan dua kali.
 * Bukan crypto.randomUUID(), yang tidak ada kalau situsnya dibuka lewat http di jaringan lokal.
 */
export function messageKey(text: string, failed: Failed | null | undefined): string {
  if (failed?.text === text) return failed.key;
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Jawaban server bisa hilang setelah pesannya tersimpan. Penolakan selalu punya `code`; tanpa itu
 * percakapannya dilihat dulu sebelum dianggap gagal.
 */
export async function sendOnce<T>(
  send: () => Promise<Result<T>>,
  look: () => Promise<Result<T>>,
  saved: (data: T) => boolean,
): Promise<Result<T>> {
  const sent = await send();
  if (!sent.problem || sent.problem.code) return sent;
  const seen = await look();
  return seen.data && saved(seen.data) ? seen : sent;
}

export const has = (thread: Thread | null, key?: string) =>
  !!thread?.messages.some(({ id }) => id === key);

/** Kegagalannya tetap diingat selama teksnya belum diubah. */
export const unchanged = (failed: Failed | null | undefined, draft: string) =>
  failed?.text === draft.trim() ? failed : null;

/** Server sudah menjawab lagi: yang dikira gagal ternyata sudah tersimpan, atau sudah login lagi. */
export function settle(failed: Failed | null | undefined, draft: string, thread: Thread) {
  const saved = has(thread, failed?.key);
  return {
    failed: failed && !saved && failed.problem.code !== "SIGNED_OUT" ? failed : null,
    draft: saved && unchanged(failed, draft) ? "" : draft,
  };
}

/** Teks yang gagal terkirim kembali ke kotaknya, di depan yang sempat diketik sesudahnya. */
export const giveBack = (text: string, draft = "") => (draft ? `${text}\n${draft}` : text);
