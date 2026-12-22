"use client";

import { useFrame, useLoader } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  type AnimationAction,
  AnimationMixer,
  type Camera,
  CanvasTexture,
  Frustum,
  type Group,
  LoadingManager,
  LoopOnce,
  LoopRepeat,
  Matrix4,
  type Mesh,
  type MeshStandardMaterial,
  Sphere,
  Vector3,
} from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { ARIYA } from "@/config/experience";
import { setMovingObstacle } from "@/scene/player/collision";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useExplorerStore } from "@/stores/explorerStore";
import { useGuideStore } from "@/stores/guideStore";
import { useTourStore } from "@/stores/tourStore";
import manifest from "../../../public/models/ariya/manifest.json";
import { ariyaBody, TOUR_SPOTS } from "./tourSpots";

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

const frustum = new Frustum();
const viewMatrix = new Matrix4();
const bodySphere = new Sphere(new Vector3(), 1.2);
/** Badan Ariya di (x, z) masuk bidang pandang kamera (tanpa menghitung dinding di antaranya). */
function inView(camera: Camera, x: number, z: number) {
  bodySphere.center.set(x, 0.9, z);
  viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return frustum.setFromProjectionMatrix(viewMatrix).intersectsSphere(bodySphere);
}

/** Sedang menjelaskan: panduannya terbuka, atau narasi titik tur sedang tampil. */
const explaining = () =>
  useAriyaStore.getState().near &&
  (useGuideStore.getState().open || useTourStore.getState().phase === "stop");

/**
 * Ariya sebagai karakter 3D (scripts/avatar): berdiri di titik tur yang sedang
 * dituju, menoleh ke pengunjung, melambai saat didekati, dan memberi gerakan
 * menjelaskan selama narasi titik itu atau panduannya terbuka. Pengunjung yang
 * meminta gerak dikurangi hanya melihat Ariya berdiri.
 */
function Ariya() {
  const gltf = useLoader(GLTFLoader, URL, setup) as GLTF;
  const group = useRef<Group>(null);
  /** Titik tur tempat Ariya berdiri; menyusul tourStore.index saat tidak terlihat. */
  const [first] = useState(() => useTourStore.getState().index);
  const at = useRef(first);
  /** Posisi kamera di frame sebelumnya. */
  const lastSeen = useRef(new Vector3());
  const greeted = useRef(false);
  /** 0 = baru pindah ke tempat yang terlihat, lalu membesar sampai 1. */
  const grown = useRef(1);
  const shownFor = useRef(0);
  const current = useRef<ClipName>("Idle");
  /** Sisa waktu gerakan menjelaskan, dalam detik. */
  const talkLeft = useRef(0);
  /** Diisi saat gerakan siap, dipanggil dari useFrame. */
  const moves = useRef<{ wave: () => void; settle: (moved?: boolean) => void } | null>(null);

  const { model, mixer, actions } = useMemo(() => {
    const model = cloneSkinned(gltf.scene);
    model.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      // Peta bayangan kampus hanya digambar sekali (CampusModel), jadi Ariya
      // menerima bayangan gedung tetapi bayangannya sendiri berupa bulatan lembut.
      mesh.castShadow = false;
      mesh.receiveShadow = true;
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
  }, [gltf]);

  useEffect(() => {
    actions.Idle.play();
    current.current = "Idle";
    setMovingObstacle(ariyaBody(at.current));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const play = (name: ClipName) => {
      if (current.current === name || (calm.matches && name !== "Idle")) return;
      const from = actions[current.current];
      actions[name].reset().play();
      from.crossFadeTo(actions[name], ARIYA.fadeSeconds, false);
      current.current = name;
    };
    // Setelah melambai, atau saat narasi dan panduan dibuka atau ditutup. Lambaian
    // yang belum selesai dibiarkan, kecuali Ariya sudah pindah tempat.
    const settle = (moved = false) => {
      const talk = explaining() && talkLeft.current > 0;
      if (moved || current.current !== "Wave" || actions.Wave.paused) play(talk ? "Talk" : "Idle");
    };
    const onFinished = () => settle();
    mixer.addEventListener("finished", onFinished);
    let wasExplaining = false;
    const onChange = () => {
      const now = explaining();
      if (now === wasExplaining) return;
      wasExplaining = now;
      if (now) talkLeft.current = ARIYA.talkSeconds;
      settle();
    };
    const unsubs = [
      useGuideStore.subscribe(onChange),
      useAriyaStore.subscribe(onChange),
      useTourStore.subscribe((s, prev) => {
        // Berpisah dulu sebelum menunggu di titik berikutnya.
        if (s.index !== prev.index && useAriyaStore.getState().near) play("Wave");
        onChange();
      }),
    ];
    onChange();
    moves.current = { wave: () => current.current === "Idle" && play("Wave"), settle };
    return () => {
      moves.current = null;
      for (const unsub of unsubs) unsub();
      mixer.removeEventListener("finished", onFinished);
      mixer.stopAllAction();
      setMovingObstacle(null);
    };
  }, [actions, mixer]);

  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;
    const { index, phase } = useTourStore.getState();
    // Lompatan sejauh ini dalam satu frame hanya mungkin karena teleport.
    const teleported = lastSeen.current.distanceTo(camera.position) > 3;
    lastSeen.current.copy(camera.position);
    let spot = TOUR_SPOTS[at.current]!.ariya;
    let dist = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
    // Pindah ke titik berikutnya tanpa terlihat menghilang di depan pengunjung:
    // setelah teleport, saat sudah jauh, atau saat tidak terlihat (lambaiannya
    // ditunggu selesai). Bila pengunjung sudah sampai, Ariya harus ada di sana.
    if (
      index !== at.current &&
      (teleported ||
        phase === "stop" ||
        dist > ARIYA.moveDistance ||
        (current.current !== "Wave" && !inView(camera, spot.x, spot.z)))
    ) {
      at.current = index;
      const { ariya, spot: visitor, y } = TOUR_SPOTS[index]!;
      spot = ariya;
      dist = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
      g.position.set(spot.x, y, spot.z);
      g.rotation.y = Math.atan2(visitor.x - spot.x, visitor.z - spot.z);
      setMovingObstacle(ariyaBody(index));
      greeted.current = false;
      // Tempat barunya sedang terlihat: muncul halus, tidak tiba-tiba ada.
      grown.current = teleported || !inView(camera, spot.x, spot.z) ? 1 : 0;
      moves.current?.settle(true);
    }
    if (dist > ARIYA.forgetDistance) greeted.current = false;
    g.visible = dist < ARIYA.drawDistance;
    if (!g.visible) return;
    const step = Math.min(delta, 0.1);
    mixer.update(step);
    grown.current = Math.min(1, grown.current + step / ARIYA.appearSeconds);
    g.scale.setScalar(Math.max(0.01, 1 - (1 - grown.current) ** 3));

    // Model menghadap +Z. Badan berputar pelan ke arah pengunjung.
    if (dist < ARIYA.lookDistance) {
      const facing = Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z);
      g.rotation.y += turn(g.rotation.y, facing) * (1 - Math.exp(-delta * 3));
    }

    if (talkLeft.current > 0) {
      talkLeft.current -= step;
      if (talkLeft.current <= 0) moves.current?.settle();
    }

    shownFor.current += step;
    if (shownFor.current < ARIYA.greetDelay) {
      // Layar loading masih memudar.
    } else if (dist < ARIYA.greetDistance && !greeted.current && at.current === index) {
      greeted.current = true;
      moves.current?.wave();
    }
  });

  const { ariya: start, y: startY } = TOUR_SPOTS[first]!;
  return (
    <group ref={group} position={[start.x, startY, start.z]}>
      <primitive object={model} />
      {/* Bulatan lembut di kaki, tanpa ini Ariya terlihat melayang. */}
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
export function AriyaCharacter() {
  const sceneReady = useExplorerStore((s) => s.sceneReady);
  if (!sceneReady) return null;
  return (
    <Silent>
      <Suspense fallback={null}>
        <Ariya />
      </Suspense>
    </Silent>
  );
}
