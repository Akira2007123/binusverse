"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { Color, Euler, ExtrudeGeometry, Shape } from "three";
import { TaskChairs } from "./furniture";
import {
  FASHION,
  FASHION_HALL,
  ATRIUM,
  DROPOFF,
  GARDEN,
  LEAF_GREEN,
  VLIGHT_FLAT,
  WALKWAY,
  TOWER_BASE,
} from "./layout";
import { BUSH_GEO } from "./Outdoor";
import { C } from "./palette";
import { posterTexture, signTexture, surfaceMaps } from "./textures";
import { rng } from "./vines";

/**
 * Detail area luar dan atrium (foto 31, 33, 34, 35, 36, 40, 56): parkir
 * bermarka kuning dengan mobil sedan/SUV, pohon rindang, palem dan cemara,
 * lampu jalan, zebra cross, bolar, lampu taman, tanaman berdaun runcing,
 * perlengkapan koridor beratap, banner gantung dan pulau tanaman di atrium.
 */

// ------------------------------------------------------------------ mobil

/** Profil samping (z ke depan, y ke atas) diekstrusi selebar mobil. */
function sideExtrude(pts: [number, number][], width: number, bevel = 0) {
  const s = new Shape();
  s.moveTo(pts[0]![0], pts[0]![1]);
  for (const [x, y] of pts.slice(1)) s.lineTo(x, y);
  s.closePath();
  const g = new ExtrudeGeometry(s, {
    depth: width - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  g.rotateY(-Math.PI / 2);
  g.translate(width / 2 - bevel, 0, 0);
  return g;
}

type CarKind = {
  w: number;
  body: ReturnType<typeof sideExtrude>;
  cabin: ReturnType<typeof sideExtrude>;
  roof: { z0: number; z1: number; y: number };
  wheelZ: number;
  wheelR: number;
  lightY: number;
};

const SEDAN: CarKind = {
  w: 1.78,
  body: sideExtrude(
    [
      [-2.2, 0.3],
      [2.2, 0.3],
      [2.25, 0.6],
      [2.12, 0.83],
      [1.35, 0.94],
      [-1.95, 0.97],
      [-2.23, 0.86],
    ],
    1.78,
    0.04,
  ),
  cabin: sideExtrude(
    [
      [-1.9, 0.92],
      [1.36, 0.92],
      [0.55, 1.4],
      [-1.45, 1.42],
    ],
    1.6,
  ),
  roof: { z0: -1.45, z1: 0.55, y: 1.42 },
  wheelZ: 1.38,
  wheelR: 0.32,
  lightY: 0.72,
};

const SUV: CarKind = {
  w: 1.84,
  body: sideExtrude(
    [
      [-2.25, 0.38],
      [2.25, 0.38],
      [2.3, 0.7],
      [2.2, 0.98],
      [1.45, 1.08],
      [-2.2, 1.12],
      [-2.3, 1.0],
    ],
    1.84,
    0.05,
  ),
  cabin: sideExtrude(
    [
      [-2.15, 1.06],
      [1.46, 1.06],
      [0.75, 1.64],
      [-2.02, 1.66],
    ],
    1.66,
  ),
  roof: { z0: -2.04, z1: 0.76, y: 1.66 },
  wheelZ: 1.45,
  wheelR: 0.36,
  lightY: 0.86,
};

/** Mobil: badan bercat, kabin kaca gelap, atap, roda berpelek, lampu, pelat. */
function Car({
  x,
  z,
  rot,
  color,
  suv,
}: {
  x: number;
  z: number;
  rot: number;
  color: string;
  suv?: boolean;
}) {
  const k = suv ? SUV : SEDAN;
  const half = k.w / 2;
  const front = suv ? 2.3 : 2.25;
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      <mesh geometry={k.body}>
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh geometry={k.cabin}>
        <meshStandardMaterial color="#1b2229" metalness={0.5} roughness={0.12} />
      </mesh>
      <mesh position={[0, k.roof.y + 0.02, (k.roof.z0 + k.roof.z1) / 2]}>
        <boxGeometry args={[k.w - 0.22, 0.05, k.roof.z1 - k.roof.z0]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}:${sz}`} position={[sx * (half - 0.1), k.wheelR, sz * k.wheelZ]}>
            <mesh rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[k.wheelR, k.wheelR, 0.24, 14]} />
              <meshStandardMaterial color="#17181a" roughness={0.9} />
            </mesh>
            <mesh position={[sx * 0.122, 0, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[k.wheelR * 0.6, k.wheelR * 0.6, 0.01, 12]} />
              <meshStandardMaterial color="#c3c7cc" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        )),
      )}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * (half - 0.28), k.lightY, front - 0.02]}>
            <boxGeometry args={[0.36, 0.09, 0.04]} />
            <meshStandardMaterial color="#e9eef3" roughness={0.2} />
          </mesh>
          <mesh position={[sx * (half - 0.26), k.lightY + 0.06, -front + 0.03]}>
            <boxGeometry args={[0.34, 0.09, 0.04]} />
            <meshStandardMaterial color="#a3121c" roughness={0.3} />
          </mesh>
          <mesh position={[sx * (half + 0.05), k.lightY + 0.28, suv ? 1.3 : 1.2]}>
            <boxGeometry args={[0.12, 0.09, 0.16]} />
            <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, k.lightY - 0.16, front + 0.01]}>
        <boxGeometry args={[0.7, 0.13, 0.04]} />
        <meshStandardMaterial color="#1a1b1e" roughness={0.5} />
      </mesh>
      {[front + 0.02, -front - 0.01].map((pz) => (
        <mesh key={pz} position={[0, k.lightY - 0.32, pz]}>
          <boxGeometry args={[0.44, 0.12, 0.02]} />
          <meshStandardMaterial color="#141517" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ pohon

type Lump = { x: number; y: number; z: number; s: number; h: number; color: string };

/** Tajuk pohon dari gumpal daun (geometri semak taman) di sekitar titik atas batang. */
function crownLumps(x: number, z: number, top: number, spread: number, seed: number): Lump[] {
  const r = rng(seed);
  return Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + r();
    const d = i === 0 ? 0 : spread * (0.45 + r() * 0.3);
    const tone = new Color(i % 3 === 0 ? "#5c9a45" : LEAF_GREEN).multiplyScalar(i % 2 ? 0.9 : 1);
    return {
      x: x + Math.cos(a) * d,
      y: top + (i === 0 ? spread * 0.35 : (r() - 0.3) * spread * 0.5),
      z: z + Math.sin(a) * d,
      s: spread * (0.55 + r() * 0.25),
      h: 0.75 + r() * 0.2,
      color: `#${tone.getHexString()}`,
    };
  });
}

type TreeSpec = { x: number; z: number; h: number; spread: number; seed: number };

/** Batang dan cabang pohon rindang. */
function Trunk({ x, z, h, seed }: TreeSpec) {
  const r = rng(seed);
  const lean = (r() - 0.5) * 0.08;
  return (
    <group position={[x, 0, z]} rotation-z={lean}>
      <mesh position={[0, h * 0.35, 0]}>
        <cylinderGeometry args={[0.13, 0.2, h * 0.7, 10]} />
        <meshStandardMaterial color="#6b5440" roughness={0.9} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + r() * 1.5;
        return (
          <group key={i} position={[0, h * (0.55 + i * 0.07), 0]} rotation-y={a}>
            <mesh position={[0.35, 0.3, 0]} rotation-z={-0.9}>
              <cylinderGeometry args={[0.04, 0.08, 0.9, 6]} />
              <meshStandardMaterial color="#6b5440" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Daun palem: deretan ruas pipih melengkung turun dari mahkota. */
type Frond = { x: number; y: number; z: number; rot: Euler; len: number; w: number };

function palmFronds(x: number, z: number, top: number, seed: number): Frond[] {
  const r = rng(seed);
  const out: Frond[] = [];
  const n = 9;
  for (let f = 0; f < n; f++) {
    const a = (f / n) * Math.PI * 2 + r() * 0.4;
    const reach = 1.8 + r() * 0.5;
    const lift = 0.4 + r() * 0.25;
    const P = (u: number) => [reach * u, lift * u - 1.3 * u * u] as const;
    for (let j = 0; j < 4; j++) {
      const [r0, y0] = P(j / 4);
      const [r1, y1] = P((j + 1) / 4);
      const len = Math.hypot(r1 - r0, y1 - y0);
      const pitch = Math.atan2(y1 - y0, r1 - r0);
      const rm = (r0 + r1) / 2;
      out.push({
        x: x + Math.cos(a) * rm,
        y: top + (y0 + y1) / 2,
        z: z - Math.sin(a) * rm,
        rot: new Euler(0, a, pitch, "YZX"),
        len,
        w: 0.52 * (1 - j * 0.16),
      });
    }
  }
  return out;
}

// ------------------------------------------------------------------ data

const STALL = DROPOFF.stalls;
const stallX = (k: number) => STALL.x0 + STALL.pitch * (k + 0.5);
const CAR_Z = 26.2;

const PARK_TREES: TreeSpec[] = DROPOFF.trees.map((t, i) => ({
  ...t,
  h: 5.2 + (i % 2) * 0.8,
  spread: 1.9,
  seed: 400 + i,
}));
const GARDEN_TREES: TreeSpec[] = GARDEN.trees.map((t, i) => ({
  ...t,
  h: 5.6 + (i % 2) * 0.6,
  spread: 2.0,
  seed: 500 + i,
}));
/** Pohon trembesi besar di luar kaca Studio Fashion (foto 58, 60). */
const FASHION_TREES: TreeSpec[] = [...FASHION.trees, ...FASHION_HALL.trees].map((t, i) => ({
  x: t.x,
  z: t.z,
  h: t.h,
  spread: t.h > 7 ? 3.0 : 2.4,
  seed: 800 + i,
}));

/** Semak rapat di kaki kaca Studio Fashion supaya kaca penuh hijau dari bawah. */
const FASHION_SHRUBS: Lump[] = (() => {
  const r = rng(880);
  const R = FASHION.rect;
  const out: Lump[] = [];
  const tone = (i: number) => (i % 3 === 0 ? "#5c9a45" : i % 3 === 1 ? LEAF_GREEN : "#6aa548");
  // Berhenti sebelum kanopi ujung koridor (foto 61) supaya semak tidak naik ke lantainya.
  for (let z = R.z0 - 2.5; z <= R.z1 - 1.2; z += 0.85) {
    out.push({
      x: -29.2 - r() * 0.3,
      y: 0.45,
      z,
      s: 0.75 + r() * 0.25,
      h: 0.9,
      color: tone(out.length),
    });
    out.push({
      x: -30.2 - r() * 0.4,
      y: 1.3,
      z: z + 0.4,
      s: 1.0 + r() * 0.3,
      h: 1.0,
      color: tone(out.length),
    });
  }
  // Pagar semak melintang di depan ujung koridor, di belakang hidran merah.
  const hg = FASHION_HALL.hedge;
  for (let z = hg.z0; z <= hg.z1; z += 0.62) {
    out.push({
      x: hg.x + (r() - 0.5) * 0.2,
      y: 0.5,
      z,
      s: 0.62 + r() * 0.12,
      h: 1.0,
      color: tone(out.length),
    });
    out.push({
      x: hg.x - 0.25 + (r() - 0.5) * 0.2,
      y: 1.0,
      z: z + 0.3,
      s: 0.5 + r() * 0.1,
      h: 0.9,
      color: tone(out.length),
    });
  }
  for (let x = R.x0; x <= R.x1 + 0.5; x += 0.85) {
    out.push({
      x,
      y: 0.45,
      z: -32.2 - r() * 0.3,
      s: 0.75 + r() * 0.25,
      h: 0.9,
      color: tone(out.length),
    });
    out.push({
      x: x + 0.4,
      y: 1.3,
      z: -33.1 - r() * 0.4,
      s: 1.0 + r() * 0.3,
      h: 1.0,
      color: tone(out.length),
    });
  }
  return out;
})();
/** Pohon rindang di tepi plaza kaki gedung tertinggi (foto 68). */
const TOWER_TREES: TreeSpec[] = TOWER_BASE.trees.map((t, i) => ({
  ...t,
  h: 5.4 + (i % 3) * 0.6,
  spread: 2.1,
  seed: 950 + i,
}));
const ALL_TREES = [...PARK_TREES, ...GARDEN_TREES, ...FASHION_TREES, ...TOWER_TREES];

/** Semak hijau rapat di planter beton plaza (foto 67, 68). */
const PLANTER_SHRUBS: Lump[] = TOWER_BASE.planters.flatMap((p, pi) => {
  const r = rng(960 + pi);
  const out: Lump[] = [];
  const tone = (i: number) => (i % 3 === 0 ? "#5c9a45" : i % 3 === 1 ? LEAF_GREEN : "#6aa548");
  for (let x = p.x0 + 0.45; x <= p.x1 - 0.4; x += 0.7)
    for (let z = p.z0 + 0.45; z <= p.z1 - 0.4; z += 0.7) {
      if (r() < 0.35) continue;
      out.push({
        x: x + (r() - 0.5) * 0.2,
        y: 0.75 + r() * 0.1,
        z: z + (r() - 0.5) * 0.2,
        s: 0.42 + r() * 0.12,
        h: 0.85,
        color: tone(out.length),
      });
    }
  return out;
});
const TREE_LUMPS: Lump[] = ALL_TREES.flatMap((t) =>
  crownLumps(t.x, t.z, t.h * 0.78, t.spread, t.seed),
);

const PALM_H = [5.4, 6.2, 5.8, 4.8, 5.2];
const PALMS = DROPOFF.palms.map((p, i) => ({ ...p, h: PALM_H[i % PALM_H.length]!, seed: 600 + i }));
const FRONDS: Frond[] = PALMS.flatMap((p) => palmFronds(p.x, p.z, p.h, p.seed));

/** Tanaman berdaun runcing (bromelia) di antara semak, foto 33. */
type Blade = { x: number; y: number; z: number; rot: Euler; len: number; color: string };
const SPIKY: Blade[] = GARDEN.bushes
  .filter((_, i) => i % 6 === 2)
  .flatMap((b, pi) => {
    const r = rng(700 + pi);
    const color = pi % 3 === 0 ? "#9a3b4c" : pi % 3 === 1 ? "#7fa33a" : "#5f8f3a";
    const cx = b.x + (r() - 0.5) * 0.4;
    const cz = b.z + (r() - 0.5) * 0.4;
    return Array.from({ length: 14 }, (_, k) => {
      const a = (k / 14) * Math.PI * 2 + r() * 0.3;
      const tilt = 0.35 + r() * 0.6;
      const len = 0.55 + r() * 0.3;
      const dx = -Math.sin(tilt) * Math.cos(a);
      const dy = Math.cos(tilt);
      const dz = Math.sin(tilt) * Math.sin(a);
      return {
        x: cx + (dx * len) / 2,
        y: 0.05 + (dy * len) / 2,
        z: cz + (dz * len) / 2,
        rot: new Euler(0, a, tilt, "YZX"),
        len,
        color,
      };
    });
  });

/** Hanjuang merah (cordyline) di planter plaza: daun lebar merah tua (foto 67, 68). */
const CORDYLINE: Blade[] = TOWER_BASE.planters.flatMap((p, pi) => {
  const r = rng(980 + pi);
  const out: Blade[] = [];
  const n = Math.max(2, Math.round(((p.x1 - p.x0) * (p.z1 - p.z0)) / 3.5));
  for (let k = 0; k < n; k++) {
    const cx = p.x0 + 0.5 + r() * (p.x1 - p.x0 - 1);
    const cz = p.z0 + 0.5 + r() * (p.z1 - p.z0 - 1);
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2 + r() * 0.4;
      const tilt = 0.25 + r() * 0.7;
      const len = 0.6 + r() * 0.35;
      out.push({
        x: cx - (Math.sin(tilt) * Math.cos(a) * len) / 2,
        y: 0.55 + r() * 0.25 + (Math.cos(tilt) * len) / 2,
        z: cz + (Math.sin(tilt) * Math.sin(a) * len) / 2,
        rot: new Euler(0, a, tilt, "YZX"),
        len,
        color: j % 3 === 0 ? "#5e1a2c" : j % 3 === 1 ? "#7a2437" : "#4a2a2f",
      });
    }
  }
  return out;
});

/** Pot tanaman di selasar atrium dan pulau tanaman di lantai bawah. */
const LOWER = ATRIUM.lowerY;
const ISLANDS = [
  { x: -17.6, z: 2.6, w: 2.8, d: 1.4 },
  { x: -23.35, z: 6.5, w: 0.9, d: 4.0 },
];
const ATRIUM_LUMPS: Lump[] = [
  ...ATRIUM.pots.flatMap((p, i) => {
    const r = rng(800 + i);
    return [0, 1].map((k) => ({
      x: p.x + (k ? 0.12 : -0.1),
      y: 0.78 + k * 0.18,
      z: p.z + (r() - 0.5) * 0.2,
      s: 0.34 - k * 0.06,
      h: 0.9,
      color: k ? "#5c9a45" : LEAF_GREEN,
    }));
  }),
  ...ISLANDS.flatMap((isl, i) => {
    const r = rng(900 + i);
    const n = Math.round((isl.w * isl.d) / 0.45);
    return Array.from({ length: n }, (_, k) => ({
      x: isl.x + (r() - 0.5) * (isl.w - 0.5),
      y: LOWER + 0.5 + r() * 0.1,
      z: isl.z + (r() - 0.5) * (isl.d - 0.5),
      s: 0.32 + r() * 0.12,
      h: 0.8,
      color: k % 3 === 0 ? "#a0384b" : k % 2 ? "#5c9a45" : LEAF_GREEN,
    }));
  }),
];
const ATRIUM_TREE: TreeSpec = { x: -17.0, z: 2.6, h: 3.2, spread: 1.0, seed: 950 };
const ATRIUM_TREE_LUMPS = crownLumps(
  ATRIUM_TREE.x,
  ATRIUM_TREE.z,
  LOWER + ATRIUM_TREE.h * 0.8,
  ATRIUM_TREE.spread,
  ATRIUM_TREE.seed,
);

const A_VOID = ATRIUM.void;
const A_TOP = ATRIUM.height * ATRIUM.floors;

// ------------------------------------------------------------------ komponen

export function SiteDetails() {
  const leafTex = useMemo(() => surfaceMaps("foliage", 3, 1.5, 1), []);
  const coneTex = useMemo(() => surfaceMaps("foliage", 2, 2, 1), []);
  const tex = useMemo(
    () => ({
      dropOff: signTexture("DROP OFF", "#f1f1ee"),
      sign1: signTexture("DROP OFF", "#ffffff", "#0b4f9c"),
      sign2: signTexture("ANTAR JEMPUT", "#ffffff", "#0b4f9c"),
      wet: signTexture("LANTAI BASAH", "#1b1b1b", "#f5c518"),
      banner: posterTexture("Selamat Datang BINUSIAN", "#ffffff", "#0b4f9c"),
      bannerText: signTexture("BINUS UNIVERSITY", "#ffffff", "#0b4f9c"),
    }),
    [],
  );
  const lumps = [
    ...TREE_LUMPS,
    ...ATRIUM_LUMPS,
    ...ATRIUM_TREE_LUMPS,
    ...FASHION_SHRUBS,
    ...PLANTER_SHRUBS,
  ];

  return (
    <group>
      {/* ---------------- Parkir: marka kuning, stopper, mobil ---------------- */}
      {Array.from({ length: STALL.count + 1 }, (_, k) => (
        <mesh
          key={`l${k}`}
          rotation-x={-Math.PI / 2}
          position={[STALL.x0 + k * STALL.pitch, 0.014, (STALL.z0 + STALL.z1) / 2]}
        >
          <planeGeometry args={[0.1, STALL.z1 - STALL.z0]} />
          <meshStandardMaterial color="#e2b33c" roughness={0.8} />
        </mesh>
      ))}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[STALL.x0 + (STALL.pitch * STALL.count) / 2, 0.014, STALL.z0]}
      >
        <planeGeometry args={[STALL.pitch * STALL.count + 0.1, 0.1]} />
        <meshStandardMaterial color="#e2b33c" roughness={0.8} />
      </mesh>
      {Array.from({ length: STALL.count }, (_, k) => (
        <mesh key={`s${k}`} position={[stallX(k), 0.07, STALL.z1 - 0.35]}>
          <boxGeometry args={[1.5, 0.14, 0.16]} />
          <meshStandardMaterial color="#c9c7c0" roughness={0.9} />
        </mesh>
      ))}
      {DROPOFF.cars.map((c) => (
        <Car
          key={c.k}
          x={stallX(c.k)}
          z={CAR_Z}
          rot={"rev" in c && c.rev ? Math.PI : 0}
          color={c.color}
          suv={"suv" in c && c.suv}
        />
      ))}
      <Car x={DROPOFF.dropCar.x} z={DROPOFF.dropCar.z} rot={Math.PI / 2} color="#f2f2f0" suv />

      {/* ---------------- Jalan: zebra cross, tulisan DROP OFF, trotoar ---------------- */}
      {[18.95, 19.95, 20.95, 21.95, 22.95].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[DROPOFF.crossing.x, 0.018, z]}>
          <planeGeometry args={[DROPOFF.crossing.w, 0.5]} />
          <meshStandardMaterial color="#f1f1ee" roughness={0.7} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[-6.5, 0.018, 22.6]}>
        <planeGeometry args={[3.6, 0.45]} />
        <meshStandardMaterial map={tex.dropOff} transparent roughness={0.7} />
      </mesh>
      {[
        [-12, -DROPOFF.crossing.w / 2 - 0.1],
        [DROPOFF.crossing.w / 2 + 0.1, 24],
      ].map(([x0, x1]) => (
        <mesh key={x0} position={[(x0! + x1!) / 2, 0.06, 18.45]}>
          <boxGeometry args={[x1! - x0!, 0.12, 0.18]} />
          <meshStandardMaterial color="#b8b8b2" roughness={0.8} />
        </mesh>
      ))}
      {DROPOFF.bollards.map((b) => (
        <group key={b.x} position={[b.x, 0, b.z]}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.8, 12]} />
            <meshStandardMaterial color="#b9bdc2" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.82, 0]}>
            <sphereGeometry args={[0.07, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#b9bdc2" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Papan DROP OFF di tiang, menghadap jalan */}
      <group position={[-10.7, 0, 18.3]}>
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 2.5, 8]} />
          <meshStandardMaterial color="#8d9399" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.35, 0.03]}>
          <boxGeometry args={[1.4, 0.5, 0.03]} />
          <meshStandardMaterial color="#0b4f9c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.45, 0.047]}>
          <planeGeometry args={[1.3, 0.1625]} />
          <meshStandardMaterial map={tex.sign1} roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.25, 0.047]}>
          <planeGeometry args={[1.1, 0.1375]} />
          <meshStandardMaterial map={tex.sign2} roughness={0.5} />
        </mesh>
      </group>

      {/* ---------------- Lampu jalan ---------------- */}
      {DROPOFF.lamps.map((l, i) => {
        const dir = l.z < 24 ? 1 : -1;
        return (
          <group key={i} position={[l.x, 0, l.z]}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.05, 0.08, 6, 10]} />
              <meshStandardMaterial color="#5a5f66" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 5.95, dir * 0.45]}>
              <boxGeometry args={[0.06, 0.06, 0.9]} />
              <meshStandardMaterial color="#5a5f66" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 5.9, dir * 0.95]}>
              <boxGeometry args={[0.28, 0.1, 0.55]} />
              <meshStandardMaterial color="#4a4f56" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0, 5.845, dir * 0.95]}>
              <boxGeometry args={[0.22, 0.012, 0.45]} />
              <meshStandardMaterial color="#eef0f2" roughness={0.3} />
            </mesh>
          </group>
        );
      })}

      {/* ---------------- Pohon rindang, palem, cemara ---------------- */}
      {ALL_TREES.map((t) => (
        <Trunk key={`${t.x}:${t.z}`} {...t} />
      ))}
      <group position={[ATRIUM_TREE.x, LOWER, ATRIUM_TREE.z]}>
        <Trunk {...ATRIUM_TREE} x={0} z={0} />
      </group>
      <Instances limit={lumps.length} geometry={BUSH_GEO}>
        <meshStandardMaterial {...leafTex} roughness={0.8} />
        {lumps.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.y, b.z]}
            scale={[b.s, b.s * b.h, b.s]}
            rotation-y={i * 1.3}
            color={b.color}
          />
        ))}
      </Instances>
      {PALMS.map((p) => (
        <group key={`${p.x}:${p.z}`} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.h / 2, 0]} rotation-z={0.04}>
            <cylinderGeometry args={[0.15, 0.22, p.h, 10]} />
            <meshStandardMaterial color="#8b7b63" roughness={0.9} />
          </mesh>
          <mesh position={[0.1, p.h, 0]}>
            <sphereGeometry args={[0.24, 10, 8]} />
            <meshStandardMaterial color="#6d7a3a" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Instances limit={FRONDS.length}>
        <sphereGeometry args={[1, 8, 4]} />
        <meshStandardMaterial {...leafTex} color="#6f9a3e" roughness={0.8} userData={VLIGHT_FLAT} />
        {FRONDS.map((f, i) => (
          <Instance
            key={i}
            position={[f.x, f.y, f.z]}
            rotation={f.rot}
            scale={[f.len * 0.58, 0.03, f.w / 2]}
          />
        ))}
      </Instances>
      <Instances limit={DROPOFF.conifers.length}>
        <coneGeometry args={[0.48, 1.8, 12]} />
        <meshStandardMaterial {...coneTex} color="#4a7a3a" roughness={0.85} />
        {DROPOFF.conifers.map((x, i) => (
          <Instance
            key={x}
            position={[x, 0.95 + (i % 3) * 0.1, 29.6]}
            scale={[1, 1 + (i % 3) * 0.12, 1]}
          />
        ))}
      </Instances>
      <mesh rotation-x={-Math.PI / 2} position={[5, 0.012, 30.4]}>
        <planeGeometry args={[40, 3.4]} />
        <meshStandardMaterial color="#5f7d3c" roughness={1} />
      </mesh>

      {/* ---------------- Taman: lampu taman, tanaman runcing ---------------- */}
      <Instances limit={GARDEN.lights.length}>
        <boxGeometry args={[0.12, 0.66, 0.12]} />
        <meshStandardMaterial color="#3b3f45" metalness={0.3} roughness={0.5} />
        {GARDEN.lights.map((l, i) => (
          <Instance key={i} position={[l.x, 0.33, l.z]} />
        ))}
      </Instances>
      <Instances limit={GARDEN.lights.length}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
        <meshStandardMaterial color="#f4f4ef" roughness={0.3} />
        {GARDEN.lights.map((l, i) => (
          <Instance key={i} position={[l.x, 0.71, l.z]} />
        ))}
      </Instances>
      <Instances limit={GARDEN.lights.length}>
        <boxGeometry args={[0.17, 0.04, 0.17]} />
        <meshStandardMaterial color="#3b3f45" metalness={0.3} roughness={0.5} />
        {GARDEN.lights.map((l, i) => (
          <Instance key={i} position={[l.x, 0.78, l.z]} />
        ))}
      </Instances>
      <Instances limit={SPIKY.length}>
        <sphereGeometry args={[1, 5, 6]} />
        <meshStandardMaterial roughness={0.7} userData={VLIGHT_FLAT} />
        {SPIKY.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.y, b.z]}
            rotation={b.rot}
            scale={[0.045, b.len / 2, 0.012]}
            color={b.color}
          />
        ))}
      </Instances>
      <Instances limit={CORDYLINE.length}>
        <sphereGeometry args={[1, 5, 6]} />
        <meshStandardMaterial roughness={0.6} userData={VLIGHT_FLAT} />
        {CORDYLINE.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.y, b.z]}
            rotation={b.rot}
            scale={[0.075, b.len / 2, 0.012]}
            color={b.color}
          />
        ))}
      </Instances>

      {/* ---------------- Koridor beratap ---------------- */}
      {WALKWAY.bins.map((b) => (
        <group key={b.z} position={[b.x, 0, b.z]}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.2, 0.19, 0.7, 20]} />
            <meshStandardMaterial color="#b9bdc2" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <sphereGeometry args={[0.2, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#2a2d31" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <group position={[WALKWAY.desk.x, 0, WALKWAY.desk.z]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[0.6, 0.04, 1.3]} />
          <meshStandardMaterial color="#c98a45" roughness={0.5} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.36, s * 0.6]}>
            <boxGeometry args={[0.55, 0.72, 0.03]} />
            <meshStandardMaterial color="#3a3d42" metalness={0.3} roughness={0.5} />
          </mesh>
        ))}
      </group>
      <TaskChairs
        items={WALKWAY.deskChairs.map((c, i) => ({
          x: WALKWAY.desk.x + c.dx,
          z: WALKWAY.desk.z + c.dz,
          rot: Math.PI / 2 - i * 0.3,
          color: "#2a2c30",
        }))}
      />
      <group position={[WALKWAY.cone.x, 0, WALKWAY.cone.z]}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.36, 0.04, 0.36]} />
          <meshStandardMaterial color="#1f2124" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <coneGeometry args={[0.15, 0.66, 16]} />
          <meshStandardMaterial color={C.orange} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.083, 0.105, 0.12, 16]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
        </mesh>
      </group>
      <group position={[WALKWAY.wetSign.x, 0, WALKWAY.wetSign.z]} rotation-y={0.6}>
        {[-1, 1].map((s) => (
          <group key={s} position={[0, 0.32, s * 0.09]} rotation-x={s * 0.28}>
            <mesh>
              <boxGeometry args={[0.3, 0.62, 0.012]} />
              <meshStandardMaterial color="#f5c518" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.12, s * 0.007]} rotation-y={s > 0 ? 0 : Math.PI}>
              <planeGeometry args={[0.28, 0.035]} />
              <meshStandardMaterial map={tex.wet} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Speaker corong di pilar dan kamera CCTV di bawah atap (foto 35) */}
      {[0, 12].map((z) => (
        <group key={z} position={[14.2, 3.15, z]}>
          <mesh position={[-0.12, 0, 0]}>
            <boxGeometry args={[0.06, 0.12, 0.08]} />
            <meshStandardMaterial color="#e6e7e8" roughness={0.5} />
          </mesh>
          <mesh position={[-0.3, 0, 0]} rotation-z={Math.PI / 2}>
            <coneGeometry args={[0.13, 0.3, 16, 1, true]} />
            <meshStandardMaterial color="#e6e7e8" roughness={0.5} side={2} />
          </mesh>
        </group>
      ))}
      {[-6, 10].map((z) => (
        <mesh key={z} position={[12.2, WALKWAY.roofY - 0.01, z]}>
          <sphereGeometry args={[0.09, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.2} />
        </mesh>
      ))}

      {/* ---------------- Atrium: banner gantung, pot, pulau tanaman ---------------- */}
      {ATRIUM.banners.map((x) => (
        <group key={x} position={[x, A_TOP - 1.8, A_VOID.z0 + 0.6]}>
          {[-0.4, 0.4].map((dx) => (
            <mesh key={dx} position={[dx, 0.15, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.3, 4]} />
              <meshStandardMaterial color="#5a5f66" />
            </mesh>
          ))}
          <mesh rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.012, 0.012, 1.0, 8]} />
            <meshStandardMaterial color="#c3c7cc" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, -1.6, 0]}>
            <boxGeometry args={[0.95, 3.2, 0.012]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.6} />
          </mesh>
          {[1, -1].map((s) => (
            <group key={s} position={[0, 0, s * 0.008]} rotation-y={s > 0 ? 0 : Math.PI}>
              <mesh position={[0, -0.85, 0]}>
                <planeGeometry args={[0.86, 1.15]} />
                <meshStandardMaterial map={tex.banner} roughness={0.6} />
              </mesh>
              <mesh position={[0, -1.7, 0]}>
                <planeGeometry args={[0.86, 0.1075]} />
                <meshStandardMaterial map={tex.bannerText} roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {ATRIUM.pots.map((p) => (
        <mesh key={`${p.x}:${p.z}`} position={[p.x, 0.32, p.z]}>
          <cylinderGeometry args={[0.32, 0.25, 0.64, 20]} />
          <meshStandardMaterial color="#3a3d42" roughness={0.5} />
        </mesh>
      ))}
      {ISLANDS.map((isl) => (
        <group key={isl.x} position={[isl.x, LOWER, isl.z]}>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[isl.w, 0.44, isl.d]} />
            <meshStandardMaterial color="#55595f" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.445, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[isl.w - 0.12, isl.d - 0.12]} />
            <meshStandardMaterial color="#4a3b2e" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
