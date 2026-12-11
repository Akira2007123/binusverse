import { create } from "zustand";

/**
 * Input pemain dari UI kontrol. Nilai ini akan dipakai controller pemain
 * di Week 3 (WASD, joystick, geser layar). Sekarang baru diisi oleh UI.
 */
type InputState = {
  /** Arah joystick: x kanan positif, y maju positif, panjang 0 sampai 1. */
  move: { x: number; y: number };
  setMove: (x: number, y: number) => void;
  /** Petunjuk kontrol desktop sedang tampil. */
  showDesktopHints: boolean;
  setShowDesktopHints: (show: boolean) => void;
};

export const useInputStore = create<InputState>()((set) => ({
  move: { x: 0, y: 0 },
  setMove: (x, y) => set({ move: { x, y } }),
  showDesktopHints: true,
  setShowDesktopHints: (show) => set({ showDesktopHints: show }),
}));
