"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";

declare global {
  interface Window {
    __bakeExport?: { status: "running" | "done" | "error"; base64?: string; error?: string };
  }
}

/**
 * Hanya aktif dengan /explore?bake=export (dipakai skrip scripts/bake/export.mjs):
 * mengekspor kampus dari kode ke GLB untuk di-bake di Blender.
 */
export function BakeExportHook() {
  const scene = useThree((s) => s.scene);
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current !== 5) return;
    const root = scene.getObjectByName("campus-root");
    if (!root) {
      window.__bakeExport = { status: "error", error: "campus-root not found" };
      return;
    }
    window.__bakeExport = { status: "running" };
    import("./exportCampus")
      .then(({ exportCampus }) => exportCampus(root))
      .then((buf) => {
        const bytes = new Uint8Array(buf);
        let bin = "";
        for (let i = 0; i < bytes.length; i += 0x8000)
          bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        window.__bakeExport = { status: "done", base64: btoa(bin) };
      })
      .catch((e: unknown) => {
        window.__bakeExport = { status: "error", error: String(e) };
      });
  });
  return null;
}
