"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import { CAMERA, QUALITY } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { PlaceholderLobby } from "@/scene/campus/PlaceholderLobby";
import { AssetProgressReporter, SceneReadySignal } from "@/scene/LoadingTracker";
import { useExplorerStore } from "@/stores/explorerStore";
import { PlayerController } from "@/scene/player/PlayerController";

type CampusSceneProps = {
  quality: keyof typeof QUALITY;
  /** Dipanggil saat WebGL context hilang, supaya scene dimuat ulang (N-10). */
  onContextLost: () => void;
};

/** Kanvas 3D Campus Explorer. Hanya dirender di browser. */
export default function CampusScene({ quality, onContextLost }: CampusSceneProps) {
  const q = QUALITY[quality];
  const sceneBuilt = useRef(false);

  // Next.js menyimpan halaman yang ditinggalkan (scene tidak dibuat ulang) saat
  // pengguna keluar lalu masuk lagi. Kanvas punya renderer React sendiri, jadi
  // penanda di dalamnya tidak jalan ulang: laporkan siap dari sini.
  useEffect(() => {
    if (!sceneBuilt.current) return;
    const store = useExplorerStore.getState();
    store.setEngineLoaded();
    store.setAssetProgress(1);
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => useExplorerStore.getState().setSceneReady());
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  return (
    <Canvas
      aria-label={EXPLORER.canvasLabel}
      role="img"
      dpr={q.dpr}
      shadows={q.shadows ? "percentage" : false}
      gl={{ antialias: q.antialias, powerPreference: "high-performance" }}
      camera={{ fov: CAMERA.fov, near: 0.05, far: 200, position: [0, CAMERA.eyeHeight, 6] }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            onContextLost();
          },
          { once: true },
        );
        sceneBuilt.current = true;
      }}
    >
      <color attach="background" args={["#bcd7ee"]} />
      <hemisphereLight args={["#ffffff", "#9aa4b2", 0.9]} />
      <directionalLight
        position={[6, 10, 4]}
        intensity={1.6}
        castShadow={q.shadows}
        shadow-mapSize={[1024, 1024]}
      />
      <AssetProgressReporter />
      <PlayerController />
      <Suspense fallback={null}>
        <PlaceholderLobby />
        <SceneReadySignal />
      </Suspense>
    </Canvas>
  );
}
