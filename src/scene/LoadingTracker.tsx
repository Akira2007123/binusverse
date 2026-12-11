"use client";

import { useProgress } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useExplorerStore } from "@/stores/explorerStore";

/** Melaporkan progres unduhan aset Three.js ke store. Taruh di luar Suspense. */
export function AssetProgressReporter() {
  const { progress, total, active } = useProgress();
  const setEngineLoaded = useExplorerStore((s) => s.setEngineLoaded);
  const setAssetProgress = useExplorerStore((s) => s.setAssetProgress);

  useEffect(() => setEngineLoaded(), [setEngineLoaded]);
  useEffect(() => {
    // Tanpa aset yang diunduh (kampus placeholder) progres langsung penuh.
    setAssetProgress(total === 0 || !active ? 1 : progress / 100);
  }, [progress, total, active, setAssetProgress]);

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
