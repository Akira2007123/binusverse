import { create } from "zustand";

/**
 * Karakter 3D Ariya di /explore. `near` = pengunjung berada di titik Ariya
 * sekarang (ditulis TourTracker), jadi HUD menampilkan sapaan atau narasi.
 */
type AriyaState = {
  near: boolean;
  /** Sapaan ditutup pengunjung; muncul lagi setelah pergi lalu mendekat lagi. */
  quiet: boolean;
  setNear: (near: boolean) => void;
  hush: () => void;
};

export const useAriyaStore = create<AriyaState>()((set, get) => ({
  near: false,
  quiet: false,
  setNear: (near) => set(near ? { near } : { near, quiet: false }),
  hush: () => set({ quiet: get().near }),
}));
