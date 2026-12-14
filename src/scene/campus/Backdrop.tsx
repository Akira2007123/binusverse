"use client";

import { Instance, Instances } from "@react-three/drei";
import { DROPOFF, VLIGHT } from "./layout";
import { rng } from "./vines";

/**
 * Gedung abu panjang di seberang parkir (foto 36): kotak abu terang dengan
 * pita-pita putih mendatar yang putus-putus dan bergeser tiap baris, lantai
 * dasar kaca gelap dengan pintu, lis atap putih. Hanya muka utara (menghadap
 * kampus) yang diberi detail.
 */

const B = DROPOFF.backdrop;
const FACE = B.z0 - 0.03;

const DASHES = (() => {
  const r = rng(3636);
  const out: { x: number; y: number; w: number }[] = [];
  for (let y = 3.0; y < B.h - 0.8; y += 0.62) {
    let x = B.x0 + 0.5 + r() * 2;
    while (x < B.x1 - 1) {
      const w = Math.min(1.4 + r() * 4.5, B.x1 - 0.5 - x);
      if (w > 0.6 && r() > 0.18) out.push({ x: x + w / 2, y, w });
      x += w + 0.4 + r() * 1.6;
    }
  }
  return out;
})();

export function Backdrop() {
  const w = B.x1 - B.x0;
  const cx = (B.x0 + B.x1) / 2;
  return (
    <group>
      <mesh position={[cx, B.h / 2, (B.z0 + B.z1) / 2]}>
        <boxGeometry args={[w, B.h, B.z1 - B.z0]} />
        <meshStandardMaterial color="#b4b8bc" roughness={0.85} />
      </mesh>
      {/* Lantai dasar kaca gelap dan lis putih di atasnya */}
      <mesh position={[cx, 1.3, FACE - 0.01]}>
        <boxGeometry args={[w - 0.4, 2.6, 0.04]} />
        <meshStandardMaterial color="#2d343b" roughness={0.15} metalness={0.3} />
      </mesh>
      <mesh position={[cx, 2.7, FACE - 0.12]} userData={VLIGHT}>
        <boxGeometry args={[w, 0.25, 0.3]} />
        <meshStandardMaterial color="#e9e9e5" roughness={0.7} />
      </mesh>
      <mesh position={[cx, B.h + 0.15, FACE - 0.1]} userData={VLIGHT}>
        <boxGeometry args={[w + 0.3, 0.3, 0.3]} />
        <meshStandardMaterial color="#e9e9e5" roughness={0.7} />
      </mesh>
      {/* Pita putih mendatar putus-putus (foto 36) */}
      <Instances limit={DASHES.length}>
        <boxGeometry args={[1, 0.2, 0.05]} />
        <meshStandardMaterial color="#f2f2ef" roughness={0.6} />
        {DASHES.map((d, i) => (
          <Instance key={i} position={[d.x, d.y, FACE - 0.03]} scale={[d.w, 1, 1]} />
        ))}
      </Instances>
    </group>
  );
}
