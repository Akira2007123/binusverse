import { create } from "zustand";
import { TOUR_STOPS } from "@/content/tour";
import { useAriyaStore } from "./ariyaStore";

/**
 * Tur 5 titik bersama Ariya (F-06).
 * idle = tidak ikut tur, walk = menuju titik `index`, stop = sudah sampai di
 * titik `index`, done = ringkasan setelah titik terakhir.
 *
 * Progres hanya diingat selama halaman terbuka (tidak ada yang disimpan ke
 * browser atau server), jadi keluar dari tur lalu melanjutkan mulai dari titik
 * terakhir.
 */
type TourPhase = "idle" | "walk" | "stop" | "done";

type TourState = {
  phase: TourPhase;
  /** Titik tujuan atau titik tempat pengunjung berada, mulai dari 0. Ariya berdiri di sini. */
  index: number;
  /** Tur pernah dimulai dan belum selesai: tombolnya menjadi "Lanjutkan". */
  started: boolean;
  /** Mulai, lanjutkan, atau ulangi (bila sudah selesai). */
  start: () => void;
  arrive: () => void;
  next: () => void;
  exit: () => void;
};

export const useTourStore = create<TourState>()((set, get) => ({
  phase: "idle",
  index: 0,
  started: false,
  start: () => set({ phase: "walk", index: get().started ? get().index : 0, started: true }),
  arrive: () => {
    if (get().phase === "walk") set({ phase: "stop" });
  },
  next: () => {
    const { phase, index } = get();
    if (phase !== "stop") return;
    if (index < TOUR_STOPS.length - 1) set({ phase: "walk", index: index + 1 });
    else set({ phase: "done", started: false });
  },
  exit: () => {
    useAriyaStore.getState().hush();
    set({ phase: "idle" });
  },
}));
