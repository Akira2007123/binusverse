import { create } from "zustand";
import type { TeleportSpotId } from "@/scene/campus/layout";

/**
 * Menu Teleport (tombol Teleport di HUD atau tombol T). Selama menu terbuka
 * pemain diam. Memilih ruangan membuat permintaan pindah baru (seq naik),
 * lalu PlayerController memindahkan kamera ke titik itu.
 */
type TeleportState = {
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  toggleMenu: () => void;
  request: { id: TeleportSpotId; seq: number } | null;
  teleport: (id: TeleportSpotId) => void;
};

export const useTeleportStore = create<TeleportState>()((set, get) => ({
  menuOpen: false,
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  toggleMenu: () => set({ menuOpen: !get().menuOpen }),
  request: null,
  teleport: (id) => set({ request: { id, seq: (get().request?.seq ?? 0) + 1 }, menuOpen: false }),
}));
