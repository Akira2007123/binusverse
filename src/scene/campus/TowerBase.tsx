"use client";

import { useMemo } from "react";
import { Instance, Instances } from "@react-three/drei";
import { BufferAttribute, BufferGeometry } from "three";
import { FLOOR_H } from "./Building";
import { COURTYARD, TOWER_BASE as B, VLIGHT } from "./layout";
import { C } from "./palette";
import { CONCRETE_TILE, concreteTexture, posterTexture, signTexture } from "./textures";
import { dashCluster } from "./TowerFacade";
import { type CurtainLine, rng, VineCurtain } from "./vines";

/**
 * Kaki gedung tertinggi (foto 67-70, ari 2026-12-14). Plaza beton retak
 * dengan bolar kubus dan planter, muka timur dua lantai (kaca bertirai gulung
 * krem, lorong setinggi dua lantai ke pintu kaca bermezanin, kaca gelap
 * berpanel putih), balkon bertanaman di atas lorong, tirai tanaman rambat di
 * sudut tenggara, pintu kayu dan kaca bertirai abu di bawah blok balkon
 * selatan, serta isi aula pajang di dalam menara (lemari kayu, rak kisi hitam).
 * Semak dan pohon plaza ada di SiteDetails, ruang aulanya di CampusModel.
 */

const T = COURTYARD.tower;
const F = FLOOR_H;
const P = B.podium;
const EX = T.x1;
const WHITE = "#ecebe7";
const FRAME = "#e2e3e1";
const SILVER = "#a7abb0";
const DARK_GLASS = "#2a333c";
const CONCRETE = "#9e9d98";

type Bounds = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

const mid = (b: Bounds) =>
  [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2] as [number, number, number];
const size = (b: Bounds) => [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0] as [number, number, number];

function Block({
  b,
  color,
  roughness = 0.8,
  metalness = 0,
  vlight,
}: {
  b: Bounds;
  color: string;
  roughness?: number;
  metalness?: number;
  vlight?: boolean;
}) {
  return (
    <mesh position={mid(b)} userData={vlight ? VLIGHT : undefined}>
      <boxGeometry args={size(b)} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

/** Banyak kotak sewarna dalam satu draw call. */
function BoxSet({
  items,
  color,
  roughness = 0.6,
  metalness = 0,
  vlight,
}: {
  items: Bounds[];
  color: string;
  roughness?: number;
  metalness?: number;
  vlight?: boolean;
}) {
  return (
    <Instances limit={items.length}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        userData={vlight ? VLIGHT : undefined}
      />
      {items.map((b, i) => (
        <Instance key={i} position={mid(b)} scale={size(b)} />
      ))}
    </Instances>
  );
}

/** Kaca bening (runtime memberinya pantulan) menghadap +x atau +z. */
function GlassPane({ b, facing }: { b: Bounds; facing: "x" | "z" }) {
  const w = facing === "x" ? b.z1 - b.z0 : b.x1 - b.x0;
  return (
    <mesh position={mid(b)} rotation-y={facing === "x" ? Math.PI / 2 : 0}>
      <planeGeometry args={[w, b.y1 - b.y0]} />
      <meshStandardMaterial color={C.glass} transparent opacity={0.28} roughness={0.05} />
    </mesh>
  );
}

/** Lampu downlight bulat (bake: lampu, hanya memancar ke bawah). */
function Downlights({
  at,
  r,
  intensity,
}: {
  at: [number, number, number][];
  r: number;
  intensity: number;
}) {
  return (
    <Instances limit={at.length}>
      <cylinderGeometry args={[r, r, 0.02, 20]} />
      <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={intensity} />
      {at.map((p, i) => (
        <Instance key={i} position={p} />
      ))}
    </Instances>
  );
}

// ------------------------------------------------------------------ plaza

/** Bidang datar gabungan dengan UV dunia (ubin beton CONCRETE_TILE m). */
function flatGeometry(rects: readonly (readonly [number, number, number, number])[], tile: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const [x0, x1, z0, z1] of rects) {
    const base = pos.length / 3;
    pos.push(x0, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1);
    uv.push(
      x0 / tile,
      -z0 / tile,
      x1 / tile,
      -z0 / tile,
      x0 / tile,
      -z1 / tile,
      x1 / tile,
      -z1 / tile,
    );
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute(
    "normal",
    new BufferAttribute(
      new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

const CURBS: Bounds[] = [
  { x0: 76, x1: 76.2, y0: 0, y1: 0.12, z0: -18.2, z1: 30.2 },
  { x0: 44, x1: 76, y0: 0, y1: 0.12, z0: 30, z1: 30.2 },
  { x0: 44, x1: 76, y0: 0, y1: 0.12, z0: -18.2, z1: -18 },
  { x0: 26, x1: 44, y0: 0, y1: 0.12, z0: 24.1, z1: 24.25 },
];

/** Dinding planter beton setinggi 0,6 m. */
function planterWalls(p: { x0: number; x1: number; z0: number; z1: number }): Bounds[] {
  const t = 0.15;
  const h = 0.6;
  return [
    { x0: p.x0, x1: p.x1, y0: 0, y1: h, z0: p.z0, z1: p.z0 + t },
    { x0: p.x0, x1: p.x1, y0: 0, y1: h, z0: p.z1 - t, z1: p.z1 },
    { x0: p.x0, x1: p.x0 + t, y0: 0, y1: h, z0: p.z0 + t, z1: p.z1 - t },
    { x0: p.x1 - t, x1: p.x1, y0: 0, y1: h, z0: p.z0 + t, z1: p.z1 - t },
  ];
}

// ------------------------------------------------------------------ muka timur

const BL = B.blinds;
const BL_BAYS = 6;
const blWidth = (BL.z1 - BL.z0) / BL_BAYS;
/** Tirai gulung krem per bidang kaca, ujung bawahnya tidak rata (foto 67). */
const BLINDS: Bounds[] = (() => {
  const r = rng(6501);
  const out: Bounds[] = [];
  for (let s = 0; s < 2; s++)
    for (let k = 0; k < BL_BAYS; k++) {
      const top = (s + 1) * F - 0.2;
      const bottom = s * F + 0.2 + (r() < 0.6 ? r() * 0.3 : 0.6 + r() * 0.9);
      out.push({
        x0: EX - 0.32,
        x1: EX - 0.3,
        y0: bottom,
        y1: top,
        z0: BL.z0 + k * blWidth + 0.06,
        z1: BL.z0 + (k + 1) * blWidth - 0.06,
      });
    }
  return out;
})();

const LG = B.lowGlass;
const PS = B.passage;
const D = B.doors;
const M = B.mezz;

/** Rangka putih dinding kaca timur: tiang, ambang, dan pelat lantai. */
const EAST_FRAMES: Bounds[] = [
  ...Array.from({ length: BL_BAYS + 1 }, (_, k) => ({
    x0: EX - 0.12,
    x1: EX,
    y0: 0,
    y1: P,
    z0: BL.z0 + k * blWidth - (k === 0 ? 0 : 0.04),
    z1: BL.z0 + k * blWidth + (k === BL_BAYS ? 0 : 0.04),
  })),
  ...[0.05, 2.75, F + 2.6, P - 0.05].map((y) => ({
    x0: EX - 0.12,
    x1: EX,
    y0: y - 0.04,
    y1: y + 0.04,
    z0: BL.z0,
    z1: BL.z1,
  })),
  ...[0, 1, 2, 3].map((k) => {
    const z = LG.z0 + (k * (LG.z1 - LG.z0)) / 3;
    return { x0: EX - 0.12, x1: EX, y0: 0, y1: LG.h, z0: z - 0.04, z1: z + 0.04 };
  }),
  { x0: EX - 0.12, x1: EX, y0: 0, y1: 0.1, z0: LG.z0, z1: LG.z1 },
];

/** Garis gelap putus-putus di panel putih (sama seperti foto 62), sepanjang z. */
const EAST_DASHES = [
  ...dashCluster(6510, LG.z0 + 0.4, LG.z1 - 0.3, 5.5),
  ...dashCluster(6511, BL.z0 + 0.6, BL.z1 - 0.8, P + 1.8),
  ...dashCluster(6512, BL.z0 + 1.2, BL.z1 - 0.4, P + F + 1.8),
  ...dashCluster(6513, LG.z0 + 0.6, LG.z1 - 0.4, P + 1.8),
  ...dashCluster(6514, LG.z0 + 0.3, LG.z1 - 0.6, P + F + 1.8),
];

/** Konsol beton kotak yang menonjol di bawah panel putih (foto 67, 68). */
const BRACKETS: Bounds[] = [
  { z: 6.8, y: 3.95 },
  { z: 9.2, y: 3.95 },
  { z: -6.6, y: P + 0.25 },
  { z: -3.0, y: P + 0.45 },
  { z: 0.4, y: P + 0.25 },
  { z: 7.6, y: P + 0.3 },
  { z: -5.0, y: P + F + 0.3 },
  { z: -1.2, y: P + F + 0.5 },
  { z: 8.8, y: P + F + 0.3 },
].map((k) => ({ x0: EX, x1: EX + 0.5, y0: k.y, y1: k.y + 0.42, z0: k.z - 0.28, z1: k.z + 0.28 }));

/** Balkon bertanaman di atas lorong (foto 67): pelat, jeruji putih, pot. */
const BALC_LEVELS = [P, P + F];
const BALC_X1 = EX + 1.5;
const BZ0 = PS.z0 - 0.2;
const BZ1 = PS.z1 + 0.2;
const BALUSTERS: Bounds[] = BALC_LEVELS.flatMap((y) => {
  const out: Bounds[] = [];
  for (let z = BZ0 + 0.08; z < BZ1 - 0.04; z += 0.13)
    out.push({
      x0: BALC_X1 - 0.08,
      x1: BALC_X1 - 0.04,
      y0: y,
      y1: y + 1.0,
      z0: z - 0.02,
      z1: z + 0.02,
    });
  for (let x = EX + 0.1; x < BALC_X1 - 0.1; x += 0.13)
    for (const z of [BZ0 + 0.06, BZ1 - 0.06])
      out.push({ x0: x - 0.02, x1: x + 0.02, y0: y, y1: y + 1.0, z0: z - 0.02, z1: z + 0.02 });
  return out;
});
const RAILS: Bounds[] = BALC_LEVELS.flatMap((y) => [
  { x0: BALC_X1 - 0.1, x1: BALC_X1 - 0.02, y0: y + 1.0, y1: y + 1.06, z0: BZ0, z1: BZ1 },
  { x0: EX, x1: BALC_X1, y0: y + 1.0, y1: y + 1.06, z0: BZ0, z1: BZ0 + 0.08 },
  { x0: EX, x1: BALC_X1, y0: y + 1.0, y1: y + 1.06, z0: BZ1 - 0.08, z1: BZ1 },
]);

// ------------------------------------------------------------------ lorong dan pintu kaca

/** Rangka perak pintu kaca aula (foto 70). */
const STORE_FRAMES: Bounds[] = [
  ...[PS.z0 + 0.04, D.z0, D.z1, PS.z1 - 0.04].map((z) => ({
    x0: PS.x0 - 0.04,
    x1: PS.x0 + 0.06,
    y0: 0,
    y1: D.top,
    z0: z - 0.035,
    z1: z + 0.035,
  })),
  ...[D.h, D.top - 0.04].map((y) => ({
    x0: PS.x0 - 0.04,
    x1: PS.x0 + 0.06,
    y0: y - 0.035,
    y1: y + 0.035,
    z0: PS.z0,
    z1: PS.z1,
  })),
  { x0: PS.x0 - 0.04, x1: PS.x0 + 0.06, y0: 0, y1: 0.06, z0: PS.z0, z1: D.z0 },
  { x0: PS.x0 - 0.04, x1: PS.x0 + 0.06, y0: 0, y1: 0.06, z0: D.z1, z1: PS.z1 },
  // Dua daun pintu terbuka ke dalam aula: rangka tepi dan gagang panjang
  ...[D.z0 + 0.05, D.z1 - 0.05].flatMap((z) => {
    const inward = z < (D.z0 + D.z1) / 2 ? 1 : -1;
    return [
      { x0: PS.x0 - 0.9, x1: PS.x0 - 0.84, y0: 0, y1: D.h - 0.05, z0: z - 0.03, z1: z + 0.03 },
      { x0: PS.x0 - 0.9, x1: PS.x0, y0: D.h - 0.11, y1: D.h - 0.05, z0: z - 0.03, z1: z + 0.03 },
      { x0: PS.x0 - 0.9, x1: PS.x0, y0: 0.02, y1: 0.08, z0: z - 0.03, z1: z + 0.03 },
      {
        x0: PS.x0 - 0.8,
        x1: PS.x0 - 0.77,
        y0: 0.6,
        y1: 1.9,
        z0: Math.min(z + inward * 0.06, z + inward * 0.09),
        z1: Math.max(z + inward * 0.06, z + inward * 0.09),
      },
    ];
  }),
  // Pagar kaca mezanin: tiang dan pegangan
  ...Array.from({ length: 5 }, (_, k) => {
    const z = PS.z0 + 0.1 + (k * (PS.z1 - PS.z0 - 0.2)) / 4;
    return { x0: PS.x0 - 0.03, x1: PS.x0 + 0.03, y0: 4.5, y1: M.rail, z0: z - 0.03, z1: z + 0.03 };
  }),
  {
    x0: PS.x0 - 0.04,
    x1: PS.x0 + 0.04,
    y0: M.rail - 0.04,
    y1: M.rail + 0.02,
    z0: PS.z0,
    z1: PS.z1,
  },
];

/** Lantai granit bertangga abu-hitam-putih di lorong (foto 70). */
const PAVE_BLACK: Bounds[] = [
  { x0: 52.0, x1: 52.55, y0: 0, y1: 0, z0: PS.z0, z1: 3.6 },
  { x0: 53.3, x1: 53.85, y0: 0, y1: 0, z0: 2.9, z1: PS.z1 },
  { x0: 54.7, x1: 55.25, y0: 0, y1: 0, z0: PS.z0, z1: 4.1 },
];
const PAVE_WHITE: Bounds[] = [
  { x0: 52.55, x1: 52.9, y0: 0, y1: 0, z0: 3.2, z1: PS.z1 },
  { x0: 53.85, x1: 54.2, y0: 0, y1: 0, z0: PS.z0, z1: 3.3 },
  { x0: 55.25, x1: 55.6, y0: 0, y1: 0, z0: 3.6, z1: PS.z1 },
];

// ------------------------------------------------------------------ muka selatan di bawah blok balkon

const SG = B.south.glass;
const SH = B.south.h;
const SDOOR = B.south.door;
/** Tirai abu berlipat di balik kaca (foto 68). */
const CURTAIN_FOLDS = (() => {
  const out: { x: number; z: number; c: string }[] = [];
  let i = 0;
  for (let x = SG.x0 + 0.06; x < SG.x1 - 0.05; x += 0.12, i++)
    out.push({ x, z: T.z1 + (i % 2 ? 0.1 : 0.15), c: i % 2 ? "#7b8089" : "#959aa2" });
  return out;
})();
const SOUTH_FRAMES: Bounds[] = [
  ...Array.from({ length: 7 }, (_, k) => {
    const x = SG.x0 + (k * (SG.x1 - SG.x0)) / 6;
    return { x0: x - 0.035, x1: x + 0.035, y0: 0, y1: SH, z0: T.z1 + 0.2, z1: T.z1 + 0.3 };
  }),
  ...[0.04, 2.4, SH - 0.04].map((y) => ({
    x0: SG.x0,
    x1: SG.x1,
    y0: y - 0.035,
    y1: y + 0.035,
    z0: T.z1 + 0.2,
    z1: T.z1 + 0.3,
  })),
  // Kusen pintu kayu
  { x0: SDOOR.x0 - 0.08, x1: SDOOR.x0, y0: 0, y1: 2.38, z0: T.z1, z1: T.z1 + 0.12 },
  { x0: SDOOR.x1, x1: SDOOR.x1 + 0.08, y0: 0, y1: 2.38, z0: T.z1, z1: T.z1 + 0.12 },
  { x0: SDOOR.x0 - 0.08, x1: SDOOR.x1 + 0.08, y0: 2.3, y1: 2.38, z0: T.z1, z1: T.z1 + 0.12 },
];

const VINES: CurtainLine[] = [
  // Sudut tenggara blok balkon, menjuntai di depan kaca bertirai (foto 68)
  { seed: 6520, x0: 52.6, z0: 12.75, x1: 56.0, z1: 12.75, y: P - 0.1, min: 3.4, max: 5.8 },
  // Muka timur di atas kaca gelap
  { seed: 6521, x0: EX + 0.35, z0: 9.9, x1: EX + 0.35, z1: 6.6, y: P - 0.15, min: 2.2, max: 4.4 },
];

// ------------------------------------------------------------------ aula pajang

const H = B.hall;
const HR = H.rect;

/** Rak kisi hitam (foto 69): tiang sudut, palang, dan kisi depan-belakang. */
function rackBars(x: number, z: number): Bounds[] {
  const w = 1.4;
  const d = 0.45;
  const h = 2.3;
  const t = 0.045;
  const out: Bounds[] = [];
  for (const dx of [-d / 2, d / 2])
    for (const dz of [-w / 2, w / 2])
      out.push({
        x0: x + dx - t / 2,
        x1: x + dx + t / 2,
        y0: 0,
        y1: h,
        z0: z + dz - t / 2,
        z1: z + dz + t / 2,
      });
  for (const y of [0.12, 0.85, 1.55, h - t / 2])
    for (const dx of [-d / 2, d / 2])
      out.push({
        x0: x + dx - t / 2,
        x1: x + dx + t / 2,
        y0: y - t / 2,
        y1: y + t / 2,
        z0: z - w / 2,
        z1: z + w / 2,
      });
  // Rak papan di tiga tingkat
  for (const y of [0.12, 0.85, 1.55])
    out.push({
      x0: x - d / 2,
      x1: x + d / 2,
      y0: y + t / 2,
      y1: y + t / 2 + 0.02,
      z0: z - w / 2,
      z1: z + w / 2,
    });
  // Kisi depan: tiang tengah dan palang tipis bergantian (foto 69)
  const r = rng(Math.round(z * 10) + 900);
  for (const dx of [-d / 2, d / 2]) {
    for (const dz of [-0.23, 0.23])
      out.push({
        x0: x + dx - 0.012,
        x1: x + dx + 0.012,
        y0: 0,
        y1: h,
        z0: z + dz - 0.015,
        z1: z + dz + 0.015,
      });
    for (let y = 0.4; y < h - 0.1; y += 0.35 + r() * 0.2) {
      const span = r() > 0.5 ? [-w / 2, 0.23] : [-0.23, w / 2];
      out.push({
        x0: x + dx - 0.012,
        x1: x + dx + 0.012,
        y0: y,
        y1: y + 0.025,
        z0: z + span[0]!,
        z1: z + span[1]!,
      });
    }
  }
  return out;
}

const RACK_BARS = B.racks.flatMap((r) => rackBars(r.x, r.z));

/** Lemari pajang kayu muda berkaca (foto 69): rangka, alas, atap, rak kaca. */
function cabinetParts(x: number, z: number) {
  const w = 1.3;
  const d = 0.62;
  const h = 2.1;
  const wood: Bounds[] = [
    { x0: x - d / 2, x1: x - d / 2 + 0.04, y0: 0, y1: h, z0: z - w / 2, z1: z + w / 2 },
    { x0: x - d / 2, x1: x + d / 2, y0: 0, y1: h, z0: z - w / 2, z1: z - w / 2 + 0.09 },
    { x0: x - d / 2, x1: x + d / 2, y0: 0, y1: h, z0: z + w / 2 - 0.09, z1: z + w / 2 },
    { x0: x - d / 2, x1: x + d / 2, y0: h - 0.14, y1: h, z0: z - w / 2, z1: z + w / 2 },
    { x0: x - d / 2, x1: x + d / 2, y0: 0, y1: 0.38, z0: z - w / 2, z1: z + w / 2 },
  ];
  return {
    wood,
    glassFront: {
      x0: x + d / 2 - 0.02,
      x1: x + d / 2,
      y0: 0.38,
      y1: h - 0.14,
      z0: z - w / 2 + 0.09,
      z1: z + w / 2 - 0.09,
    },
  };
}
const CABINETS = B.cabinets.map((c) => cabinetParts(c.x, c.z));
/** Pajangan kecil di dalam lemari: kotak warna-warni dan piala (umum, bukan karakter). */
const CAB_ITEMS = B.cabinets.flatMap((c, i) => {
  const r = rng(6600 + i);
  const colors = ["#e8b33c", "#d9584b", "#f1e7cc", "#4f7fc0", "#8bbf5a"];
  return [0.4, 1.2].flatMap((y) =>
    [-0.35, 0, 0.35].map((dz, k) => {
      const s = 0.16 + r() * 0.14;
      const hh = 0.2 + r() * 0.3;
      return {
        b: {
          x0: c.x - s / 2,
          x1: c.x + s / 2,
          y0: y,
          y1: y + hh,
          z0: c.z + dz - s / 2,
          z1: c.z + dz + s / 2,
        },
        c: colors[(i + k + Math.round(y)) % colors.length]!,
      };
    }),
  );
});

const HALL_LAMPS: [number, number, number][] = [43.3, 46.6, 49.9].flatMap((x) =>
  [-6.6, -4.2, -2.0, 0.4, 2.8, 5.2, 7.6].map(
    (z) => [x, H.height - 0.012, z] as [number, number, number],
  ),
);
const COFFER = { x0: 44.2, x1: 49.2, z0: -3.8, z1: 4.2 };

// ------------------------------------------------------------------ komponen

export function TowerBase() {
  const plazaGeo = useMemo(() => flatGeometry(B.plaza, CONCRETE_TILE), []);
  const tex = useMemo(
    () => ({
      concrete: concreteTexture(),
      exit: signTexture("EXIT", "#ffffff", "#0d8a3a"),
      noSmoke: posterTexture("DILARANG MEROKOK", "#ffffff", "#1d5fb8"),
    }),
    [],
  );
  const r = B.road;

  return (
    <group>
      {/* ---------------- Plaza beton, jalan lanjutan, tepi ---------------- */}
      <mesh geometry={plazaGeo} position-y={0.004}>
        <meshStandardMaterial map={tex.concrete} color={CONCRETE} roughness={0.92} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[(r.x0 + r.x1) / 2, 0.006, 21]}>
        <planeGeometry args={[r.x1 - r.x0, 5]} />
        <meshStandardMaterial color="#55595f" roughness={0.9} />
      </mesh>
      {[29.2, 32.8, 36.4, 40].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, 0.01, 21]}>
          <planeGeometry args={[1.8, 0.14]} />
          <meshStandardMaterial color="#f1f1ee" />
        </mesh>
      ))}
      <BoxSet items={CURBS} color="#c3c2bd" roughness={0.9} vlight />

      {/* Bolar kubus beton */}
      <BoxSet
        items={B.bollards.map((b) => ({
          x0: b.x - 0.25,
          x1: b.x + 0.25,
          y0: 0,
          y1: 0.95,
          z0: b.z - 0.25,
          z1: b.z + 0.25,
        }))}
        color="#b9b8b3"
        roughness={0.9}
      />
      {/* Planter beton tinggi (isinya di SiteDetails) */}
      <BoxSet items={B.planters.flatMap(planterWalls)} color="#b3b2ad" roughness={0.9} />
      {B.planters.map((p, i) => (
        <mesh
          key={i}
          rotation-x={-Math.PI / 2}
          position={[(p.x0 + p.x1) / 2, 0.48, (p.z0 + p.z1) / 2]}
        >
          <planeGeometry args={[p.x1 - p.x0 - 0.3, p.z1 - p.z0 - 0.3]} />
          <meshStandardMaterial color="#3f352b" roughness={1} />
        </mesh>
      ))}

      {/* ---------------- Muka timur: kaca bertirai gulung krem ---------------- */}
      <mesh position={[EX - 0.45, P / 2, (BL.z0 + BL.z1) / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[BL.z1 - BL.z0, P]} />
        <meshStandardMaterial color="#2f343a" roughness={0.9} />
      </mesh>
      <BoxSet items={BLINDS} color="#d8c69c" roughness={0.95} />
      <GlassPane
        b={{ x0: EX - 0.06, x1: EX - 0.06, y0: 0, y1: P, z0: BL.z0, z1: BL.z1 }}
        facing="x"
      />
      {/* Pelat lantai antara dua lantai kaca */}
      <Block
        b={{ x0: EX - 0.3, x1: EX + 0.02, y0: F - 0.15, y1: F + 0.2, z0: BL.z0, z1: BL.z1 }}
        color={WHITE}
        vlight
      />
      <BoxSet items={EAST_FRAMES} color={FRAME} roughness={0.4} metalness={0.3} vlight />

      {/* Kaca gelap satu lantai dan panel putih bergaris di atasnya */}
      <mesh position={[EX - 0.06, LG.h / 2, (LG.z0 + LG.z1) / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[LG.z1 - LG.z0, LG.h]} />
        <meshStandardMaterial color={DARK_GLASS} roughness={0.08} metalness={0.4} />
      </mesh>
      <Block
        b={{ x0: EX - 0.1, x1: EX + 0.12, y0: LG.h, y1: P, z0: LG.z0, z1: LG.z1 + 0.12 }}
        color={WHITE}
      />
      <Instances limit={EAST_DASHES.length}>
        <boxGeometry args={[0.04, 0.3, 1]} />
        <meshStandardMaterial color="#2f3338" roughness={0.5} />
        {EAST_DASHES.map((d, i) => {
          const onPanel = d.y < P;
          return (
            <Instance
              key={i}
              position={[onPanel ? EX + 0.13 : EX + 0.01, d.y, d.x]}
              scale={[1, 1, d.w]}
            />
          );
        })}
      </Instances>
      <BoxSet items={BRACKETS} color="#d4d3ce" roughness={0.85} />

      {/* ---------------- Lorong dua lantai ---------------- */}
      {/* Dinding samping abu dan plafon gelap */}
      <mesh position={[(PS.x0 + 0.08 + PS.x1) / 2, PS.h / 2, PS.z0]}>
        <planeGeometry args={[PS.x1 - PS.x0 - 0.08, PS.h]} />
        <meshStandardMaterial color="#76797d" roughness={0.85} />
      </mesh>
      <mesh position={[(PS.x0 + 0.08 + PS.x1) / 2, PS.h / 2, PS.z1]} rotation-y={Math.PI}>
        <planeGeometry args={[PS.x1 - PS.x0 - 0.08, PS.h]} />
        <meshStandardMaterial color="#76797d" roughness={0.85} />
      </mesh>
      <mesh position={[(PS.x0 + PS.x1) / 2, PS.h, (PS.z0 + PS.z1) / 2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[PS.x1 - PS.x0, PS.z1 - PS.z0]} />
        <meshStandardMaterial color="#565a5f" roughness={0.85} />
      </mesh>
      {/* Plint gelap di kaki dinding lorong */}
      <BoxSet
        items={[PS.z0, PS.z1].map((z) => ({
          x0: PS.x0,
          x1: PS.x1,
          y0: 0,
          y1: 0.12,
          z0: z - 0.02,
          z1: z + 0.02,
        }))}
        color="#2d3034"
        roughness={0.6}
        vlight
      />
      {/* Lantai granit abu, pita hitam dan putih bertangga, keset hitam */}
      <mesh rotation-x={-Math.PI / 2} position={[(PS.x0 + PS.x1) / 2, 0.004, (PS.z0 + PS.z1) / 2]}>
        <planeGeometry args={[PS.x1 - PS.x0, PS.z1 - PS.z0]} />
        <meshStandardMaterial color="#8e9093" roughness={0.3} />
      </mesh>
      {PAVE_BLACK.map((b, i) => (
        <mesh
          key={`b${i}`}
          rotation-x={-Math.PI / 2}
          position={[(b.x0 + b.x1) / 2, 0.014, (b.z0 + b.z1) / 2]}
        >
          <planeGeometry args={[b.x1 - b.x0, b.z1 - b.z0]} />
          <meshStandardMaterial color="#1e2023" roughness={0.12} />
        </mesh>
      ))}
      {PAVE_WHITE.map((b, i) => (
        <mesh
          key={`w${i}`}
          rotation-x={-Math.PI / 2}
          position={[(b.x0 + b.x1) / 2, 0.014, (b.z0 + b.z1) / 2]}
        >
          <planeGeometry args={[b.x1 - b.x0, b.z1 - b.z0]} />
          <meshStandardMaterial color="#e6e6e3" roughness={0.2} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[PS.x0 + 0.45, 0.026, (D.z0 + D.z1) / 2]}>
        <planeGeometry args={[0.8, D.z1 - D.z0 + 0.6]} />
        <meshStandardMaterial color="#25272a" roughness={1} />
      </mesh>
      <Downlights
        at={[
          [54.6, PS.h - 0.012, 2.6],
          [54.6, PS.h - 0.012, 4.6],
        ]}
        r={0.15}
        intensity={18}
      />

      {/* Pintu kaca aula bermezanin (foto 70) */}
      {/* Kaca samping, kaca di atas pintu, dan dua daun pintu kaca yang terbuka */}
      <GlassPane b={{ x0: PS.x0, x1: PS.x0, y0: 0, y1: D.top, z0: PS.z0, z1: D.z0 }} facing="x" />
      <GlassPane b={{ x0: PS.x0, x1: PS.x0, y0: 0, y1: D.top, z0: D.z1, z1: PS.z1 }} facing="x" />
      <GlassPane b={{ x0: PS.x0, x1: PS.x0, y0: D.h, y1: D.top, z0: D.z0, z1: D.z1 }} facing="x" />
      {[D.z0 + 0.05, D.z1 - 0.05].map((z) => (
        <GlassPane
          key={z}
          b={{ x0: PS.x0 - 0.9, x1: PS.x0, y0: 0.05, y1: D.h - 0.08, z0: z, z1: z }}
          facing="z"
        />
      ))}
      <BoxSet items={STORE_FRAMES} color={SILVER} roughness={0.35} metalness={0.6} />
      <Block
        b={{ x0: PS.x0 - 0.1, x1: PS.x0 + 0.08, y0: D.top, y1: 4.5, z0: PS.z0, z1: PS.z1 }}
        color="#e5e4e0"
        vlight
      />
      <GlassPane
        b={{ x0: PS.x0, x1: PS.x0, y0: 4.5, y1: M.rail, z0: PS.z0, z1: PS.z1 }}
        facing="x"
      />
      <group position={[PS.x0 + 0.07, D.top - 0.22, (D.z0 + D.z1) / 2]}>
        <mesh>
          <boxGeometry args={[0.05, 0.16, 0.4]} />
          <meshStandardMaterial color="#f4f4f2" />
        </mesh>
        <mesh position={[0.026, 0, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[0.36, 0.12]} />
          <meshStandardMaterial
            map={tex.exit}
            emissiveMap={tex.exit}
            color="#222222"
            emissive="#ffffff"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>
      {/* Mezanin: lantai, dinding, plafon terang berlampu */}
      <mesh rotation-x={-Math.PI / 2} position={[(M.x0 + PS.x0) / 2, M.floor, (PS.z0 + PS.z1) / 2]}>
        <planeGeometry args={[PS.x0 - M.x0, PS.z1 - PS.z0]} />
        <meshStandardMaterial color="#d6d3cc" roughness={0.5} />
      </mesh>
      <mesh position={[M.x0, (M.floor + PS.h) / 2, (PS.z0 + PS.z1) / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[PS.z1 - PS.z0, PS.h - M.floor]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.85} />
      </mesh>
      <mesh position={[(M.x0 + PS.x0) / 2, (M.floor + PS.h) / 2, PS.z0]}>
        <planeGeometry args={[PS.x0 - M.x0, PS.h - M.floor]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.85} />
      </mesh>
      <mesh position={[(M.x0 + PS.x0) / 2, (M.floor + PS.h) / 2, PS.z1]} rotation-y={Math.PI}>
        <planeGeometry args={[PS.x0 - M.x0, PS.h - M.floor]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.85} />
      </mesh>
      <mesh position={[(M.x0 + PS.x0) / 2, PS.h, (PS.z0 + PS.z1) / 2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[PS.x0 - M.x0, PS.z1 - PS.z0]} />
        <meshStandardMaterial color="#efede9" roughness={0.9} />
      </mesh>
      <Downlights
        at={[2.3, 3.6, 4.9].map(
          (z) => [(M.x0 + PS.x0) / 2, PS.h - 0.012, z] as [number, number, number],
        )}
        r={0.12}
        intensity={14}
      />

      {/* Balkon bertanaman di atas lorong */}
      {BALC_LEVELS.map((y) => (
        <group key={y}>
          <Block
            b={{ x0: EX, x1: BALC_X1, y0: y - 0.25, y1: y, z0: BZ0, z1: BZ1 }}
            color={WHITE}
            vlight
          />
          <mesh position={[EX + 0.012, y + 1.25, (BZ0 + BZ1) / 2]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[BZ1 - BZ0 - 0.6, 2.5]} />
            <meshStandardMaterial color={DARK_GLASS} roughness={0.08} metalness={0.4} />
          </mesh>
          {[BZ0 + 0.7, (BZ0 + BZ1) / 2, BZ1 - 0.7].map((z) => (
            <group key={z} position={[BALC_X1 - 0.45, y, z]}>
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.2, 0.16, 0.4, 14]} />
                <meshStandardMaterial color="#3a3d42" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.62, 0]} scale={[1, 0.85, 1]}>
                <icosahedronGeometry args={[0.36, 1]} />
                <meshStandardMaterial color="#5e9644" roughness={0.9} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <BoxSet items={BALUSTERS} color="#f4f4f1" roughness={0.6} />
      <BoxSet items={RAILS} color="#f4f4f1" roughness={0.6} vlight />

      {/* ---------------- Muka selatan di bawah blok balkon (foto 68) ---------------- */}
      <Instances limit={CURTAIN_FOLDS.length}>
        <boxGeometry args={[0.13, SH - 0.1, 0.05]} />
        <meshStandardMaterial roughness={0.95} />
        {CURTAIN_FOLDS.map((f, i) => (
          <Instance key={i} position={[f.x, (SH - 0.1) / 2 + 0.05, f.z]} color={f.c} />
        ))}
      </Instances>
      <GlassPane
        b={{ x0: SG.x0, x1: SG.x1, y0: 0, y1: SH, z0: T.z1 + 0.25, z1: T.z1 + 0.25 }}
        facing="z"
      />
      <BoxSet items={SOUTH_FRAMES} color="#8e9297" roughness={0.4} metalness={0.5} vlight />
      <Block
        b={{ x0: SDOOR.x0, x1: SDOOR.x1, y0: 0, y1: 2.3, z0: T.z1, z1: T.z1 + 0.06 }}
        color="#8a5a35"
        roughness={0.55}
      />
      <Block
        b={{
          x0: SDOOR.x1 - 0.14,
          x1: SDOOR.x1 - 0.1,
          y0: 0.95,
          y1: 1.15,
          z0: T.z1 + 0.06,
          z1: T.z1 + 0.1,
        }}
        color="#c9ccd0"
        metalness={0.7}
        roughness={0.3}
      />
      <mesh position={[(SDOOR.x0 + SDOOR.x1) / 2, (2.38 + SH) / 2, T.z1 + 0.02]}>
        <planeGeometry args={[SDOOR.x1 - SDOOR.x0 + 0.16, SH - 2.38]} />
        <meshStandardMaterial color={DARK_GLASS} roughness={0.08} metalness={0.4} />
      </mesh>
      <mesh position={[SG.x0 + 0.35, 1.45, T.z1 + 0.27]}>
        <planeGeometry args={[0.3, 0.4]} />
        <meshStandardMaterial map={tex.noSmoke} roughness={0.5} />
      </mesh>
      <Block
        b={{ x0: SDOOR.x0 - 0.6, x1: SG.x1 + 0.3, y0: SH, y1: F - 0.24, z0: T.z1, z1: T.z1 + 0.3 }}
        color={WHITE}
        vlight
      />
      <Downlights
        at={[49.2, 52.5, 55.2].map((x) => [x, F - 0.25, 11.4] as [number, number, number])}
        r={0.12}
        intensity={14}
      />

      <VineCurtain lines={VINES} color="#7aa94f" />

      {/* ---------------- Aula pajang di dalam menara (foto 69) ---------------- */}
      {/* Dinding timur aula di kiri-kanan pintu kaca */}
      <BoxSet
        items={[
          { x0: HR.x1 - 0.075, x1: HR.x1 + 0.075, y0: 0, y1: H.height, z0: HR.z0, z1: PS.z0 },
          { x0: HR.x1 - 0.075, x1: HR.x1 + 0.075, y0: 0, y1: H.height, z0: PS.z1, z1: HR.z1 },
        ]}
        color="#c9cacb"
        roughness={0.85}
      />
      <Block
        b={{ x0: HR.x1 - 0.075, x1: HR.x1 + 0.075, y0: D.top, y1: H.height, z0: PS.z0, z1: PS.z1 }}
        color="#c9cacb"
      />
      {/* Kolom abu */}
      <Block
        b={{
          x0: B.column.x - B.column.size / 2,
          x1: B.column.x + B.column.size / 2,
          y0: 0,
          y1: H.height,
          z0: B.column.z - B.column.size / 2,
          z1: B.column.z + B.column.size / 2,
        }}
        color="#c4c6c8"
        roughness={0.7}
      />
      {/* Plafon ceruk berkisi di tengah aula */}
      <mesh
        rotation-x={Math.PI / 2}
        position={[(COFFER.x0 + COFFER.x1) / 2, H.height - 0.006, (COFFER.z0 + COFFER.z1) / 2]}
      >
        <planeGeometry args={[COFFER.x1 - COFFER.x0, COFFER.z1 - COFFER.z0]} />
        <meshStandardMaterial color="#dcdcd8" roughness={0.9} />
      </mesh>
      <BoxSet
        items={[
          {
            x0: COFFER.x0 - 0.3,
            x1: COFFER.x1 + 0.3,
            y0: H.height - 0.16,
            y1: H.height,
            z0: COFFER.z0 - 0.3,
            z1: COFFER.z0,
          },
          {
            x0: COFFER.x0 - 0.3,
            x1: COFFER.x1 + 0.3,
            y0: H.height - 0.16,
            y1: H.height,
            z0: COFFER.z1,
            z1: COFFER.z1 + 0.3,
          },
          {
            x0: COFFER.x0 - 0.3,
            x1: COFFER.x0,
            y0: H.height - 0.16,
            y1: H.height,
            z0: COFFER.z0,
            z1: COFFER.z1,
          },
          {
            x0: COFFER.x1,
            x1: COFFER.x1 + 0.3,
            y0: H.height - 0.16,
            y1: H.height,
            z0: COFFER.z0,
            z1: COFFER.z1,
          },
        ]}
        color="#f2f1ed"
        roughness={0.9}
        vlight
      />
      <Instances limit={40}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#c2c3c0" roughness={0.6} />
        {[
          ...Array.from({ length: 8 }, (_, k) => ({
            p: [COFFER.x0 + 0.6 * (k + 1), H.height - 0.015, (COFFER.z0 + COFFER.z1) / 2] as const,
            s: [0.025, 0.01, COFFER.z1 - COFFER.z0] as const,
          })),
          ...Array.from({ length: 13 }, (_, k) => ({
            p: [(COFFER.x0 + COFFER.x1) / 2, H.height - 0.015, COFFER.z0 + 0.6 * (k + 1)] as const,
            s: [COFFER.x1 - COFFER.x0, 0.01, 0.025] as const,
          })),
        ].map((g, i) => (
          <Instance key={i} position={[...g.p]} scale={[...g.s]} />
        ))}
      </Instances>
      <Downlights at={HALL_LAMPS} r={0.1} intensity={16} />

      {/* Lemari pajang kayu */}
      <BoxSet items={CABINETS.flatMap((c) => c.wood)} color="#d9bd92" roughness={0.55} />
      {CABINETS.map((c, i) => (
        <group key={i}>
          <mesh
            position={[
              c.glassFront.x0 - 0.5,
              (c.glassFront.y0 + c.glassFront.y1) / 2,
              (c.glassFront.z0 + c.glassFront.z1) / 2,
            ]}
            rotation-y={Math.PI / 2}
          >
            <planeGeometry
              args={[c.glassFront.z1 - c.glassFront.z0, c.glassFront.y1 - c.glassFront.y0]}
            />
            <meshStandardMaterial color="#2c2f34" roughness={0.6} />
          </mesh>
          <GlassPane b={{ ...c.glassFront, x0: c.glassFront.x1, x1: c.glassFront.x1 }} facing="x" />
        </group>
      ))}
      <BoxSet
        items={B.cabinets.map((c) => ({
          x0: c.x - 0.26,
          x1: c.x + 0.26,
          y0: 1.18,
          y1: 1.2,
          z0: c.z - 0.56,
          z1: c.z + 0.56,
        }))}
        color="#d6e4ea"
        roughness={0.1}
      />
      <Instances limit={CAB_ITEMS.length}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.5} />
        {CAB_ITEMS.map((it, i) => (
          <Instance key={i} position={mid(it.b)} scale={size(it.b)} color={it.c} />
        ))}
      </Instances>

      {/* Rak kisi hitam di atas karpet merah */}
      {B.racks.map((rk) => (
        <mesh key={rk.z} rotation-x={-Math.PI / 2} position={[rk.x - 0.1, 0.012, rk.z]}>
          <planeGeometry args={[1.1, 1.9]} />
          <meshStandardMaterial color="#b3261e" roughness={0.95} />
        </mesh>
      ))}
      <BoxSet items={RACK_BARS} color="#141517" roughness={0.5} />

      {/* Sudut utara: TV di tiang beroda, kardus putih, meja lipat, tempat sampah */}
      <group position={[B.tv.x, 0, B.tv.z]}>
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[1.25, 0.72, 0.06]} />
          <meshStandardMaterial color="#111214" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.45, 0.031]}>
          <planeGeometry args={[1.2, 0.67]} />
          <meshStandardMaterial color="#1b1f26" roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.6, -0.05]} userData={VLIGHT}>
          <boxGeometry args={[0.08, 1.2, 0.06]} />
          <meshStandardMaterial color="#2a2c30" />
        </mesh>
        <mesh position={[0, 0.04, -0.05]}>
          <boxGeometry args={[0.9, 0.06, 0.55]} />
          <meshStandardMaterial color="#2a2c30" />
        </mesh>
      </group>
      <BoxSet
        items={[0, 1, 2].map((k) => ({
          x0: 44.4 - (k % 2) * 0.1,
          x1: 45.05 - (k % 2) * 0.1,
          y0: k * 0.46,
          y1: k * 0.46 + 0.45,
          z0: HR.z0 + 0.15,
          z1: HR.z0 + 0.65,
        }))}
        color="#efeeea"
        roughness={0.9}
      />
      <group position={[B.table.x, 0, B.table.z]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[1.8, 0.03, 0.75]} />
          <meshStandardMaterial color="#dcc9a6" roughness={0.6} />
        </mesh>
        <BoxSet
          items={[-0.82, 0.82].flatMap((dx) =>
            [-0.3, 0.3].map((dz) => ({
              x0: dx - 0.02,
              x1: dx + 0.02,
              y0: 0,
              y1: 0.73,
              z0: dz - 0.02,
              z1: dz + 0.02,
            })),
          )}
          color="#3a3d42"
          vlight
        />
        <mesh position={[0, 0.45, 0.65]}>
          <boxGeometry args={[0.45, 0.06, 0.45]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.72, 0.86]}>
          <boxGeometry args={[0.45, 0.5, 0.05]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[45.6, 0.32, HR.z0 + 0.35]}>
        <cylinderGeometry args={[0.2, 0.18, 0.64, 18]} />
        <meshStandardMaterial color="#8d9196" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* EXIT di atas pintu, sisi dalam */}
      <group position={[HR.x1 - 0.12, 2.95, (D.z0 + D.z1) / 2]}>
        <mesh>
          <boxGeometry args={[0.05, 0.16, 0.4]} />
          <meshStandardMaterial color="#f4f4f2" />
        </mesh>
        <mesh position={[-0.026, 0, 0]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[0.36, 0.12]} />
          <meshStandardMaterial
            map={tex.exit}
            emissiveMap={tex.exit}
            color="#222222"
            emissive="#ffffff"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>
    </group>
  );
}
