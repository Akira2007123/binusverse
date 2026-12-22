"use client";

import { useFrame, useLoader } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef } from "react";
import {
  type AnimationAction,
  AnimationMixer,
  CanvasTexture,
  type Group,
  LoadingManager,
  LoopOnce,
  LoopRepeat,
  type Mesh,
  type MeshStandardMaterial,
} from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { ARIYA } from "@/config/experience";
import { setMovingObstacle } from "@/scene/player/collision";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useExplorerStore } from "@/stores/explorerStore";
import { useGuideStore } from "@/stores/guideStore";
import manifest from "../../../public/models/ariya/manifest.json";
import { ARIYA_BODY, ARIYA_SPOT } from "./ariyaSpot";

const URL = `/models/ariya/ariya.glb?v=${manifest.version}`;
/** Terpisah dari manajer bawaan, supaya unduhan Ariya tidak dihitung di layar loading kampus. */
const ownManager = new LoadingManager();
const setup = (loader: GLTFLoader) => {
  loader.manager = ownManager;
  loader.setMeshoptDecoder(MeshoptDecoder);
};

type ClipName = "Idle" | "Wave" | "Talk";

let softShadow: CanvasTexture | null = null;
/** Bulatan putih yang memudar ke tepi, dipakai sebagai bayangan lembut di lantai. */
function softShadowTexture() {
  if (softShadow) return softShadow;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  softShadow = new CanvasTexture(canvas);
  return softShadow;
}

/** Selisih sudut terpendek a -> b, dalam radian. */
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/**
 * Ariya sebagai karakter 3D (scripts/avatar): berdiri menunggu, menoleh ke
 * pengunjung, melambai saat didekati, dan memberi gerakan menjelaskan selama
 * panduannya terbuka. Pengunjung yang meminta gerak dikurangi hanya melihat
 * Ariya berdiri tanpa lambaian.
 */
function Ariya({ shadows }: { shadows: boolean }) {
  const gltf = useLoader(GLTFLoader, URL, setup) as GLTF;
  const group = useRef<Group>(null);
  const greeted = useRef(false);
  const shownFor = useRef(0);
  const current = useRef<ClipName>("Idle");
  /** Diisi saat gerakan siap; dipanggil dari useFrame ketika pengunjung mendekat. */
  const wave = useRef<(() => void) | null>(null);

  const { model, mixer, actions } = useMemo(() => {
    const model = cloneSkinned(gltf.scene);
    model.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      // Kotak batas dihitung dari pose awal; saat melambai tangan keluar dari
      // situ. Jarak tampil diatur sendiri di useFrame.
      mesh.frustumCulled = false;
      (mesh.material as MeshStandardMaterial).envMapIntensity = 1;
    });
    const mixer = new AnimationMixer(model);
    const actions = Object.fromEntries(
      gltf.animations.map((c) => [c.name, mixer.clipAction(c)]),
    ) as Record<ClipName, AnimationAction>;
    actions.Wave.setLoop(LoopOnce, 1);
    actions.Wave.clampWhenFinished = true;
    actions.Talk.setLoop(LoopRepeat, Infinity);
    return { model, mixer, actions };
  }, [gltf, shadows]);

  useEffect(() => {
    actions.Idle.play();
    current.current = "Idle";
    setMovingObstacle(ARIYA_BODY);
    const play = (name: ClipName) => {
      if (current.current === name) return;
      const from = actions[current.current];
      actions[name].reset().play();
      from.crossFadeTo(actions[name], ARIYA.fadeSeconds, false);
      current.current = name;
    };
    const onFinished = () => play(useGuideStore.getState().open ? "Talk" : "Idle");
    mixer.addEventListener("finished", onFinished);
    // Panduan dibuka saat berdiri di dekat Ariya: Ariya ikut menjelaskan.
    const unsubGuide = useGuideStore.subscribe((s, prev) => {
      if (s.open === prev.open) return;
      play(s.open && useAriyaStore.getState().near ? "Talk" : "Idle");
    });
    const unsubNear = useAriyaStore.subscribe((s, prev) => {
      if (!s.near && prev.near && current.current === "Talk") play("Idle");
    });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    wave.current = () => {
      if (!calm.matches && current.current === "Idle") play("Wave");
    };
    return () => {
      wave.current = null;
      unsubGuide();
      unsubNear();
      mixer.removeEventListener("finished", onFinished);
      mixer.stopAllAction();
      setMovingObstacle(null);
      useAriyaStore.getState().setNear(false);
    };
  }, [actions, mixer]);
  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;
    const dx = camera.position.x - ARIYA_SPOT.x;
    const dz = camera.position.z - ARIYA_SPOT.z;
    const dist = Math.hypot(dx, dz);
    g.visible = dist < ARIYA.drawDistance;
    if (!g.visible) return;
    mixer.update(Math.min(delta, 0.1));

    // Model menghadap +Z. Badan berputar pelan ke arah pengunjung.
    if (dist < ARIYA.lookDistance)
      g.rotation.y += turn(g.rotation.y, Math.atan2(dx, dz)) * (1 - Math.exp(-delta * 3));

    shownFor.current += Math.min(delta, 0.1);
    if (shownFor.current < ARIYA.greetDelay) {
      // Layar loading masih memudar.
    } else if (dist < ARIYA.greetDistance && !greeted.current) {
      greeted.current = true;
      wave.current?.();
    } else if (dist > ARIYA.forgetDistance) {
      greeted.current = false;
    }
    // Batas keluar sedikit lebih jauh supaya ajakan di HUD tidak berkedip.
    const store = useAriyaStore.getState();
    const near = dist < (store.near ? ARIYA.talkDistance + 0.4 : ARIYA.talkDistance);
    if (near !== store.near) store.setNear(near);
  });

  return (
    <group ref={group} position={[ARIYA_SPOT.x, 0, ARIYA_SPOT.z]}>
      <primitive object={model} />
      {/* Tanpa bayangan matahari (kualitas Low) kaki terlihat melayang. */}
      {!shadows && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.012} renderOrder={1}>
          <circleGeometry args={[0.42, 24]} />
          <meshBasicMaterial
            map={softShadowTexture()}
            color="#000000"
            transparent
            opacity={0.5}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

/** Model gagal dimuat: kampus tetap jalan tanpa Ariya, panduannya tetap ada di HUD. */
class Silent extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Dimuat setelah kampus tampil, jadi tidak memperlama layar loading. */
export function AriyaCharacter({ shadows }: { shadows: boolean }) {
  const sceneReady = useExplorerStore((s) => s.sceneReady);
  if (!sceneReady) return null;
  return (
    <Silent>
      <Suspense fallback={null}>
        <Ariya shadows={shadows} />
      </Suspense>
    </Silent>
  );
}
