import { create } from "zustand";
import { callAuth, type Problem } from "@/lib/authApi";
import {
  giveBack,
  has,
  messageKey,
  sendOnce,
  settle,
  unchanged,
  type Failed,
  type Inbox,
} from "@/lib/chat";

/** Chat Support untuk admin. Izinnya diperiksa layanan Python di tiap permintaan. */
type InboxState = {
  inbox: Inbox | null;
  /** ID pengunjung yang percakapannya dibuka, dan pemilik `inbox.thread` yang sudah dimuat. */
  opened: number | null;
  loaded: number | null;
  problem: Problem | null;
  /** Per percakapan, supaya balasan yang belum terkirim tidak salah orang. */
  drafts: Record<number, string>;
  failed: Record<number, Failed | null>;
  pending: { id: number; text: string } | null;
  open: (id: number | null) => void;
  setDraft: (draft: string) => void;
  load: () => Promise<string | undefined>;
  send: () => Promise<void>;
  markRead: () => Promise<void>;
};

/** Naik di tiap permintaan, supaya jawaban lama yang datang terlambat tidak dipakai. */
let latest = 0;

const getInbox = (id: number | null) =>
  callAuth<Inbox>(id === null ? "admin/visitors" : `admin/visitors?id=${id}`, "GET");

export const useInboxStore = create<InboxState>()((set, get) => {
  /** `id`: pemilik `inbox.thread`. */
  const accept = (inbox: Inbox, id: number | null) => {
    set({ inbox, loaded: id, problem: null });
    if (id === null || !inbox.thread) return;
    const { failed, drafts } = get();
    const now = settle(failed[id], drafts[id] ?? "", inbox.thread);
    set({ failed: { ...failed, [id]: now.failed }, drafts: { ...drafts, [id]: now.draft } });
  };
  return {
    inbox: null,
    opened: null,
    loaded: null,
    problem: null,
    drafts: {},
    failed: {},
    pending: null,
    open: (opened) => set({ opened }),
    setDraft: (draft) => {
      const { opened: id, drafts, failed } = get();
      if (id === null) return;
      set({
        drafts: { ...drafts, [id]: draft },
        failed: { ...failed, [id]: unchanged(failed[id], draft) },
      });
    },
    load: async () => {
      const id = get().opened;
      if (get().pending === null) {
        const turn = ++latest;
        const { data, problem } = await getInbox(id);
        if (turn === latest) {
          if (data) accept(data, id);
          else set({ problem });
        }
      }
      const newest = get().inbox?.conversations[0];
      return newest && `${newest.id} ${newest.createdAt} ${newest.unread}`;
    },
    send: async () => {
      const { opened: id, drafts, failed, pending } = get();
      const text = id === null ? "" : (drafts[id] ?? "").trim();
      if (id === null || !text || pending !== null) return;
      const turn = ++latest;
      const key = messageKey(text, failed[id]);
      set({
        pending: { id, text },
        drafts: { ...drafts, [id]: "" },
        failed: { ...failed, [id]: null },
      });
      const { data, problem } = await sendOnce(
        () => callAuth<Inbox>("admin/visitors", "PUT", { id: String(id), key, text }),
        () => getInbox(id),
        ({ thread }) => has(thread, key),
      );
      if (turn !== latest) return;
      set({ pending: null });
      if (data) accept(data, id);
      else {
        set({
          drafts: { ...get().drafts, [id]: giveBack(text, get().drafts[id]) },
          failed: { ...get().failed, [id]: { key, text, problem } },
        });
      }
      // Percakapan lain sudah dibuka selagi balasannya dikirim, dan belum sempat dimuat.
      if (get().opened !== id) await get().load();
    },
    markRead: async () => {
      const { inbox, loaded: id, pending } = get();
      const last = inbox?.thread?.messages.at(-1)?.id;
      if (id === null || !last || pending !== null) return;
      const turn = ++latest;
      const { data } = await callAuth<Inbox>("admin/visitors", "PATCH", { id: String(id), last });
      if (data && turn === latest) accept(data, id);
    },
  };
});
