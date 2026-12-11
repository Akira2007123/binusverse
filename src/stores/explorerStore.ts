import { create } from "zustand";
import { ZONES, type ZoneId } from "@/content/zones";

type ExplorerState = {
  /** Zona tempat pemain berada sekarang (untuk HUD dan minimap). */
  currentZone: ZoneId;
  setCurrentZone: (zone: ZoneId) => void;

  /** Kode mesin 3D (Three.js + scene) sudah terunduh dan kanvas terpasang. */
  engineLoaded: boolean;
  /** Progres unduhan aset 3D (model, tekstur), 0 sampai 1. */
  assetProgress: number;
  /** Semua aset termuat dan frame pertama sudah tergambar. */
  sceneReady: boolean;
  setEngineLoaded: () => void;
  setAssetProgress: (progress: number) => void;
  setSceneReady: () => void;
  /** Dipanggil saat keluar dari /explore supaya kunjungan berikutnya mulai dari 0. */
  resetLoading: () => void;
};

export const useExplorerStore = create<ExplorerState>()((set) => ({
  currentZone: ZONES[0].id,
  setCurrentZone: (zone) => set({ currentZone: zone }),

  engineLoaded: false,
  assetProgress: 0,
  sceneReady: false,
  setEngineLoaded: () => set({ engineLoaded: true }),
  setAssetProgress: (progress) => set({ assetProgress: progress }),
  setSceneReady: () => set({ sceneReady: true }),
  resetLoading: () => set({ engineLoaded: false, assetProgress: 0, sceneReady: false }),
}));
