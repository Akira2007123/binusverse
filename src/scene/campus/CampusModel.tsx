"use client";

import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { Mesh } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useExplorerStore } from "@/stores/explorerStore";
import { MODEL } from "./model";

const withMeshopt = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};

/** Progres unduhan campus.glb per byte untuk layar loading (lihat AssetProgressReporter). */
function reportGlbBytes(e: ProgressEvent) {
  useExplorerStore.getState().setGlbProgress(Math.min(e.loaded / MODEL.bytes, 1));
}

/** useLoader juga mengingat unduhan yang gagal, jadi dilupakan dulu sebelum "Coba lagi" (F-02). */
export const forgetModel = () => useLoader.clear(GLTFLoader, MODEL.url);

/**
 * Gedung kampus dari file Blender (scripts/blend), satu mesh per material. Warna
 * dan bentuknya apa adanya dari Blender; cahaya dan bayangan dihitung di browser.
 */
export function CampusModel() {
  const getThree = useThree((s) => s.get);
  const gltf = useLoader(GLTFLoader, MODEL.url, withMeshopt, reportGlbBytes);

  const root = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    return clone;
  }, [gltf]);

  // Gedung dan matahari tidak bergerak: peta bayangan cukup digambar sekali.
  useEffect(() => {
    const { shadowMap } = getThree().gl;
    shadowMap.autoUpdate = false;
    shadowMap.needsUpdate = true;
    return () => {
      shadowMap.autoUpdate = true;
    };
  }, [getThree, root]);

  return <primitive object={root} />;
}
