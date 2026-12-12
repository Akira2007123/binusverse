"use client";

import { Instance, Instances } from "@react-three/drei";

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
  for (let t = 0; t < len; t += step / 2) {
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
      <boxGeometry args={[0.07, 1, 0.03]} />
      <meshStandardMaterial roughness={0.8} />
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
