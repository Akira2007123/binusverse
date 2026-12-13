import { create } from "zustand";

/**
 * Input pemain dari UI kontrol, dibaca controller pemain setiap frame.
 */
type InputState = {
  /** Arah joystick: x kanan positif, y maju positif, panjang 0 sampai 1. */
  move: { x: number; y: number };
  setMove: (x: number, y: number) => void;
  /** Geseran layar sentuh yang belum dipakai kamera, dalam piksel. */
  look: { x: number; y: number };
  addLook: (dx: number, dy: number) => void;
  /** Ambil geseran yang terkumpul lalu kosongkan. */
  takeLook: () => { x: number; y: number };
  /** Mode lari dari tombol Lari di layar sentuh (toggle). */
  run: boolean;
  toggleRun: () => void;
  /** Permintaan lompat dari tombol Lompat atau Spasi, dipakai sekali oleh controller. */
  jumpQueued: boolean;
  queueJump: () => void;
  /** Ambil permintaan lompat lalu kosongkan. */
  takeJump: () => boolean;
  /** Petunjuk kontrol desktop sedang tampil. */
  showDesktopHints: boolean;
  setShowDesktopHints: (show: boolean) => void;
};

export const useInputStore = create<InputState>()((set, get) => ({
  move: { x: 0, y: 0 },
  setMove: (x, y) => set({ move: { x, y } }),
  look: { x: 0, y: 0 },
  addLook: (dx, dy) => {
    const { look } = get();
    set({ look: { x: look.x + dx, y: look.y + dy } });
  },
  takeLook: () => {
    const { look } = get();
    if (look.x !== 0 || look.y !== 0) set({ look: { x: 0, y: 0 } });
    return look;
  },
  run: false,
  toggleRun: () => set({ run: !get().run }),
  jumpQueued: false,
  queueJump: () => set({ jumpQueued: true }),
  takeJump: () => {
    if (!get().jumpQueued) return false;
    set({ jumpQueued: false });
    return true;
  },
  showDesktopHints: true,
  setShowDesktopHints: (show) => set({ showDesktopHints: show }),
}));
