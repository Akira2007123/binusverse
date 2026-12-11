import { create } from "zustand";
import { ZONES, type ZoneId } from "@/content/zones";

type ExplorerState = {
  /** Zona tempat pemain berada sekarang (untuk HUD dan minimap). */
  currentZone: ZoneId;
  setCurrentZone: (zone: ZoneId) => void;
};

export const useExplorerStore = create<ExplorerState>()((set) => ({
  currentZone: ZONES[0].id,
  setCurrentZone: (zone) => set({ currentZone: zone }),
}));
