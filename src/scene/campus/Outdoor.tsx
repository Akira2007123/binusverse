"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { DROPOFF, GARDEN, WALKWAY } from "./layout";
import { C } from "./palette";
import { FLOOR_H } from "./Building";
import { surface } from "./textures";

/**
 * Area luar gedung: drop-off dengan kanopi (foto 40, 36), koridor beratap
 * (foto 35, 37, 38), dan taman dengan huruf BINUS (foto 31-34, 41, 49).
 */

/** Acak tetap (seeded), supaya tanaman selalu sama di setiap kunjungan. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

type Vine = { x: number; y: number; z: number; len: number; shade: string };
const VINE_SHADES = ["#4f8a32", "#6aa53d", "#3d7428", "#86b94b"];

/** Tanaman gantung sepanjang garis (x0,z0)-(x1,z1) di ketinggian y. */
function vineLine(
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

const { canopy } = DROPOFF;
const LIGHT_CANOPY = "#8a8f95";
const NORTH_FACADE_Z = GARDEN.rect.z0 - 0.2;
const EAST_FACADE_X = GARDEN.rect.x1 + 0.2;

const VINES: Vine[] = [
  // Pinggir kanopi drop-off
  ...vineLine(11, canopy.x0, canopy.z1, canopy.x1, canopy.z1, canopy.high - 0.1, 0.22, 0.6, 1.6),
  // Dinding tanaman di gedung utara dan timur taman, tiap lantai
  ...[1, 2, 3].flatMap((f) => [
    ...vineLine(
      20 + f,
      10.5,
      NORTH_FACADE_Z + 0.5,
      EAST_FACADE_X,
      NORTH_FACADE_Z + 0.5,
      f * FLOOR_H,
      0.25,
      1.4,
      3.2,
    ),
    ...vineLine(
      30 + f,
      EAST_FACADE_X - 0.5,
      NORTH_FACADE_Z,
      EAST_FACADE_X - 0.5,
      13,
      f * FLOOR_H,
      0.25,
      1.4,
      3.2,
    ),
  ]),
];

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

export { vineLine, type Vine };

// Huruf BINUS dari kotak 3x5 (foto 32, 33): baris atas ke bawah, kolom kiri ke kanan.
const GLYPHS: Record<string, string[]> = {
  B: ["##.", "#.#", "##.", "#.#", "##."],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  N: ["#.#", "###", "###", "###", "#.#"],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  S: ["###", "#..", "###", "..#", "###"],
};
const LETTER_COLORS = ["#1d6fd1", "#f7941d", "#2fae4a", "#e5397a", "#8b3fd1"];

type Block = { y: number; z: number; color: string };
const CELL = GARDEN.letters.h / 5;
const LETTER_BLOCKS: Block[] = "BINUS".split("").flatMap((ch, li) => {
  const rows = GLYPHS[ch] ?? [];
  const color = LETTER_COLORS[li] ?? "#ffffff";
  const z0 = GARDEN.letters.z - 2.5 * (3 * CELL + 0.3) + li * (3 * CELL + 0.3);
  return rows.flatMap((row, ri) =>
    row
      .split("")
      .flatMap((cell, ci) =>
        cell === "#" ? [{ y: 0.35 + (4 - ri) * CELL + CELL / 2, z: z0 + ci * CELL, color }] : [],
      ),
  );
});

// Batu pijakan di rumput, dari koridor beratap ke huruf BINUS.
const STONES: { x: number; z: number }[] = [];
for (let x = 15.2; x < GARDEN.letters.x - 1.2; x += 0.85) STONES.push({ x, z: GARDEN.letters.z });

// Semak: tiap semak = 3 bola dengan warna dari data taman.
const BUSH_BALLS = GARDEN.bushes.flatMap((b, i) => {
  const r = rng(100 + i);
  return [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2 + r();
    const s = b.r * (0.6 + r() * 0.3);
    return {
      x: b.x + Math.cos(a) * b.r * 0.4,
      z: b.z + Math.sin(a) * b.r * 0.4,
      s,
      color: k === 2 ? "#4e8f3a" : b.c,
    };
  });
});

const TREES: [number, number][] = [
  [24, 15],
  [24, 21],
  [-13, 29],
  [-4, 30],
  [6, 30],
  [16, 29],
  [24, 27],
];

function Car({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[1.8, 0.7, 4.3]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.2, 0.2]}>
        <boxGeometry args={[1.6, 0.55, 2.3]} />
        <meshStandardMaterial color="#1f2730" metalness={0.5} roughness={0.15} />
      </mesh>
      {[-0.8, 0.8].flatMap((wx) =>
        [-1.35, 1.35].map((wz) => (
          <mesh key={`${wx}:${wz}`} position={[wx, 0.33, wz]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.33, 0.33, 0.25, 14]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Outdoor({ shadows }: { shadows: boolean }) {
  const pavingTex = useMemo(() => surface("paving", 42, 20, 1.6), []);
  const grassTex = useMemo(
    () => surface("grass", GARDEN.rect.x1 - GARDEN.rect.x0, GARDEN.rect.z1 - GARDEN.rect.z0, 3),
    [],
  );
  const walkTex = useMemo(
    () =>
      surface("granite", WALKWAY.rect.x1 - WALKWAY.rect.x0, WALKWAY.rect.z1 - WALKWAY.rect.z0, 1.2),
    [],
  );
  const slope = Math.atan2(canopy.high - canopy.low, canopy.z1 - canopy.z0);
  const canopyDepth = Math.hypot(canopy.high - canopy.low, canopy.z1 - canopy.z0);
  const w = WALKWAY.rect;
  const g = GARDEN.rect;

  return (
    <group>
      {/* Drop-off: paving, jalan aspal, marka */}
      <mesh rotation-x={-Math.PI / 2} position={[5, 0.002, 22]} receiveShadow={shadows}>
        <planeGeometry args={[42, 20]} />
        <meshStandardMaterial map={pavingTex} roughness={0.85} />
      </mesh>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[5, 0.006, (DROPOFF.road.z0 + DROPOFF.road.z1) / 2]}
      >
        <planeGeometry args={[42, DROPOFF.road.z1 - DROPOFF.road.z0]} />
        <meshStandardMaterial color="#55595f" roughness={0.9} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-14 + i * 3.6, 0.01, 21]}>
          <planeGeometry args={[1.8, 0.14]} />
          <meshStandardMaterial color="#f1f1ee" />
        </mesh>
      ))}
      {/* Trotoar granit di bawah kanopi */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 15.2]} receiveShadow={shadows}>
        <planeGeometry args={[20, 6.4]} />
        <meshStandardMaterial color="#5b5f66" roughness={0.4} />
      </mesh>
      {/* Kanopi miring dengan tiang ramping */}
      <mesh
        position={[0, (canopy.low + canopy.high) / 2, (canopy.z0 + canopy.z1) / 2]}
        rotation-x={-slope}
        castShadow={shadows}
      >
        <boxGeometry args={[canopy.x1 - canopy.x0, 0.25, canopyDepth]} />
        <meshStandardMaterial color={LIGHT_CANOPY} roughness={0.7} />
      </mesh>
      {DROPOFF.canopyPosts.map((p) => (
        <mesh key={p.x} position={[p.x, canopy.high / 2, p.z]} castShadow={shadows}>
          <cylinderGeometry args={[0.1, 0.1, canopy.high, 10]} />
          <meshStandardMaterial color="#d8dadc" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {DROPOFF.cars.map((c) => (
        <Car key={c.x} {...c} />
      ))}
      {DROPOFF.cones.map((c) => (
        <mesh key={c.x} position={[c.x, 0.3, c.z]}>
          <coneGeometry args={[0.18, 0.6, 12]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
      ))}
      {TREES.map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]}>
          <mesh position={[0, 1.6, 0]} castShadow={shadows}>
            <cylinderGeometry args={[0.14, 0.2, 3.2, 8]} />
            <meshStandardMaterial color="#6b4f35" />
          </mesh>
          <mesh position={[0, 4, 0]} castShadow={shadows}>
            <icosahedronGeometry args={[1.7, 3]} />
            <meshStandardMaterial color="#3f7f36" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Koridor beratap: granit bergaris, atap datar gelap, pilar ramping */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[(w.x0 + w.x1) / 2, 0.004, (w.z0 + w.z1) / 2]}
        receiveShadow={shadows}
      >
        <planeGeometry args={[w.x1 - w.x0, w.z1 - w.z0]} />
        <meshStandardMaterial map={walkTex} roughness={0.35} envMapIntensity={0.6} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={i}
          rotation-x={-Math.PI / 2}
          position={[(w.x0 + w.x1) / 2 + (i % 2 ? 0.6 : -0.6), 0.008, w.z0 + 1 + i * 2]}
        >
          <planeGeometry args={[2.6, 0.35]} />
          <meshStandardMaterial color={C.graniteLight} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[(w.x0 + w.x1) / 2 + 0.15, WALKWAY.roofY + 0.15, (w.z0 + w.z1) / 2]}>
        <boxGeometry args={[w.x1 - w.x0 + 0.3, 0.3, w.z1 - w.z0]} />
        <meshStandardMaterial color="#2d3036" roughness={0.8} />
      </mesh>
      <Instances limit={WALKWAY.posts.length}>
        <cylinderGeometry args={[0.09, 0.09, WALKWAY.roofY, 10]} />
        <meshStandardMaterial color="#9ea3a9" metalness={0.5} roughness={0.4} />
        {WALKWAY.posts.map((p) => (
          <Instance key={p.z} position={[p.x, WALKWAY.roofY / 2, p.z]} />
        ))}
      </Instances>
      <Instances limit={12}>
        <cylinderGeometry args={[0.12, 0.12, 0.04, 12]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff4dc"
          emissiveIntensity={1.4}
          toneMapped={false}
        />
        {Array.from({ length: 12 }, (_, i) => (
          <Instance
            key={i}
            position={[(w.x0 + w.x1) / 2, WALKWAY.roofY - 0.02, w.z0 + 1 + i * 2.3]}
          />
        ))}
      </Instances>
      {WALKWAY.pots.map((p) => (
        <group key={p.z} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.3, 0.24, 0.6, 14]} />
            <meshStandardMaterial color="#3a3d42" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1, 0]}>
            <icosahedronGeometry args={[0.5, 3]} />
            <meshStandardMaterial color="#4e8f3a" />
          </mesh>
        </group>
      ))}

      {/* Taman: rumput, batu pijakan, semak bunga, huruf BINUS */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[(g.x0 + g.x1) / 2, 0.003, (g.z0 + g.z1) / 2]}
        receiveShadow={shadows}
      >
        <planeGeometry args={[g.x1 - g.x0, g.z1 - g.z0]} />
        <meshStandardMaterial map={grassTex} roughness={0.95} />
      </mesh>
      <Instances limit={STONES.length}>
        <boxGeometry args={[0.5, 0.05, 1.1]} />
        <meshStandardMaterial color="#cfc6b5" roughness={0.9} />
        {STONES.map((s) => (
          <Instance key={s.x} position={[s.x, 0.025, s.z]} />
        ))}
      </Instances>
      <mesh position={[15, 0.03, GARDEN.letters.z]}>
        <cylinderGeometry args={[0.7, 0.7, 0.05, 24]} />
        <meshStandardMaterial color="#d6cdbc" roughness={0.9} />
      </mesh>
      <Instances limit={BUSH_BALLS.length}>
        <icosahedronGeometry args={[1, 3]} />
        <meshStandardMaterial roughness={0.95} />
        {BUSH_BALLS.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.s * 0.55, b.z]}
            scale={[b.s, b.s * 0.75, b.s]}
            color={b.color}
          />
        ))}
      </Instances>
      {/* Alas dan huruf BINUS berwarna */}
      <mesh position={[GARDEN.letters.x, 0.17, GARDEN.letters.z]} castShadow={shadows}>
        <boxGeometry args={[1.2, 0.35, 8]} />
        <meshStandardMaterial color="#8e9297" roughness={0.8} />
      </mesh>
      <Instances limit={LETTER_BLOCKS.length}>
        <boxGeometry args={[0.4, CELL, CELL]} />
        <meshStandardMaterial roughness={0.4} />
        {LETTER_BLOCKS.map((b, i) => (
          <Instance key={i} position={[GARDEN.letters.x, b.y, b.z]} color={b.color} />
        ))}
      </Instances>
      {/* Lis lantai gedung hijau di utara dan timur taman */}
      {[1, 2, 3].map((f) => (
        <group key={f}>
          <mesh position={[(10 + EAST_FACADE_X) / 2, f * FLOOR_H, NORTH_FACADE_Z + 0.3]}>
            <boxGeometry args={[EAST_FACADE_X - 10, 0.25, 0.9]} />
            <meshStandardMaterial color="#f1f1ee" />
          </mesh>
          <mesh position={[EAST_FACADE_X - 0.3, f * FLOOR_H, (NORTH_FACADE_Z + 14) / 2]}>
            <boxGeometry args={[0.9, 0.25, 14 - NORTH_FACADE_Z]} />
            <meshStandardMaterial color="#f1f1ee" />
          </mesh>
        </group>
      ))}
      {/* Jendela gelap lantai dasar */}
      <mesh position={[(10 + EAST_FACADE_X) / 2, 1.6, NORTH_FACADE_Z + 0.05]}>
        <planeGeometry args={[EAST_FACADE_X - 12, 2.6]} />
        <meshStandardMaterial color="#2f3a45" roughness={0.1} metalness={0.3} />
      </mesh>
      <Vines items={VINES} />
    </group>
  );
}
