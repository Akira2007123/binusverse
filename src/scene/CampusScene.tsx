"use client";

import { Environment, Lightformer, PerformanceMonitor, Sky } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CAMERA, PERFORMANCE, QUALITY, type QualityLevel } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { CampusModel } from "@/scene/campus/CampusModel";
import { SPAWN } from "@/scene/campus/layout";
import { setTextureQuality } from "@/scene/campus/textures";
import { Effects } from "@/scene/Effects";
import { AriyaCharacter } from "@/scene/guide/AriyaCharacter";
import { BakeExportHook } from "@/scene/bake/BakeExportHook";
import { BakedCampus } from "@/scene/baked/BakedCampus";
import { AssetProgressReporter, SceneReadySignal } from "@/scene/LoadingTracker";
import { storedPerfStep, storePerfStep, useExplorerStore } from "@/stores/explorerStore";
import { PlayerController } from "@/scene/player/PlayerController";

type CampusSceneProps = {
  quality: QualityLevel;
  /** Mode Otomatis: pengatur FPS boleh menurunkan efek, bukan hanya resolusi. */
  adaptive: boolean;
  /** Layar sentuh (HP/tablet): resolusi tidak turun di bawah 1x, layarnya kecil. */
  touch: boolean;
  /** Dipanggil saat WebGL context hilang, supaya scene dimuat ulang (N-10). */
  onContextLost: () => void;
};

/** Pengaturan yang boleh diubah pengatur FPS tanpa memuat ulang scene. */
type PerfLevel = { dpr: number; ao: boolean; bloom: boolean; smaa: boolean };

/**
 * Daftar tingkat dari kualitas penuh ke paling ringan (PERFORMANCE.steps).
 * Langkah yang tidak mengubah apa pun di perangkat ini dilewati, misalnya
 * "resolusi 1x" di layar yang memang 1x.
 */
function perfLevels(quality: QualityLevel, adaptive: boolean, touch: boolean): PerfLevel[] {
  const q = QUALITY[quality];
  const device = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const pixels = (cap: number) => Math.min(Math.max(Math.min(q.dpr[0], cap), device), cap);
  let cur: PerfLevel = { dpr: q.dpr[1], ao: Boolean(q.post), bloom: Boolean(q.post), smaa: true };
  const levels = [cur];
  // Kualitas dipilih sendiri: hanya resolusi yang boleh turun ke 1x.
  const steps = adaptive ? PERFORMANCE.steps : [{ dpr: 1 }];
  for (const s of steps) {
    if (touch && s.dpr !== undefined && s.dpr < 1) continue;
    const next: PerfLevel = {
      dpr: Math.min(cur.dpr, s.dpr ?? cur.dpr),
      ao: cur.ao && (s.ao ?? true),
      bloom: cur.bloom && (s.bloom ?? true),
      smaa: cur.smaa && (s.smaa ?? true),
    };
    const same =
      pixels(next.dpr) === pixels(cur.dpr) &&
      (!q.post || (next.ao === cur.ao && next.bloom === cur.bloom && next.smaa === cur.smaa));
    if (same) continue;
    levels.push(next);
    cur = next;
  }
  return levels;
}

/** Kanvas 3D Campus Explorer. Hanya dirender di browser. */
export default function CampusScene({ quality, adaptive, touch, onContextLost }: CampusSceneProps) {
  const q = QUALITY[quality];
  // Scene dibuat ulang setiap kualitas berganti (key di CampusExplorer),
  // jadi tekstur prosedural ikut dibuat ulang dengan resolusi yang sesuai.
  setTextureQuality(q.textureScale, q.anisotropy);
  const sceneBuilt = useRef(false);

  // Pengatur FPS: bila FPS rendah terus-menerus, turun satu tingkat (resolusi,
  // lalu efek). Di mode Otomatis tingkat terakhir diingat untuk kunjungan
  // berikutnya.
  const levels = useMemo(() => perfLevels(quality, adaptive, touch), [quality, adaptive, touch]);
  const [level, setLevel] = useState(() =>
    adaptive ? Math.min(storedPerfStep(quality), levels.length - 1) : 0,
  );
  const perf = levels[Math.min(level, levels.length - 1)]!;
  useEffect(() => {
    if (adaptive && level > 0) storePerfStep(quality, level);
  }, [adaptive, quality, level]);
  // Mulai mengukur sebentar setelah kampus tampil (loading tidak dihitung).
  const sceneReady = useExplorerStore((s) => s.sceneReady);
  const [measuring, setMeasuring] = useState(false);
  useEffect(() => {
    if (!sceneReady) return;
    const t = setTimeout(() => setMeasuring(true), PERFORMANCE.startAfterMs);
    return () => clearTimeout(t);
  }, [sceneReady]);
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const bakeExport = params?.get("bake") === "export";
  // Kampus hasil bake (cahaya nyata dari Blender) kecuali ?live=1: versi dari kode
  // dengan cahaya real-time, dipakai untuk ekspor bake dan perbandingan.
  const baked = !bakeExport && params?.get("live") !== "1";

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
      dpr={[Math.min(q.dpr[0], perf.dpr), perf.dpr]}
      shadows={q.shadows ? "percentage" : false}
      // Dengan efek pasca-proses, tone mapping dikerjakan oleh EffectComposer.
      flat={Boolean(q.post)}
      gl={{ antialias: q.antialias, powerPreference: "high-performance" }}
      camera={{
        fov: CAMERA.fov,
        near: 0.05,
        far: 420,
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
      {/* Langit prosedural dan kabut tipis untuk kesan jarak */}
      <Sky
        distance={350}
        sunPosition={[14, 30, 10]}
        turbidity={5}
        rayleigh={0.8}
        mieCoefficient={0.004}
      />
      <fog attach="fog" args={["#d6e2ec", 70, 320]} />
      {!baked && <hemisphereLight args={["#ffffff", "#8f897e", 0.45]} />}
      {/* Cahaya lingkungan buatan (tanpa unduhan HDR): panel lampu plafon dan
          jendela, memberi pantulan lembut pada lantai granit dan logam. */}
      <Environment frames={1} resolution={q.envResolution} environmentIntensity={0.45}>
        <color attach="background" args={["#d9dde2"]} />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 6, 0]}
          rotation-x={Math.PI / 2}
          scale={[14, 14, 1]}
          color="#fff7e8"
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[10, 3, 0]}
          rotation-y={-Math.PI / 2}
          scale={[20, 4, 1]}
          color="#dff1ff"
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          position={[-10, 3, 0]}
          rotation-y={Math.PI / 2}
          scale={[20, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          position={[0, 3, 10]}
          rotation-y={Math.PI}
          scale={[20, 4, 1]}
          color="#ffffff"
        />
      </Environment>
      {!baked && (
        <directionalLight
          position={[14, 30, 10]}
          intensity={1.2}
          castShadow={q.shadows}
          shadow-mapSize={[q.shadowMap, q.shadowMap]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
          shadow-camera-left={-45}
          shadow-camera-right={45}
          shadow-camera-top={45}
          shadow-camera-bottom={-45}
          shadow-camera-far={100}
        />
      )}
      <AssetProgressReporter />
      <PlayerController />
      {measuring && level < levels.length - 1 && (
        <PerformanceMonitor
          // Diukur ulang dari nol setelah setiap perubahan.
          key={level}
          bounds={(refresh) => [
            refresh > 100 ? PERFORMANCE.minFpsHighRefresh : PERFORMANCE.minFps,
            Infinity,
          ]}
          onDecline={() => setLevel((l) => Math.min(l + 1, levels.length - 1))}
        />
      )}
      <Suspense fallback={null}>
        {baked ? (
          <BakedCampus quality={quality} anisotropy={q.anisotropy} />
        ) : (
          <CampusModel shadows={q.shadows} />
        )}
        {/* Kampus hasil bake menandai siap sendiri setelah pemanasan shader. */}
        {!baked && <SceneReadySignal />}
        {bakeExport && <BakeExportHook />}
      </Suspense>
      {/* Ekspor bake membaca seluruh scene, jadi Ariya tidak ikut di sana. */}
      {!bakeExport && <AriyaCharacter shadows={q.shadows} />}
      {q.post && (
        <Effects level={q.post} baked={baked} ao={perf.ao} bloom={perf.bloom} smaa={perf.smaa} />
      )}
    </Canvas>
  );
}
