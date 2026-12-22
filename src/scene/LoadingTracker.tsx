"use client";

import { useProgress } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useExplorerStore } from "@/stores/explorerStore";

/** Bobot campus.glb dalam progres unduhan (sisanya file lain, dihitung per file). */
const GLB_SHARE = 0.95;

/** Melaporkan progres unduhan aset Three.js ke store. Taruh di luar Suspense. */
export function AssetProgressReporter() {
  const { loaded, total, active } = useProgress();
  const glb = useExplorerStore((s) => s.glbProgress);
  const setEngineLoaded = useExplorerStore((s) => s.setEngineLoaded);
  const setAssetProgress = useExplorerStore((s) => s.setAssetProgress);

  useEffect(() => setEngineLoaded(), [setEngineLoaded]);
  useEffect(() => {
    // Sebelum unduhan pertama dimulai total masih 0 dan active false. Dulu itu
    // dianggap "semua aset termuat", jadi layar loading langsung menulis
    // "Hampir siap" di 30-an persen. Sekarang progres baru penuh setelah semua
    // file yang terdaftar benar-benar selesai.
    if (total === 0 && glb === 0) return;
    if (total > 0 && !active && loaded >= total) {
      setAssetProgress(1);
      return;
    }
    // campus.glb hampir seluruh unduhan, jadi dihitung per byte (CampusModel)
    // supaya lingkaran bergerak selama mengunduh, bukan melompat dari 0 ke penuh.
    const files = total > 0 ? loaded / total : 0;
    setAssetProgress(Math.min(GLB_SHARE * glb + (1 - GLB_SHARE) * files, 0.99));
  }, [loaded, total, active, glb, setAssetProgress]);

  return null;
}

/**
 * Menandai scene siap setelah frame kedua tergambar. Taruh di dalam
 * Suspense yang sama dengan isi kampus, supaya baru aktif setelah aset termuat.
 */
export function SceneReadySignal() {
  const setSceneReady = useExplorerStore((s) => s.setSceneReady);
  const frames = useRef(0);
  // Hitung ulang saat scene dipasang lagi (misalnya kembali ke /explore).
  useEffect(() => {
    frames.current = 0;
  }, []);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) setSceneReady();
  });
  return null;
}
