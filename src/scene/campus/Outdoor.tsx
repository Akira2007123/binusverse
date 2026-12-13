"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color, SphereGeometry, Vector3 } from "three";
import { bedZ, DROPOFF, GARDEN, LEAF_GREEN, VLIGHT, WALKWAY } from "./layout";
import { C } from "./palette";
import { FLOOR_H } from "./Building";
import { surfaceMaps } from "./textures";
import { type CurtainLine, rng, type Vine, VineCurtain, vineLine, Vines } from "./vines";

/**
 * Area luar gedung: drop-off dengan kanopi (foto 40, 36), koridor beratap
 * (foto 35, 37, 38), dan taman dengan huruf BINUS (foto 31-34, 41, 49).
 */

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

/** Tirai daun lebat di belakang helai: kanopi drop-off dan dinding tanaman taman. */
const CURTAINS: CurtainLine[] = [
  {
    seed: 11,
    x0: canopy.x0,
    z0: canopy.z1 - 0.06,
    x1: canopy.x1,
    z1: canopy.z1 - 0.06,
    y: canopy.high - 0.08,
    min: 0.4,
    max: 1.2,
  },
  ...[1, 2, 3].flatMap((f) => [
    {
      seed: 20 + f,
      x0: 10.5,
      z0: NORTH_FACADE_Z + 0.55,
      x1: EAST_FACADE_X - 0.55,
      z1: NORTH_FACADE_Z + 0.55,
      y: f * FLOOR_H - 0.1,
      min: 1.0,
      max: 2.6,
    },
    {
      seed: 30 + f,
      x0: EAST_FACADE_X - 0.55,
      z0: NORTH_FACADE_Z + 0.55,
      x1: EAST_FACADE_X - 0.55,
      z1: 13,
      y: f * FLOOR_H - 0.1,
      min: 1.0,
      max: 2.6,
    },
  ]),
];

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

// Semak: tiap rumpun = 3 gumpal daun yang saling tumpang, warna utama rumpun
// dengan sedikit variasi terang-gelap dan kadang satu gumpal hijau (foto 33).
const BUSH_BALLS = GARDEN.bushes.flatMap((b, i) => {
  const r = rng(100 + i);
  return [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2 + r() * 1.2;
    const s = b.r * (0.55 + r() * 0.25);
    // Tiga tingkat terang saja, supaya jumlah material saat bake tetap sedikit.
    const tone = [0.88, 1, 1.12][Math.floor(r() * 3)]!;
    const base = new Color(k === 2 && r() < 0.6 ? LEAF_GREEN : b.c).multiplyScalar(tone);
    return {
      x: b.x + Math.cos(a) * b.r * 0.38,
      z: b.z + Math.sin(a) * b.r * 0.38,
      s,
      h: 0.85 + r() * 0.4,
      color: `#${base.getHexString()}`,
    };
  });
});

/**
 * Gumpal daun: bola halus (normal dirata-rata, tanpa sisi bersegi) dengan
 * tonjolan acak supaya siluetnya tidak bulat. Daunnya datang dari tekstur
 * "foliage" (UV bola, diulang 3 x 1.5 kali), dasar gumpal dipipihkan.
 */
export const BUSH_GEO = (() => {
  const g = new SphereGeometry(1, 14, 9);
  const p = g.getAttribute("position");
  const v = new Vector3();
  const n = (x: number, y: number, z: number) =>
    Math.sin(x * 3.1 + Math.sin(z * 2.3)) * Math.cos(y * 2.7 + x) * 0.5 +
    Math.sin(x * 7.3 + y * 5.1) * Math.sin(z * 6.7 - y * 3.3) * 0.35;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + n(v.x, v.y, v.z) * 0.2;
    v.multiplyScalar(k);
    if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.25;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // Titik kembar di sambungan UV dan kutub: samakan normalnya supaya mulus.
  const nor = g.getAttribute("normal");
  const sum = new Map<string, Vector3>();
  const key = (i: number) =>
    `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) {
    const kk = key(i);
    const acc = sum.get(kk) ?? new Vector3();
    acc.add(v.fromBufferAttribute(nor, i));
    sum.set(kk, acc);
  }
  for (let i = 0; i < p.count; i++) {
    const acc = sum.get(key(i))!;
    v.copy(acc).normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
})();

/**
 * Pita datar mengikuti garis tengah bedeng, dari offset `o0` ke `o1` (meter,
 * arah z). UV dalam meter supaya tekstur kerikil/tanah berukuran sama.
 */
function ribbon(
  x0: number,
  x1: number,
  zc: (x: number) => number,
  o0: number,
  o1: number,
  y: number,
) {
  const n = Math.max(2, Math.ceil((x1 - x0) / 0.25));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const z = zc(x);
    pos.push(x, y, z + o0, x, y, z + o1);
    uv.push(x, -(z + o0), x, -(z + o1));
    if (i < n) {
      const a = i * 2;
      // Urutan segitiga dibalik bila o1 < o0 supaya selalu menghadap atas.
      if (o1 > o0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  return { pos, uv, idx };
}

function disc(cx: number, cz: number, r: number, y: number) {
  const pos: number[] = [cx, y, cz];
  const uv: number[] = [cx, -cz];
  const idx: number[] = [];
  const seg = 28;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const rr = r * (1 + 0.08 * Math.sin(a * 3 + cx));
    pos.push(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr);
    uv.push(cx + Math.cos(a) * rr, -(cz + Math.sin(a) * rr));
    if (i < seg) idx.push(0, i + 2, i + 1);
  }
  return { pos, uv, idx };
}

/**
 * Paving drop-off tanpa bagian yang tertutup jalan, trotoar granit, koridor
 * beratap, dan rumput. Lapisan yang ditumpuk hanya beberapa mm jatuh ke
 * ketinggian yang sama setelah kuantisasi meshopt, lalu saling tembus (jalan
 * tampak hitam dari sebagian sudut pandang). UV sama seperti bidang 42 x 20 lama.
 */
const PAVE = { x0: -16, x1: 26, z0: 12, z1: 32 };
function pavingGeometry() {
  const { road } = DROPOFF;
  const rects: [number, number, number, number][] = [
    [PAVE.x0, PAVE.x1, road.z1, PAVE.z1],
    [PAVE.x0, -10, PAVE.z0, road.z0],
    [-10, WALKWAY.rect.x0, 18.4, road.z0],
    [WALKWAY.rect.x0, WALKWAY.rect.x1, WALKWAY.rect.z1, road.z0],
    [WALKWAY.rect.x1, PAVE.x1, GARDEN.rect.z1, road.z0],
  ];
  const w = PAVE.x1 - PAVE.x0;
  const h = PAVE.z1 - PAVE.z0;
  return mergeFlat(
    rects.map(([x0, x1, z0, z1]) => ({
      pos: [x0, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1],
      uv: [x0, z0, x1, z0, x0, z1, x1, z1].map((v, i) =>
        i % 2 === 0 ? (v - PAVE.x0) / w : (PAVE.z1 - v) / h,
      ),
      idx: [0, 2, 1, 1, 2, 3],
    })),
  );
}

function mergeFlat(parts: { pos: number[]; uv: number[]; idx: number[] }[]) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const p of parts) {
    const base = pos.length / 3;
    pos.push(...p.pos);
    uv.push(...p.uv);
    idx.push(...p.idx.map((i) => i + base));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute(
    "normal",
    new BufferAttribute(
      new Float32Array((pos.length / 3) * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

// Tanah gelap di bawah semak dan kerikil krem di tepi bedeng (foto 33). Beda
// tinggi >= 6 mm dari rumput supaya tidak berkedip setelah kompresi meshopt.
const SOIL_GEO = mergeFlat([
  ...GARDEN.beds.map((b) =>
    ribbon(b.x0 - 0.5, b.x1 + 0.5, (x) => bedZ(b, x), -b.half, b.half, 0.01),
  ),
  ...GARDEN.islands.map(([x, z]) => disc(x, z, 1.3, 0.016)),
]);
const GRAVEL_GEO = mergeFlat(
  GARDEN.beds.map((b) =>
    ribbon(
      b.x0 - 0.5,
      b.x1 + 0.5,
      (x) => bedZ(b, x),
      b.gravel * (b.half - 0.02),
      b.gravel * (b.half + 0.4),
      0.022,
    ),
  ),
);

/**
 * Lantai koridor beratap (foto 35, 37, 38): granit gelap dengan petak
 * tambal-sulam abu terang, abu sedang, dan krem. Tetap sama tiap kunjungan.
 */
const WALK_PATCHES = (() => {
  const r = rng(5150);
  const w = WALKWAY.rect;
  const cols = ["#b9bdc1", "#8f9499", "#c9c0b0", "#a7abb0"];
  const out: { x: number; z: number; w: number; d: number; c: string }[] = [];
  for (let z = w.z0 + 0.2; z < w.z1 - 0.3;) {
    const d = 0.45 + r() * 0.9;
    let x = w.x0 + 0.05;
    while (x < w.x1 - 0.3) {
      const len = Math.min(w.x1 - 0.05 - x, 0.8 + r() * 2.2);
      if (r() < 0.6) {
        out.push({
          x: x + len / 2,
          z: z + d / 2,
          w: len - 0.02,
          d: d - 0.02,
          c: cols[Math.floor(r() * cols.length)]!,
        });
      }
      x += len;
    }
    z += d;
  }
  return out;
})();

/** Daun palem dalam pot (foto 37, 38): tangkai miring ke luar, daun lonjong. */
const PALM_FRONDS = Array.from({ length: 9 }, (_, k) => {
  const a = (k / 9) * Math.PI * 2 + (k % 2) * 0.3;
  const tilt = 0.55 + (k % 3) * 0.18;
  return { a, tilt, len: 0.75 + (k % 4) * 0.12 };
});

export function Outdoor({ shadows }: { shadows: boolean }) {
  const pavingTex = useMemo(
    () => surfaceMaps("paving", PAVE.x1 - PAVE.x0, PAVE.z1 - PAVE.z0, 1.6),
    [],
  );
  const pavingGeo = useMemo(() => pavingGeometry(), []);
  const grassTex = useMemo(
    () => surfaceMaps("grass", GARDEN.rect.x1 - GARDEN.rect.x0, GARDEN.rect.z1 - GARDEN.rect.z0, 3),
    [],
  );
  const walkTex = useMemo(
    () =>
      surfaceMaps(
        "granite",
        WALKWAY.rect.x1 - WALKWAY.rect.x0,
        WALKWAY.rect.z1 - WALKWAY.rect.z0,
        1.2,
      ),
    [],
  );
  const leafTex = useMemo(() => surfaceMaps("foliage", 3, 1.5, 1), []);
  const gravelTex = useMemo(() => surfaceMaps("gravel", 1, 1, 0.8), []);
  const soilTex = useMemo(() => surfaceMaps("gravel", 1, 1, 0.5), []);
  const slope = Math.atan2(canopy.high - canopy.low, canopy.z1 - canopy.z0);
  const canopyDepth = Math.hypot(canopy.high - canopy.low, canopy.z1 - canopy.z0);
  const w = WALKWAY.rect;
  const g = GARDEN.rect;

  return (
    <group>
      {/* Drop-off: paving, jalan aspal, marka */}
      <mesh geometry={pavingGeo} position-y={0.002} receiveShadow={shadows}>
        <meshStandardMaterial {...pavingTex} roughness={0.85} />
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
      {/* Kolom miring di sudut pintu masuk (foto b17) */}
      <mesh
        position={[DROPOFF.slant.x, DROPOFF.slant.h / 2 - 0.2, DROPOFF.slant.z]}
        rotation-x={DROPOFF.slant.tilt}
        castShadow={shadows}
      >
        <boxGeometry args={[0.7, DROPOFF.slant.h, 1.3]} />
        <meshStandardMaterial color="#8d9196" roughness={0.6} metalness={0.2} />
      </mesh>
      {DROPOFF.cones.map((c) => (
        <mesh key={c.x} position={[c.x, 0.3, c.z]}>
          <coneGeometry args={[0.18, 0.6, 12]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
      ))}
      {/* Koridor beratap: granit bergaris, atap datar gelap, pilar ramping */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[(w.x0 + w.x1) / 2, 0.004, (w.z0 + w.z1) / 2]}
        receiveShadow={shadows}
      >
        <planeGeometry args={[w.x1 - w.x0, w.z1 - w.z0]} />
        <meshStandardMaterial {...walkTex} roughness={0.35} envMapIntensity={0.6} />
      </mesh>
      {WALK_PATCHES.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, 0.01, p.z]}>
          <planeGeometry args={[p.w, p.d]} />
          <meshStandardMaterial color={p.c} roughness={0.3} userData={VLIGHT} />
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
          emissiveIntensity={1.6}
          toneMapped={false}
        />
        {Array.from({ length: 12 }, (_, i) => (
          <Instance
            key={i}
            position={[(w.x0 + w.x1) / 2, WALKWAY.roofY - 0.02, w.z0 + 1 + i * 2.3]}
          />
        ))}
      </Instances>
      {/* Palem dalam pot besar di depan kaca (foto 37, 38) */}
      {WALKWAY.pots.map((p, pi) => (
        <group key={p.z} position={[p.x, 0, p.z]} rotation-y={pi * 0.9}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.3, 0.24, 0.6, 20]} />
            <meshStandardMaterial color="#3a3d42" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.59, 0]}>
            <cylinderGeometry args={[0.27, 0.27, 0.02, 20]} />
            <meshStandardMaterial color="#4a3b2e" roughness={1} />
          </mesh>
          {PALM_FRONDS.map((f, k) => (
            <group key={k} position={[0, 0.6, 0]} rotation-y={f.a}>
              <group rotation-z={-f.tilt}>
                <mesh position={[0, f.len * 0.5, 0]}>
                  <cylinderGeometry args={[0.012, 0.016, f.len, 5]} />
                  <meshStandardMaterial color="#6f8f3a" roughness={0.8} />
                </mesh>
                <group position={[0, f.len, 0]} rotation-z={-0.7}>
                  <mesh position={[0, 0.4, 0]} scale={[0.1, 0.42, 0.025]}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshStandardMaterial {...leafTex} color={LEAF_GREEN} roughness={0.8} />
                  </mesh>
                </group>
              </group>
            </group>
          ))}
        </group>
      ))}
      {/* Mesin minuman merah-biru (foto 38) */}
      <group position={[WALKWAY.vending.x, 0, WALKWAY.vending.z]} rotation-y={Math.PI / 2}>
        <mesh position={[0, 0.925, 0]} castShadow={shadows}>
          <boxGeometry args={[0.9, 1.85, 0.75]} />
          <meshStandardMaterial color="#c8202f" roughness={0.4} />
        </mesh>
        <mesh position={[-0.12, 1.15, 0.378]}>
          <planeGeometry args={[0.56, 1.2]} />
          <meshStandardMaterial
            color="#1b3f8f"
            emissive="#3d7be0"
            emissiveIntensity={0.6}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0.32, 1.1, 0.38]}>
          <boxGeometry args={[0.14, 0.5, 0.01]} />
          <meshStandardMaterial color="#e9ecef" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.3, 0.38]}>
          <boxGeometry args={[0.6, 0.16, 0.01]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.4} />
        </mesh>
      </group>
      {/* Bangku logam menghadap taman (foto 35) */}
      {WALKWAY.benches.map((b) => (
        <group key={b.z} position={[b.x, 0, b.z]} rotation-y={Math.PI / 2}>
          {[-0.14, 0, 0.14].map((dz) => (
            <mesh key={dz} position={[0, 0.45, dz]}>
              <boxGeometry args={[1.6, 0.03, 0.1]} />
              <meshStandardMaterial color="#8d9399" metalness={0.6} roughness={0.35} />
            </mesh>
          ))}
          {[-0.12, 0.02].map((dy) => (
            <mesh key={dy} position={[0, 0.65 + dy * 2, -0.22]} rotation-x={-0.15}>
              <boxGeometry args={[1.6, 0.03, 0.09]} />
              <meshStandardMaterial color="#8d9399" metalness={0.6} roughness={0.35} />
            </mesh>
          ))}
          {[-0.7, 0.7].map((dx) => (
            <mesh key={dx} position={[dx, 0.33, -0.04]}>
              <boxGeometry args={[0.04, 0.66, 0.42]} />
              <meshStandardMaterial color="#3a3d42" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Taman: rumput, batu pijakan, semak bunga, huruf BINUS */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[(g.x0 + g.x1) / 2, 0.003, (g.z0 + g.z1) / 2]}
        receiveShadow={shadows}
      >
        <planeGeometry args={[g.x1 - g.x0, g.z1 - g.z0]} />
        <meshStandardMaterial {...grassTex} roughness={0.95} />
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
      <mesh geometry={SOIL_GEO} receiveShadow={shadows}>
        <meshStandardMaterial {...soilTex} color="#5b4a3a" roughness={1} />
      </mesh>
      <mesh geometry={GRAVEL_GEO} receiveShadow={shadows}>
        <meshStandardMaterial {...gravelTex} color="#dccbb0" roughness={0.9} />
      </mesh>
      <Instances limit={BUSH_BALLS.length} geometry={BUSH_GEO}>
        <meshStandardMaterial {...leafTex} roughness={0.8} />
        {BUSH_BALLS.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.s * b.h * 0.42, b.z]}
            scale={[b.s, b.s * b.h, b.s]}
            rotation-y={i * 1.7}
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
      <VineCurtain lines={CURTAINS} />
      <Vines items={VINES} />
    </group>
  );
}
