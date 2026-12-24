import { create } from "zustand";

/**
 * Panduan Ariya (F-18), dipakai di landing dan /explore. Posisi di menu
 * (kategori, pertanyaan) disimpan di sini supaya saat panel dibuka lagi
 * pengguna kembali ke jawaban terakhir. Store ini tidak mengirim apa pun; pilihan
 * dicatat anonim oleh GuidePanel lewat src/lib/visitorApi.ts.
 */
type GuideState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Kategori yang sedang dibuka, null = menu utama. */
  category: string | null;
  /** Pertanyaan yang jawabannya sedang tampil, null = daftar pertanyaan. */
  option: string | null;
  openCategory: (id: string) => void;
  openOption: (id: string) => void;
  /** Naik satu tingkat: jawaban -> daftar pertanyaan -> menu utama. */
  back: () => void;
  home: () => void;
};

export const useGuideStore = create<GuideState>()((set, get) => ({
  open: false,
  setOpen: (open) => set({ open }),
  category: null,
  option: null,
  openCategory: (id) => set({ category: id, option: null }),
  openOption: (id) => set({ option: id }),
  back: () => {
    const { option } = get();
    if (option) set({ option: null });
    else set({ category: null });
  },
  home: () => set({ category: null, option: null }),
}));
