import { create } from "zustand";
import { ACCOUNTS_ENABLED, callAuth, type Problem } from "@/lib/authApi";
import {
  giveBack,
  has,
  messageKey,
  sendOnce,
  settle,
  unchanged,
  type Failed,
  type MyChat,
} from "@/lib/chat";

/** Chat menu Support di HP dalam game. Pengunjung lain tidak pernah ikut terbaca. */
type SupportState = {
  chat: MyChat | null;
  /** Permintaan terakhir ditolak atau tidak sampai. */
  problem: Problem | null;
  /** Pesan yang belum terkirim. Teksnya sudah kembali ke `draft`, dan dilupakan kalau diubah. */
  failed: Failed | null;
  draft: string;
  /** Pesan yang sedang dikirim. */
  pending: string | null;
  setDraft: (draft: string) => void;
  load: () => Promise<string | undefined>;
  send: () => Promise<void>;
  markRead: () => Promise<void>;
  /** Saat keluar dari kampus: yang login berikutnya di tab ini bisa orang lain. */
  reset: () => void;
};

/** Naik di tiap permintaan, supaya jawaban lama yang datang terlambat tidak dipakai. */
let latest = 0;

const getChat = () => callAuth<MyChat>("account?view=messages", "GET");

const EMPTY = { chat: null, problem: null, failed: null, draft: "", pending: null };

export const useSupportStore = create<SupportState>()((set, get) => {
  const accept = (chat: MyChat) =>
    set(({ failed, draft }) => ({ chat, problem: null, ...settle(failed, draft, chat) }));
  return {
    ...EMPTY,
    setDraft: (draft) => set({ draft, failed: unchanged(get().failed, draft) }),
    load: async () => {
      if (ACCOUNTS_ENABLED && get().pending === null) {
        const turn = ++latest;
        const { data, problem } = await getChat();
        if (turn === latest) {
          if (data) accept(data);
          else set({ problem });
        }
      }
      return get().chat?.messages.at(-1)?.id;
    },
    send: async () => {
      const text = get().draft.trim();
      if (!text || get().pending !== null) return;
      const turn = ++latest;
      const key = messageKey(text, get().failed);
      set({ pending: text, draft: "", failed: null });
      const { data, problem } = await sendOnce(
        () => callAuth<MyChat>("account", "POST", { key, text }),
        getChat,
        (chat) => has(chat, key),
      );
      if (turn !== latest) return;
      set({ pending: null });
      if (data) accept(data);
      else set({ failed: { key, text, problem }, draft: giveBack(text, get().draft) });
    },
    markRead: async () => {
      const last = get().chat?.messages.at(-1)?.id;
      if (!last || get().pending !== null) return;
      const turn = ++latest;
      const { data } = await callAuth<MyChat>("account", "PUT", { last });
      if (data && turn === latest) accept(data);
    },
    reset: () => {
      latest += 1;
      set(EMPTY);
    },
  };
});
