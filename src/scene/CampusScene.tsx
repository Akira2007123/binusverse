"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { memo, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Object3D } from "three";
import { CAMERA, PERFORMANCE, QUALITY, type QualityLevel } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { CampusModel } from "@/scene/campus/CampusModel";
import { SPAWN } from "@/scene/campus/layout";
import { Effects } from "@/scene/Effects";
import { HORIZON, SkyDome } from "@/scene/SkyDome";
import { AssetProgressReporter, SceneReadySignal } from "@/scene/LoadingTracker";
import { storedPerfStep, storePerfStep, useExplorerStore } from "@/stores/explorerStore";
import { PlayerController } from "@/scene/player/PlayerController";

export { forgetModel } from "@/scene/campus/CampusModel";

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

/** Arah matahari dari tengah kampus: tenggara, jadi muka gedung ke plaza terang. */
const SUN = [60, 95, 70] as const;
/** Tengah plaza. Matahari diarahkan ke sini supaya bayangan mencakup seluruh kampus. */
const CENTER = [34, 0, 10] as const;
/** Setengah lebar daerah berbayangan (meter): plaza 96 x 100 m dan menara 78 m. */
const SHADOW_HALF = 85;

/**
 * Pantulan langit dan tanah di kaca gedung (tanpa unduhan HDR). Dibuat sekali per kualitas: tanpa
 * `memo`, setiap render ulang (pindah area, buka HP) menggambar ulang pantulannya dari enam arah.
 */
const SkyReflection = memo(function SkyReflection({ resolution }: { resolution: number }) {
  return (
    <Environment frames={1} resolution={resolution} environmentIntensity={0.5}>
      <color attach="background" args={["#b9d3ea"]} />
      <Lightformer
        form="rect"
        intensity={0.6}
        position={[0, -4, 0]}
        rotation-x={-Math.PI / 2}
        scale={[60, 60, 1]}
        color="#a8a294"
      />
    </Environment>
  );
});

/** Kanvas 3D Campus Explorer. Hanya dirender di browser. */
export default function CampusScene({ quality, adaptive, touch, onContextLost }: CampusSceneProps) {
  const q = QUALITY[quality];
  /** Kanvasnya sudah terpasang, modelnya mungkin masih diunduh. */
  const sceneBuilt = useRef(false);
  /** Kampusnya sudah pernah tampil. */
  const campusShown = useRef(false);
  // Sasaran matahari tidak dipasang di scene, jadi matriksnya dihitung di sini.
  const sunTarget = useMemo(() => {
    const target = new Object3D();
    target.position.set(...CENTER);
    target.updateMatrixWorld();
    return target;
  }, []);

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
    campusShown.current = true;
    const t = setTimeout(() => setMeasuring(true), PERFORMANCE.startAfterMs);
    return () => clearTimeout(t);
  }, [sceneReady]);
  // Saat pengguna keluar lalu masuk lagi, Next.js memakai lagi halaman yang disimpannya dan layar
  // loading menunggu laporan siap. Isi kanvas tidak dibuat ulang, tetapi efeknya dijalankan lagi,
  // jadi SceneReadySignal melapor sendiri. Laporan dari sini hanya cadangan.
  useEffect(() => {
    if (!sceneBuilt.current) return;
    const store = useExplorerStore.getState();
    store.setEngineLoaded();
    // Ditinggalkan saat modelnya masih diunduh: layar loading menunggu SceneReadySignal.
    if (!campusShown.current) return;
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
      shadows="percentage"
      // Dengan efek pasca-proses, tone mapping dikerjakan oleh EffectComposer.
      flat={Boolean(q.post)}
      gl={{ antialias: q.antialias, powerPreference: "high-performance" }}
      camera={{
        fov: CAMERA.fov,
        near: 0.1,
        far: 600,
        position: [SPAWN.x, CAMERA.eyeHeight, SPAWN.z],
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            // R3F juga melepas context kanvas lama saat scene diganti. Itu bukan gangguan.
            if (gl.domElement.isConnected) onContextLost();
          },
          { once: true },
        );
        sceneBuilt.current = true;
      }}
    >
      <color attach="background" args={[HORIZON]} />
      {/* Langit siang dan kabut tipis untuk kesan jarak */}
      <SkyDome position={CENTER} />
      <fog attach="fog" args={[HORIZON, 90, 380]} />
      <SkyReflection resolution={q.envResolution} />
      <hemisphereLight args={["#e4efff", "#a39c8e", 0.75]} />
      <directionalLight
        position={[CENTER[0] + SUN[0], CENTER[1] + SUN[1], CENTER[2] + SUN[2]]}
        target={sunTarget}
        intensity={2.3}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[q.shadowMap, q.shadowMap]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-camera-near={1}
        shadow-camera-far={280}
      />
      {/* Tanah di luar plaza, sampai hilang di kabut */}
      <mesh rotation-x={-Math.PI / 2} position={[CENTER[0], -0.12, CENTER[2]]} receiveShadow>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial color="#8c9a72" roughness={1} />
      </mesh>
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
        <CampusModel />
        <SceneReadySignal />
      </Suspense>
      {q.post && <Effects level={q.post} ao={perf.ao} bloom={perf.bloom} smaa={perf.smaa} />}
    </Canvas>
  );
}
