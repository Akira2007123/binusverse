"use client";

import { useMemo } from "react";
import { DoubleSide } from "three";
import { surface } from "./textures";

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
    const t = surface(kind, len, h, tile);
    t.offset.set(0, (y0 % tile) / tile);
    return t;
  }, [kind, len, h, tile, y0]);
  return (
    <mesh
      position={[(a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2]}
      rotation-y={Math.atan2(-dz, dx)}
    >
      <planeGeometry args={[len, h]} />
      <meshStandardMaterial map={tex} roughness={0.75} envMapIntensity={0.5} />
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

// Menara di atas blok lift (ciri khas kampus Alam Sutera di foto hero).
const TOWER = { x0: -8, x1: 8, z0: -15, z1: -5, top: ROOF_Y + FLOOR_H * 13 };

export function Building() {
  const R = ROOF_Y;
  return (
    <group>
      {/* Blok utara (koridor, kelas, perpustakaan): x -28..18, z -31..-16 */}
      <Face a={[18, -16]} b={[18, -31]} y0={0} y1={R} />
      <Face a={[18, -31]} b={[-28, -31]} y0={0} y1={R} />
      <Face a={[-28, -31]} b={[-28, -16]} y0={0} y1={R} />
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

      {/* Sayap hijau utara taman: x 10..44, z -16..-10.2 */}
      <Face a={[10, -10.2]} b={[44, -10.2]} y0={0} y1={R} />
      <Face a={[44, -10.2]} b={[44, -16]} y0={0} y1={R} />
      <Face a={[44, -16]} b={[18, -16]} y0={0} y1={R} />
      <Roof x0={10} x1={44} z0={-16} z1={-10.2} y={R} />

      {/* Sayap hijau timur taman: x 36.2..44, z -10.2..14 */}
      <Face a={[36.2, -10.2]} b={[36.2, 14]} y0={0} y1={R} />
      <Face a={[36.2, 14]} b={[44, 14]} y0={0} y1={R} />
      <Face a={[44, 14]} b={[44, -10.2]} y0={0} y1={R} />
      <Roof x0={36.2} x1={44} z0={-10.2} z1={14} y={R} />

      {/* Menara */}
      <Face
        a={[TOWER.x0, TOWER.z1]}
        b={[TOWER.x1, TOWER.z1]}
        y0={R}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Face
        a={[TOWER.x1, TOWER.z1]}
        b={[TOWER.x1, TOWER.z0]}
        y0={R}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Face
        a={[TOWER.x1, TOWER.z0]}
        b={[TOWER.x0, TOWER.z0]}
        y0={R}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Face
        a={[TOWER.x0, TOWER.z0]}
        b={[TOWER.x0, TOWER.z1]}
        y0={R}
        y1={TOWER.top}
        kind="tower"
        tile={7.2}
      />
      <Roof x0={TOWER.x0} x1={TOWER.x1} z0={TOWER.z0} z1={TOWER.z1} y={TOWER.top} />
    </group>
  );
}
