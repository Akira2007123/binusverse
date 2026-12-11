"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { CAMERA, QUALITY } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { PlaceholderLobby } from "@/scene/campus/PlaceholderLobby";
import { AssetProgressReporter, SceneReadySignal } from "@/scene/LoadingTracker";

type CampusSceneProps = {
  quality: keyof typeof QUALITY;
};

/** Kanvas 3D Campus Explorer. Hanya dirender di browser. */
export default function CampusScene({ quality }: CampusSceneProps) {
  const q = QUALITY[quality];
  return (
    <Canvas
      aria-label={EXPLORER.canvasLabel}
      role="img"
      dpr={q.dpr}
      shadows={q.shadows ? "percentage" : false}
      gl={{ antialias: q.antialias, powerPreference: "high-performance" }}
      camera={{ fov: CAMERA.fov, near: 0.05, far: 200, position: [0, CAMERA.eyeHeight, 6] }}
      onCreated={({ camera }) => camera.lookAt(0, CAMERA.eyeHeight, -10)}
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
      <Suspense fallback={null}>
        <PlaceholderLobby />
        <SceneReadySignal />
      </Suspense>
    </Canvas>
  );
}
