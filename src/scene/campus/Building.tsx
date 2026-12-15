"use client";

import { useMemo } from "react";
import { Instance, Instances } from "@react-three/drei";
import { DoubleSide } from "three";
import { type CurtainLine, type Vine, VineCurtain, vineLine, Vines } from "./vines";
import { surfaceMaps } from "./textures";
import { CORRIDOR, COURTYARD, FASHION, TOWER_BASE } from "./layout";

/**
 * Kulit luar gedung: semua zona berada dalam satu gedung kampus.
 * Lantai atas, atap, sayap gedung hijau di sekitar taman, dan menara.
 * Bidang hanya terlihat dari luar (menghadap ke luar), jadi tidak menutupi
 * pandangan dari dalam ruangan.
 */

export const FLOOR_H = 3.6;
export const ROOF_Y = FLOOR_H * 4;

type FaceKind = "facade" | "tower";

/**
 * Satu bidang dinding dari titik a ke b. Sisi depan ada di kanan arah a→b
 * (dilihat dari atas, sumbu Z ke bawah), jadi keliling persegi dibuat searah:
 * selatan x0→x1, timur z1→z0, utara x1→x0, barat z0→z1.
 */
function Face({
  a,
  b,
  y0,
  y1,
  kind = "facade",
  tile = FLOOR_H,
}: {
  a: [number, number];
  b: [number, number];
  y0: number;
  y1: number;
  kind?: FaceKind;
  tile?: number;
}) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const h = y1 - y0;
  const tex = useMemo(() => {
    const t = surfaceMaps(kind, len, h, tile);
    t.map.offset.set(0, (y0 % tile) / tile);
    t.normalMap?.offset.set(0, (y0 % tile) / tile);
    return t;
  }, [kind, len, h, tile, y0]);
  return (
    <mesh
      position={[(a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2]}
      rotation-y={Math.atan2(-dz, dx)}
    >
      <planeGeometry args={[len, h]} />
      <meshStandardMaterial {...tex} roughness={0.75} envMapIntensity={0.5} />
    </mesh>
  );
}

function Roof({
  x0,
  x1,
  z0,
  z1,
  y,
}: {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
}) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[(x0 + x1) / 2, y, (z0 + z1) / 2]}>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <meshStandardMaterial color="#9a9d9f" roughness={0.95} side={DoubleSide} />
      </mesh>
      {/* Parapet */}
      <mesh position={[(x0 + x1) / 2, y + 0.4, z1]}>
        <boxGeometry args={[x1 - x0, 0.8, 0.25]} />
        <meshStandardMaterial color="#e4e3de" />
      </mesh>
      <mesh position={[(x0 + x1) / 2, y + 0.4, z0]}>
        <boxGeometry args={[x1 - x0, 0.8, 0.25]} />
        <meshStandardMaterial color="#e4e3de" />
      </mesh>
      <mesh position={[x0, y + 0.4, (z0 + z1) / 2]}>
        <boxGeometry args={[0.25, 0.8, z1 - z0]} />
        <meshStandardMaterial color="#e4e3de" />
      </mesh>
      <mesh position={[x1, y + 0.4, (z0 + z1) / 2]}>
        <boxGeometry args={[0.25, 0.8, z1 - z0]} />
        <meshStandardMaterial color="#e4e3de" />
      </mesh>
    </group>
  );
}

/** Puncak menara tertinggi kampus: 21 lantai (ari 2026-12-15). */
export const TOWER_TOP = FLOOR_H * COURTYARD.tower.floors;

/**
 * Menara tertinggi berdiri di belakang huruf BINUS di ujung timur taman
 * (foto 57, permintaan ari 2026-12-13). Muka baratnya (taman) diberi inti beton
 * dan balkon bertanaman di Courtyard; tiga sisi lain bersirip putih.
 */
const TOWER = { ...COURTYARD.tower, top: TOWER_TOP };
const LINK = COURTYARD.link;
const SOUTH = COURTYARD.south;

/**
 * Sirip putih vertikal di sisi utara, timur, dan selatan menara. Di selatan
 * mulai di atas kaki menara, di timur di atas panel bergaris lantai 3-4
 * (foto 67, 68: kaki menara berkaca tanpa sirip).
 */
const FINS: { x: number; z: number; alongX: boolean; y0: number }[] = [];
for (let x = TOWER.x0 + 1; x <= TOWER.x1 - 0.99; x += 2) {
  FINS.push(
    { x, z: TOWER.z1 + 0.3, alongX: true, y0: TOWER_BASE.podium },
    { x, z: TOWER.z0 - 0.3, alongX: true, y0: 0 },
  );
}
for (let z = TOWER.z0 + 1; z < TOWER.z1; z += 2) {
  FINS.push({ x: TOWER.x1 + 0.3, z, alongX: false, y0: FLOOR_H * 4 });
}

/**
 * Planter hijau di tiap lantai (foto b8, b9, 37): lis putih + tanaman gantung
 * di fasad selatan lobi, sisi timur lobi, dan sisi selatan atrium.
 */
const PLANTERS: { a: [number, number]; b: [number, number]; y: number; out: [number, number] }[] = [
  2, 3,
].flatMap((f) => [
  {
    a: [-10, 12] as [number, number],
    b: [10, 12] as [number, number],
    y: f * FLOOR_H,
    out: [0, 0.45] as [number, number],
  },
  {
    a: [10, -4] as [number, number],
    b: [10, 12] as [number, number],
    y: f * FLOOR_H,
    out: [0.45, 0] as [number, number],
  },
  {
    a: [-28, 14.11] as [number, number],
    b: [-10, 14.11] as [number, number],
    y: f * FLOOR_H,
    out: [0, 0.45] as [number, number],
  },
]);
const PLANTER_VINES: Vine[] = PLANTERS.flatMap((p, i) =>
  vineLine(
    200 + i,
    p.a[0] + p.out[0] * 1.6,
    p.a[1] + p.out[1] * 1.6,
    p.b[0] + p.out[0] * 1.6,
    p.b[1] + p.out[1] * 1.6,
    p.y,
    0.22,
    0.8,
    2.4,
  ),
);

/** Tirai daun lebat di tiap planter; sisi timur lobi menghadap timur (flip). */
const PLANTER_CURTAINS: CurtainLine[] = PLANTERS.map((p, i) => ({
  seed: 200 + i,
  x0: p.a[0] + p.out[0] * 1.45,
  z0: p.a[1] + p.out[1] * 1.45,
  x1: p.b[0] + p.out[0] * 1.45,
  z1: p.b[1] + p.out[1] * 1.45,
  y: p.y - 0.05,
  min: 0.6,
  max: 1.9,
  flip: p.out[0] > 0,
}));

export function Building() {
  const R = ROOF_Y;
  return (
    <group>
      {/* Blok utara (koridor, kelas, perpustakaan): x -28..18, z -31..-16 */}
      <Face a={[18, -16]} b={[18, -31]} y0={0} y1={R} />
      {/* Sudut barat laut: Studio Fashion berdinding kaca dua lantai (foto 58) */}
      <Face a={[18, -31]} b={[FASHION.rect.x1, -31]} y0={0} y1={R} />
      <Face a={[FASHION.rect.x1, -31]} b={[-28, -31]} y0={FASHION.height} y1={R} />
      <Face a={[-28, -31]} b={[-28, FASHION.rect.z1]} y0={FASHION.height} y1={R} />
      {/* Ujung barat koridor terbuka ke taman kecil (foto 61) */}
      <Face a={[-28, FASHION.rect.z1]} b={[-28, -16]} y0={CORRIDOR.height + 0.3} y1={R} />
      <Roof x0={-28} x1={18} z0={-31} z1={-16} y={R} />

      {/* Blok tengah (lift lobby): x -28..10, z -16..-4 */}
      <Face a={[-28, -16]} b={[-28, -4]} y0={0} y1={R} />
      <Face a={[10, -4]} b={[10, -16]} y0={0} y1={R} />
      <Face a={[-28, -4]} b={[-10, -4]} y0={10.8} y1={R} />
      <Roof x0={-28} x1={10} z0={-16} z1={-4} y={R} />

      {/* Lantai atas di atas lobi utama (lobi setinggi 6 m) */}
      <Face a={[-10, 12]} b={[10, 12]} y0={6} y1={R} />
      <Face a={[10, 12]} b={[10, -4]} y0={6} y1={R} />
      <Face a={[-10, -4]} b={[-10, 12]} y0={10.8} y1={R} />
      <Roof x0={-10} x1={10} z0={-4} z1={12} y={R} />
      {/* Lis lantai di atas pintu masuk */}
      <mesh position={[0, 6, 12.15]}>
        <boxGeometry args={[20.4, 0.4, 0.3]} />
        <meshStandardMaterial color="#d9d8d3" />
      </mesh>

      {/* Atrium: dinding luar sampai 10,8 m, diberi fasad di sisi luar */}
      <Face a={[-28, 14.11]} b={[-10, 14.11]} y0={0} y1={10.8} />
      <Face a={[-28.11, -4]} b={[-28.11, 14]} y0={0} y1={10.8} />

      {/* Sayap hijau utara taman: x 10..44, z -16..-10.2; lantai dasarnya
          selasar berpilar (Courtyard), jadi muka selatan mulai di atas selasar */}
      <Face a={[10, -10.2]} b={[44, -10.2]} y0={COURTYARD.colonnade.roofY} y1={R} />
      <Face a={[44, -10.2]} b={[44, -16]} y0={0} y1={R} />
      <Face a={[44, -16]} b={[18, -16]} y0={0} y1={R} />
      <Roof x0={10} x1={44} z0={-16} z1={-10.2} y={R} />

      {/* Gedung penghubung satu lantai di belakang huruf BINUS (kaca di Courtyard) */}
      <Face a={[LINK.x1, LINK.z1]} b={[LINK.x0, LINK.z1]} y0={0} y1={LINK.h} />
      <Roof x0={LINK.x0} x1={LINK.x1} z0={LINK.z0} z1={LINK.z1} y={LINK.h} />
      {/* Sambungan sayap utara ke menara di atas gedung penghubung */}
      <Face a={[44, -10.2]} b={[44, -16]} y0={0} y1={R} />

      {/* Gedung selatan taman: x 14.5..44, z 12.8..18 */}
      <Face a={[44, SOUTH.z0]} b={[SOUTH.x0, SOUTH.z0]} y0={0} y1={R} />
      <Face a={[SOUTH.x0, SOUTH.z0]} b={[SOUTH.x0, SOUTH.z1]} y0={0} y1={R} />
      <Face a={[SOUTH.x0, SOUTH.z1]} b={[SOUTH.x1, SOUTH.z1]} y0={0} y1={R} />
      <Face a={[SOUTH.x1, SOUTH.z1]} b={[SOUTH.x1, SOUTH.z0]} y0={0} y1={R} />
      <Roof x0={SOUTH.x0} x1={SOUTH.x1} z0={SOUTH.z0} z1={SOUTH.z1} y={R} />

      {/* Menara tertinggi */}
      <Face
        a={[TOWER.x0, TOWER.z1]}
        b={[TOWER.x1, TOWER.z1]}
        y0={0}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      {/* Muka timur di atas kaki menara (kaki menara ada di TowerBase) */}
      <Face
        a={[TOWER.x1, TOWER.z1]}
        b={[TOWER.x1, TOWER.z0]}
        y0={TOWER_BASE.podium}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Face
        a={[TOWER.x1, TOWER.z0]}
        b={[TOWER.x0, TOWER.z0]}
        y0={0}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Face
        a={[TOWER.x0, TOWER.z0]}
        b={[TOWER.x0, TOWER.z1]}
        y0={LINK.h}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Roof x0={TOWER.x0} x1={TOWER.x1} z0={TOWER.z0} z1={TOWER.z1} y={TOWER.top} />
      <Instances limit={FINS.length}>
        <boxGeometry args={[0.22, 1, 0.6]} />
        <meshStandardMaterial color="#f3f3f0" roughness={0.6} />
        {FINS.map((f, i) => (
          <Instance
            key={i}
            position={[f.x, (f.y0 + TOWER.top) / 2, f.z]}
            rotation-y={f.alongX ? 0 : Math.PI / 2}
            scale={[1, TOWER.top - f.y0, 1]}
          />
        ))}
      </Instances>
      {/* Mahkota menara */}
      <mesh position={[(TOWER.x0 + TOWER.x1) / 2 + 1, TOWER.top + 2, (TOWER.z0 + TOWER.z1) / 2]}>
        <boxGeometry args={[TOWER.x1 - TOWER.x0 - 3, 4, TOWER.z1 - TOWER.z0 - 3]} />
        <meshStandardMaterial color="#e9e9e6" roughness={0.7} />
      </mesh>
      {/* Planter tiap lantai */}
      {PLANTERS.map((p, i) => {
        const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
        const alongX = p.a[1] === p.b[1];
        return (
          <group key={i}>
            <mesh
              position={[
                (p.a[0] + p.b[0]) / 2 + p.out[0],
                p.y + 0.25,
                (p.a[1] + p.b[1]) / 2 + p.out[1],
              ]}
            >
              <boxGeometry args={alongX ? [len, 0.5, 0.9] : [0.9, 0.5, len]} />
              <meshStandardMaterial color="#f1f1ee" roughness={0.8} />
            </mesh>
            <mesh
              position={[
                (p.a[0] + p.b[0]) / 2 + p.out[0] * 1.2,
                p.y + 0.6,
                (p.a[1] + p.b[1]) / 2 + p.out[1] * 1.2,
              ]}
            >
              <boxGeometry args={alongX ? [len, 0.35, 0.6] : [0.6, 0.35, len]} />
              <meshStandardMaterial color="#4f8a32" roughness={0.95} />
            </mesh>
          </group>
        );
      })}
      <VineCurtain lines={PLANTER_CURTAINS} />
      <Vines items={PLANTER_VINES} />
    </group>
  );
}
