"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import { CAMERA, QUALITY } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { CampusModel } from "@/scene/campus/CampusModel";
import { SPAWN } from "@/scene/campus/layout";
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
      camera={{
        fov: CAMERA.fov,
        near: 0.05,
        far: 200,
        position: [SPAWN.x, CAMERA.eyeHeight, SPAWN.z],
      }}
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
      <hemisphereLight args={["#ffffff", "#b8b2a6", 1.1]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[14, 30, 10]}
        intensity={1.6}
        castShadow={q.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-far={80}
      />
      <AssetProgressReporter />
      <PlayerController />
      <Suspense fallback={null}>
        <CampusModel shadows={q.shadows} />
        <SceneReadySignal />
      </Suspense>
    </Canvas>
  );
}
