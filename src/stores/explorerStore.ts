import { create } from "zustand";
import { PERFORMANCE, type QualityLevel } from "@/config/experience";
import type { ZoneId } from "@/content/zones";
import { parseRecord } from "@/lib/validate";

export type QualityChoice = "auto" | QualityLevel;
const QUALITY_KEY = "bv-quality";
const PERF_KEY = "bv-perf";

/** Pilihan kualitas yang tersimpan di browser (hanya dibaca di sisi klien). */
export function storedQualityChoice(): QualityChoice {
  try {
    const v = localStorage.getItem(QUALITY_KEY);
    return v === "high" || v === "medium" || v === "low" ? v : "auto";
  } catch {
    return "auto";
  }
}

/**
 * Langkah penurunan kualitas terakhir dari pengatur FPS di mode Otomatis
 * (PERFORMANCE di config/experience), per tingkat kualitas. Kunjungan
 * berikutnya langsung mulai dari langkah ini, jadi tidak patah-patah lagi.
 */
export function storedPerfStep(quality: QualityLevel): number {
  try {
    const v = parseRecord(localStorage.getItem(PERF_KEY))[quality];
    return Number.isInteger(v) ? Math.min(Math.max(v as number, 0), PERFORMANCE.steps.length) : 0;
  } catch {
    return 0;
  }
}

export function storePerfStep(quality: QualityLevel, step: number) {
  try {
    const all = parseRecord(localStorage.getItem(PERF_KEY));
    localStorage.setItem(PERF_KEY, JSON.stringify({ ...all, [quality]: step }));
  } catch {
    // Penyimpanan diblokir: diukur ulang di kunjungan berikutnya.
  }
}

type ExplorerState = {
  /** Zona tempat pemain berada sekarang (untuk nama zona di HUD). */
  currentZone: ZoneId;
  setCurrentZone: (zone: ZoneId) => void;
  /** Nama area di dalam zona (misalnya Taman BINUS), null bila tidak ada. */
  currentArea: string | null;
  setCurrentArea: (area: string | null) => void;
  /** Pilihan kualitas grafis; null = belum dipilih di sesi ini (pakai yang tersimpan). */
  qualityChoice: QualityChoice | null;
  setQualityChoice: (choice: QualityChoice) => void;

  /** Kode mesin 3D (Three.js + scene) sudah terunduh dan kanvas terpasang. */
  engineLoaded: boolean;
  /** Progres unduhan aset 3D (model, tekstur), 0 sampai 1. */
  assetProgress: number;
  /** Bagian campus.glb yang sudah terunduh (per byte), 0 sampai 1. */
  glbProgress: number;
  setGlbProgress: (progress: number) => void;
  /** Semua aset termuat dan frame pertama sudah tergambar. */
  sceneReady: boolean;
  setEngineLoaded: () => void;
  setAssetProgress: (progress: number) => void;
  setSceneReady: () => void;
  /** Dipanggil saat keluar dari /explore supaya kunjungan berikutnya mulai dari 0. */
  resetLoading: () => void;
};

export const useExplorerStore = create<ExplorerState>()((set) => ({
  currentZone: "outdoor",
  setCurrentZone: (zone) => set({ currentZone: zone }),
  currentArea: null,
  setCurrentArea: (area) => set({ currentArea: area }),
  qualityChoice: null,
  setQualityChoice: (choice) => {
    try {
      if (choice === "auto") {
        localStorage.removeItem(QUALITY_KEY);
        // Otomatis dipilih ulang: ukur lagi dari awal.
        localStorage.removeItem(PERF_KEY);
      } else localStorage.setItem(QUALITY_KEY, choice);
    } catch {
      // Penyimpanan diblokir: pilihan tetap berlaku untuk sesi ini.
    }
    // Scene dibuat ulang dengan kualitas baru, jadi loading screen tampil lagi.
    set({
      qualityChoice: choice,
      engineLoaded: false,
      assetProgress: 0,
      glbProgress: 0,
      sceneReady: false,
    });
  },

  engineLoaded: false,
  assetProgress: 0,
  glbProgress: 0,
  setGlbProgress: (progress) => set({ glbProgress: progress }),
  sceneReady: false,
  setEngineLoaded: () => set({ engineLoaded: true }),
  setAssetProgress: (progress) => set({ assetProgress: progress }),
  setSceneReady: () => set({ sceneReady: true }),
  resetLoading: () =>
    set({ engineLoaded: false, assetProgress: 0, glbProgress: 0, sceneReady: false }),
}));
