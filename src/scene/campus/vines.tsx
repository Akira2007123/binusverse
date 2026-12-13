"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import { VLIGHT_FLAT } from "./layout";
import { surfaceMaps } from "./textures";

/** Acak tetap (seeded), supaya tanaman selalu sama di setiap kunjungan. */
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export type Vine = { x: number; y: number; z: number; len: number; shade: string };
const VINE_SHADES = ["#4f8a32", "#6aa53d", "#3d7428", "#86b94b"];

/** Tanaman gantung sepanjang garis (x0,z0)-(x1,z1) di ketinggian y. */
export function vineLine(
  seed: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  step: number,
  min: number,
  max: number,
): Vine[] {
  const r = rng(seed);
  const len = Math.hypot(x1 - x0, z1 - z0);
  const out: Vine[] = [];
  for (let t = 0; t < len; t += step) {
    const k = t / len;
    out.push({
      x: x0 + (x1 - x0) * k + (r() - 0.5) * 0.15,
      y,
      z: z0 + (z1 - z0) * k + (r() - 0.5) * 0.15,
      len: min + r() * (max - min),
      shade: VINE_SHADES[Math.floor(r() * VINE_SHADES.length)] ?? "#4f8a32",
    });
  }
  return out;
}

export function Vines({ items }: { items: Vine[] }) {
  return (
    <Instances limit={items.length}>
      <boxGeometry args={[0.035, 1, 0.014]} />
      <meshStandardMaterial roughness={0.8} userData={VLIGHT_FLAT} />
      {items.map((v, i) => (
        <Instance
          key={i}
          position={[v.x, v.y - v.len / 2, v.z]}
          scale={[1, v.len, 1]}
          rotation-y={(i * 0.7) % Math.PI}
          color={v.shade}
        />
      ))}
    </Instances>
  );
}

/**
 * Garis tirai daun: dari (x0,z0) ke (x1,z1) di ketinggian y, panjang helai
 * min..max. Muka depan menghadap kiri arah garis (normal = (-dz, dx)), atau
 * sebaliknya bila `flip`; muka depan dipakai saat bake cahaya.
 */
export type CurtainLine = {
  seed: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  min: number;
  max: number;
  flip?: boolean;
};

const CURTAIN_TILE = 1.5; // meter per ulangan tekstur daun
const CURTAIN_STEP = 0.12; // jarak helai

/**
 * Tirai tanaman gantung yang lebat (foto 32, 33, 40, 56): satu pita tegak
 * bertekstur daun dengan tepi bawah bergerigi, karena panjang tiap helai
 * berbeda. Sedikit bergelombang ke depan-belakang supaya tidak rata.
 */
export function curtainGeometry(lines: CurtainLine[]): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const l of lines) {
    const r = rng(l.seed * 31 + 7);
    const len = Math.hypot(l.x1 - l.x0, l.z1 - l.z0);
    const dx = (l.x1 - l.x0) / len;
    const dz = (l.z1 - l.z0) / len;
    const s = l.flip ? -1 : 1;
    const nx = -dz * s;
    const nz = dx * s;
    const n = Math.max(2, Math.ceil(len / CURTAIN_STEP));
    const base = pos.length / 3;
    let walk = r();
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * len;
      walk = Math.min(1, Math.max(0, walk + (r() - 0.5) * 0.35));
      const drop = l.min + (l.max - l.min) * (0.6 * walk + 0.4 * r());
      const wob = (r() - 0.5) * 0.1;
      const x = l.x0 + dx * t + nx * wob;
      const z = l.z0 + dz * t + nz * wob;
      pos.push(x, l.y, z, x, l.y - drop, z);
      nor.push(nx, 0, nz, nx, 0, nz);
      uv.push(t / CURTAIN_TILE, 1, t / CURTAIN_TILE, 1 - drop / CURTAIN_TILE);
      if (i > 0) {
        const a = base + (i - 1) * 2;
        if (s > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

/** Tirai daun lebat dua sisi, cahaya bake per vertex (lihat VLIGHT di layout.ts). */
export function VineCurtain({
  lines,
  color = "#78a64a",
}: {
  lines: CurtainLine[];
  color?: string;
}) {
  const geo = useMemo(() => curtainGeometry(lines), [lines]);
  const maps = useMemo(() => surfaceMaps("foliage", 1, 1, 1), []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial
        {...maps}
        color={color}
        roughness={0.85}
        side={2}
        userData={VLIGHT_FLAT}
      />
    </mesh>
  );
}
