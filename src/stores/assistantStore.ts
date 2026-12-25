import { create } from "zustand";
import { askAriya, type Answer, type AskProblem } from "@/lib/assistant";
import type { Lang } from "@/lib/locale";
import { useSupportStore } from "@/stores/supportStore";

/**
 * Yang tampil di panel Ariya selain menunya. Percakapan dengan AI hanya di memori tab ini dan
 * hilang saat halamannya dimuat ulang; server hanya mencatat pertanyaannya, tanpa penanyanya.
 * Chat dengan pengelola ("agent") disimpan server, lihat supportStore.
 */
type AssistantState = {
  view: "menu" | "talk" | "agent";
  talk: readonly { question: string; answer: Answer }[];
  /** Pertanyaan yang sedang dijawab. */
  pending: string | null;
  problem: AskProblem | null;
  draft: string;
  show: (view: AssistantState["view"]) => void;
  setDraft: (draft: string) => void;
  ask: (lang: Lang) => Promise<void>;
  /** Pindah ke pengelola. Pertanyaannya disalin ke kotak pesan, dan baru terkirim kalau ditekan Kirim. */
  callAgent: (question?: string) => void;
  /** Yang login di browser ini berganti: percakapan sebelumnya bukan miliknya. */
  reset: () => void;
};

/** Naik saat percakapannya dibuang, supaya jawaban yang terlambat tidak masuk ke yang baru. */
let round = 0;
/** Yang terakhir disalin ke chat pengelola. Boleh diganti selama belum diubah pengunjung. */
let copied = "";

const EMPTY = { view: "menu", talk: [], pending: null, problem: null, draft: "" } as const;

export const useAssistantStore = create<AssistantState>()((set, get) => ({
  ...EMPTY,
  show: (view) => set({ view }),
  setDraft: (draft) => set({ draft, problem: null }),
  ask: async (lang) => {
    const { draft, pending, talk } = get();
    const question = draft.trim();
    if (!question || pending !== null) return;
    const started = round;
    set({ view: "talk", pending: question, draft: "", problem: null });
    const result = await askAriya(question, talk.at(-1)?.question, lang);
    if (started !== round) return;
    if ("data" in result)
      set((s) => ({ pending: null, talk: [...s.talk, { question, answer: result.data }] }));
    // Teksnya kembali ke kotaknya, kecuali pengunjung sudah mengetik yang baru.
    else set((s) => ({ pending: null, problem: result.problem, draft: s.draft || question }));
  },
  callAgent: (question = "") => {
    const support = useSupportStore.getState();
    if (question && (!support.draft || support.draft === copied)) {
      support.setDraft(question);
      copied = question;
    }
    set({ view: "agent" });
  },
  reset: () => {
    round += 1;
    copied = "";
    set(EMPTY);
  },
}));

/** Tanda login terakhir yang terlihat di tab ini (useAccountMark). */
let owner: string | null = null;

/**
 * Yang login berganti, misalnya dari tab lain di komputer sekolah: percakapan sebelumnya dibuang.
 * Di luar komponen, supaya tetap ketahuan kalau bergantinya saat panelnya tidak ada di halaman.
 */
export function ownedBy(account: string | null) {
  const before = owner;
  owner = account;
  if (before === null || before === account) return;
  useAssistantStore.getState().reset();
  useSupportStore.getState().reset();
}
