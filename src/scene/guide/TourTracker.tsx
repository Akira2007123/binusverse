"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, DoubleSide, type Group } from "three";
import { ARIYA, TOUR } from "@/config/experience";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useExplorerStore } from "@/stores/explorerStore";
import { useTourStore } from "@/stores/tourStore";
import { compass } from "./compass";
import { TOUR_SPOTS } from "./tourSpots";
import { type Heading, routeTo } from "./wayfinder";

const ORANGE = "#ff6a00";
const BEAM_HEIGHT = 16;

/** Memudar dari bawah ke atas, untuk tiang cahaya di titik tujuan. */
function beamTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 64, 0, 0);
  g.addColorStop(0, "rgba(255,255,255,0.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1, 64);
  return new CanvasTexture(canvas);
}

/** Lingkaran di lantai (seluas radius titik tur) dan tiang cahaya di titik tujuan. */
function Marker({ x, y, z }: { x: number; y: number; z: number }) {
  const ring = useRef<Group>(null);
  const beam = useMemo(() => beamTexture(), []);
  useEffect(() => () => beam.dispose(), [beam]);
  const calm = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useFrame(({ clock }) => {
    if (!calm) ring.current?.scale.setScalar(1 + 0.05 * Math.sin(clock.elapsedTime * 3));
  });
  const r = TOUR.checkpointRadius;
  return (
    <group position={[x, y, z]}>
      <group ref={ring}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
          <ringGeometry args={[r - 0.16, r, 48]} />
          <meshBasicMaterial color={ORANGE} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <circleGeometry args={[r - 0.16, 48]} />
          <meshBasicMaterial color={ORANGE} transparent opacity={0.16} depthWrite={false} />
        </mesh>
      </group>
      <mesh position-y={BEAM_HEIGHT / 2}>
        <cylinderGeometry args={[0.55, 0.55, BEAM_HEIGHT, 20, 1, true]} />
        <meshBasicMaterial
          map={beam}
          color={ORANGE}
          transparent
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Mengikuti posisi pengunjung untuk tur 5 titik: dekat atau tidak dengan titik
 * Ariya sekarang, kapan titik tujuan tercapai, dan arah panah di HUD. Terpisah
 * dari model Ariya, jadi tur tetap jalan bila modelnya gagal dimuat.
 */
export function TourTracker() {
  const sceneReady = useExplorerStore((s) => s.sceneReady);
  const index = useTourStore((s) => s.index);
  const walking = useTourStore((s) => s.phase === "walk");
  const { spot, ariya, y } = TOUR_SPOTS[index]!;
  const heading = useRef<Heading | null>(null);
  const sinceHeading = useRef(0);
  const route = useMemo(() => (walking ? routeTo(spot) : null), [walking, spot]);
  useEffect(() => {
    heading.current = null;
  }, [route]);
  useEffect(() => () => useAriyaStore.getState().setNear(false), []);

  useFrame(({ camera }, delta) => {
    if (!sceneReady) return;
    const from = { x: camera.position.x, z: camera.position.z };
    const store = useAriyaStore.getState();
    // Batas keluar sedikit lebih jauh supaya kartu di HUD tidak berkedip.
    const slack = store.near ? TOUR.leaveMargin : 0;
    const toSpot = Math.hypot(from.x - spot.x, from.z - spot.z);
    const toAriya = Math.hypot(from.x - ariya.x, from.z - ariya.z);
    const near = toSpot < TOUR.checkpointRadius + slack || toAriya < ARIYA.talkDistance + slack;
    if (near !== store.near) store.setNear(near);
    if (!route) return;
    // Sampai = di dalam lingkarannya, atau sama dekatnya dengan Ariya sendiri.
    if (Math.min(toSpot, toAriya) < TOUR.checkpointRadius) {
      useTourStore.getState().arrive();
      return;
    }
    sinceHeading.current += delta;
    if (!heading.current || sinceHeading.current > TOUR.compassEvery) {
      heading.current = route(from);
      sinceHeading.current = 0;
    }
    const { aim, meters } = heading.current;
    // Arah pandang kamera: 0 = utara (-z), positif = ke kiri.
    compass.angle = camera.rotation.y - Math.atan2(from.x - aim.x, from.z - aim.z);
    compass.meters = meters;
  });

  return sceneReady && walking ? <Marker x={spot.x} y={y} z={spot.z} /> : null;
}
