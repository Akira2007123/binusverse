import { create } from "zustand";

/**
 * Karakter 3D Ariya di /explore. `near` = pengunjung cukup dekat untuk
 * mengobrol, jadi HUD menawarkan panduan Ariya (tombol E atau ketuk).
 */
type AriyaState = {
  near: boolean;
  setNear: (near: boolean) => void;
};

export const useAriyaStore = create<AriyaState>()((set) => ({
  near: false,
  setNear: (near) => set({ near }),
}));
