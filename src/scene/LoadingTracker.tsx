"use client";

import { useProgress } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { BAKED } from "@/scene/baked/manifest";
import { useExplorerStore } from "@/stores/explorerStore";

/** Bobot campus.glb dalam progres unduhan (sisanya lightmap dan tekstur). */
const GLB_SHARE = 0.75;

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
    // file yang terdaftar benar-benar selesai. Kampus tanpa unduhan (?live=1)
    // ditandai siap oleh SceneReadySignal, jadi tidak tertahan di sini.
    if (total === 0 && glb === 0) return;
    if (total > 0 && !active && loaded >= total) {
      setAssetProgress(1);
      return;
    }
    // Hitungan file saja menyesatkan: campus.glb (~17 MB, sekitar tiga perempat
    // total unduhan) dihitung sama dengan satu tekstur kecil. Jadi GLB dihitung
    // per byte (BakedCampus) dan diberi bobot sesuai ukurannya.
    const files = total > 0 ? loaded / total : 0;
    const share = BAKED.glbBytes > 0 ? GLB_SHARE : 0;
    setAssetProgress(Math.min(share * glb + (1 - share) * files, 0.99));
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
