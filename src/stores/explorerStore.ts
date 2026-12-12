import { create } from "zustand";
import type { QualityLevel } from "@/config/experience";
import { ZONES, type ZoneId } from "@/content/zones";

export type QualityChoice = "auto" | QualityLevel;
const QUALITY_KEY = "bv-quality";

/** Pilihan kualitas yang tersimpan di browser (hanya dibaca di sisi klien). */
export function storedQualityChoice(): QualityChoice {
  try {
    const v = localStorage.getItem(QUALITY_KEY);
    return v === "high" || v === "medium" || v === "low" ? v : "auto";
  } catch {
    return "auto";
  }
}

type ExplorerState = {
  /** Zona tempat pemain berada sekarang (untuk HUD dan minimap). */
  currentZone: ZoneId;
  setCurrentZone: (zone: ZoneId) => void;
  /** Nama area di dalam zona (misalnya Atrium atau Taman), null bila tidak ada. */
  currentArea: string | null;
  setCurrentArea: (area: string | null) => void;
  /** Pilihan kualitas grafis; null = belum dipilih di sesi ini (pakai yang tersimpan). */
  qualityChoice: QualityChoice | null;
  setQualityChoice: (choice: QualityChoice) => void;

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
  currentArea: null,
  setCurrentArea: (area) => set({ currentArea: area }),
  qualityChoice: null,
  setQualityChoice: (choice) => {
    try {
      if (choice === "auto") localStorage.removeItem(QUALITY_KEY);
      else localStorage.setItem(QUALITY_KEY, choice);
    } catch {
      // Penyimpanan diblokir: pilihan tetap berlaku untuk sesi ini.
    }
    // Scene dibuat ulang dengan kualitas baru, jadi loading screen tampil lagi.
    set({ qualityChoice: choice, engineLoaded: false, assetProgress: 0, sceneReady: false });
  },

  engineLoaded: false,
  assetProgress: 0,
  sceneReady: false,
  setEngineLoaded: () => set({ engineLoaded: true }),
  setAssetProgress: (progress) => set({ assetProgress: progress }),
  setSceneReady: () => set({ sceneReady: true }),
  resetLoading: () => set({ engineLoaded: false, assetProgress: 0, sceneReady: false }),
}));
