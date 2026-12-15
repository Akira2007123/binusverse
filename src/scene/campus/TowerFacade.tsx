"use client";

import { Instance, Instances } from "@react-three/drei";
import { FLOOR_H } from "./Building";
import { COURTYARD, VLIGHT } from "./layout";
import { type CurtainLine, VineCurtain, rng } from "./vines";

/**
 * Fasad gedung tertinggi dilihat dari parkiran (foto 62): kotak-kotak beton
 * putih bertumpuk dan bergeser, celah abu di antaranya dengan tirai tanaman
 * rambat, panel putih tinggi berpola garis gelap putus-putus, dan blok bawah
 * berbalkon (pelat putih, pagar mendatar, kolom). Muka selatan gedung selatan
 * taman (menghadap jalan drop-off dan parkir) ikut diberi bahasa yang sama.
 */

const T = COURTYARD.tower;
const S = COURTYARD.south;
const F = FLOOR_H;
const WHITE = "#ecebe7";
const RECESS = "#8b8e92";
const SLOT = "#2f3338";

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

// ------------------------------------------------------------ menara, muka selatan

const TZ = T.z1;
/** Kotak putih bertumpuk di kiri muka selatan, bergeser kiri-kanan (foto 62). */
const STACK: Box[] = [
  { x0: 41.7, x1: 48.8, y0: 6 * F, y1: 8 * F, z0: TZ, z1: TZ + 1.2 },
  { x0: 42.3, x1: 49.3, y0: 10 * F, y1: 12 * F, z0: TZ, z1: TZ + 1.2 },
  { x0: 41.7, x1: 48.6, y0: 14 * F, y1: 16 * F, z0: TZ, z1: TZ + 1.2 },
  { x0: 42.3, x1: 49.3, y0: 18 * F, y1: 20 * F, z0: TZ, z1: TZ + 1.2 },
];
/** Celah abu di antara kotak (dan di bawah kotak terbawah). */
const BAYS: Box[] = [
  { x0: 41.6, x1: 46, y0: 4 * F, y1: 6 * F, z0: TZ, z1: TZ + 0.66 },
  { x0: 41.6, x1: 49.2, y0: 8 * F, y1: 10 * F, z0: TZ, z1: TZ + 0.66 },
  { x0: 41.6, x1: 49.2, y0: 12 * F, y1: 14 * F, z0: TZ, z1: TZ + 0.66 },
  { x0: 41.6, x1: 49.2, y0: 16 * F, y1: 18 * F, z0: TZ, z1: TZ + 0.66 },
];
/** Panel putih tinggi di kanan dengan gugus garis gelap. */
const TALL: Box = { x0: 49.2, x1: 56.2, y0: 6 * F, y1: 20 * F, z0: TZ, z1: TZ + 0.95 };
/** Blok bawah berbalkon (6 lantai) di depan kaki menara, timur gedung selatan. */
const BALC = { x0: 46, x1: 56.1, z0: TZ, z1: TZ + 2.6, floors: 6, cols: [46.25, 51.05, 55.85] };

// ------------------------------------------------------------ gedung selatan, muka selatan

const SZ = S.z1;
/** Panel putih bergaris gelap di ujung barat (dekat drop-off). */
const SW_PANEL: Box = { x0: S.x0, x1: 24, y0: F, y1: 4 * F, z0: SZ, z1: SZ + 0.35 };
/** Balkon di tengah. */
const SW_BALC = {
  x0: 24,
  x1: 34.2,
  z0: SZ,
  z1: SZ + 1.1,
  floors: [1, 2, 3],
  fins: [24.2, 29.1, 34],
};
/** Ceruk abu bertirai tanaman di timur, dibingkai putih. */
const SW_BAY: Box = { x0: 34.2, x1: S.x1, y0: F, y1: 4 * F, z0: SZ, z1: SZ + 0.6 };

/** Gugus garis gelap: tiga baris batang pendek yang bergeser (foto 62). */
export function dashCluster(seed: number, x0: number, x1: number, cy: number) {
  const r = rng(seed);
  const out: { x: number; y: number; w: number }[] = [];
  for (const dy of [0.55, 0, -0.55]) {
    let x = x0 + r() * 0.8;
    while (x < x1 - 0.5) {
      const w = Math.min(0.5 + r() * 1.1, x1 - x);
      if (r() > 0.15) out.push({ x: x + w / 2, y: cy + dy, w });
      x += w + 0.2 + r() * 0.45;
    }
  }
  return out;
}

const TOWER_DASHES = [1, 3, 5, 7, 9, 11, 13].flatMap((k, i) =>
  dashCluster(6200 + i, TALL.x0 + 1.0, TALL.x1 - 0.8, TALL.y0 + k * F),
);
const SW_DASHES = [
  ...dashCluster(6210, SW_PANEL.x0 + 0.8, SW_PANEL.x1 - 0.6, 2 * F),
  ...dashCluster(6211, SW_PANEL.x0 + 1.6, SW_PANEL.x1 - 1.2, 3.2 * F),
];
/** Pita jendela gelap di kotak bertumpuk dan di dinding ceruk. */
const STRIPS: Box[] = [
  ...STACK.map((b) => ({
    x0: b.x0 + 0.8,
    x1: b.x1 - 0.8,
    y0: b.y1 - 1.6,
    y1: b.y1 - 0.6,
    z0: b.z1,
    z1: b.z1 + 0.02,
  })),
  ...BAYS.flatMap((b) =>
    [b.y0 + 0.9, b.y0 + F + 0.9].map((y) => ({
      x0: b.x0 + 0.5,
      x1: b.x1 - 0.5,
      y0: y,
      y1: y + 1.5,
      z0: b.z1,
      z1: b.z1 + 0.02,
    })),
  ),
  ...[1, 2, 3].map((f) => ({
    x0: SW_BAY.x0 + 1.2,
    x1: SW_BAY.x1 - 0.8,
    y0: f * F + 0.9,
    y1: f * F + 2.4,
    z0: SW_BAY.z1,
    z1: SW_BAY.z1 + 0.02,
  })),
];

/** Tirai tanaman yang turun dari tepi bawah tiap kotak ke celah di bawahnya. */
const CURTAINS: CurtainLine[] = [
  ...BAYS.map((b, i) => ({
    seed: 6300 + i,
    x0: b.x0 + 0.3,
    z0: TZ + 1.28,
    x1: Math.min(b.x1, STACK[i]!.x1) - 0.3,
    z1: TZ + 1.28,
    y: b.y1 - 0.05,
    min: 3.2,
    max: 6.2,
  })),
  {
    seed: 6310,
    x0: SW_BAY.x0 + 0.6,
    z0: SZ + 0.7,
    x1: SW_BAY.x1 - 0.4,
    z1: SZ + 0.7,
    y: 4 * F - 0.1,
    min: 3.0,
    max: 5.4,
  },
  {
    seed: 6311,
    x0: SW_BAY.x0 + 0.6,
    z0: SZ + 0.7,
    x1: SW_BAY.x1 - 0.4,
    z1: SZ + 0.7,
    y: 2.4 * F,
    min: 2.2,
    max: 3.8,
  },
];

function boxArgs(b: Box) {
  return {
    position: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2] as [number, number, number],
    args: [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0] as [number, number, number],
  };
}

function Solid({ b, color, vlight }: { b: Box; color: string; vlight?: boolean }) {
  const { position, args } = boxArgs(b);
  return (
    <mesh position={position} userData={vlight ? VLIGHT : undefined}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

/** Pelat balkon + pagar mendatar putih untuk satu lantai. */
function Balcony({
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
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  return (
    <group>
      <mesh position={[cx, y - 0.12, (z0 + z1) / 2]} userData={VLIGHT}>
        <boxGeometry args={[w, 0.24, z1 - z0]} />
        <meshStandardMaterial color={WHITE} roughness={0.8} />
      </mesh>
      <mesh position={[cx, y + 0.12, z1 - 0.06]} userData={VLIGHT}>
        <boxGeometry args={[w, 0.24, 0.12]} />
        <meshStandardMaterial color={WHITE} roughness={0.8} />
      </mesh>
      {[0.55, 0.95].map((h) => (
        <mesh key={h} position={[cx, y + h, z1 - 0.06]} userData={VLIGHT}>
          <boxGeometry args={[w, 0.07, 0.07]} />
          <meshStandardMaterial color="#f4f4f1" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function TowerFacade() {
  return (
    <group>
      {/* Menara: kotak bertumpuk, celah abu, panel tinggi bergaris */}
      {STACK.map((b, i) => (
        <Solid key={`s${i}`} b={b} color={WHITE} />
      ))}
      {BAYS.map((b, i) => (
        <Solid key={`b${i}`} b={b} color={RECESS} />
      ))}
      <Solid b={TALL} color={WHITE} />
      {/* Lis putih di atas panel tinggi, menutup ujung atas menara */}
      <Solid
        b={{ x0: 41.5, x1: 56.2, y0: 16 * F, y1: 16 * F + 0.5, z0: TZ, z1: TZ + 1.25 }}
        color={WHITE}
        vlight
      />

      {/* Blok bawah berbalkon */}
      {Array.from({ length: BALC.floors }, (_, i) => (
        <Balcony key={i} x0={BALC.x0} x1={BALC.x1} z0={BALC.z0} z1={BALC.z1} y={(i + 1) * F} />
      ))}
      {BALC.cols.map((x) => (
        <mesh key={x} position={[x, (BALC.floors * F) / 2, BALC.z1 - 0.3]} userData={VLIGHT}>
          <boxGeometry args={[0.45, BALC.floors * F, 0.45]} />
          <meshStandardMaterial color={WHITE} roughness={0.8} />
        </mesh>
      ))}
      <Solid
        b={{
          x0: BALC.x0,
          x1: BALC.x1,
          y0: BALC.floors * F,
          y1: BALC.floors * F + 0.9,
          z0: BALC.z0,
          z1: BALC.z1,
        }}
        color={WHITE}
        vlight
      />

      {/* Gedung selatan: panel bergaris, balkon, ceruk bertirai */}
      <Solid b={SW_PANEL} color={WHITE} />
      {SW_BALC.floors.map((f) => (
        <Balcony
          key={f}
          x0={SW_BALC.x0}
          x1={SW_BALC.x1}
          z0={SW_BALC.z0}
          z1={SW_BALC.z1}
          y={f * F}
        />
      ))}
      {SW_BALC.fins.map((x) => (
        <mesh key={x} position={[x, 2.5 * F, SW_BALC.z1 - 0.2]} userData={VLIGHT}>
          <boxGeometry args={[0.36, 3 * F, 0.4]} />
          <meshStandardMaterial color={WHITE} roughness={0.8} />
        </mesh>
      ))}
      <Solid b={SW_BAY} color={RECESS} />
      {/* Bingkai putih ceruk: atas dan dua sisi menonjol */}
      <Solid
        b={{ x0: SW_BAY.x0, x1: SW_BAY.x1, y0: 4 * F - 0.7, y1: 4 * F, z0: SZ, z1: SZ + 1.0 }}
        color={WHITE}
        vlight
      />
      {[SW_BAY.x0 + 0.2, SW_BAY.x1 - 0.2].map((x) => (
        <Solid
          key={x}
          b={{ x0: x - 0.2, x1: x + 0.2, y0: F, y1: 4 * F, z0: SZ, z1: SZ + 1.0 }}
          color={WHITE}
          vlight
        />
      ))}

      {/* Pita jendela gelap */}
      <Instances limit={STRIPS.length}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#2c3440" roughness={0.2} metalness={0.3} />
        {STRIPS.map((b, i) => {
          const { position, args } = boxArgs(b);
          return <Instance key={i} position={position} scale={args} />;
        })}
      </Instances>
      {/* Garis gelap putus-putus (foto 62) */}
      <Instances limit={TOWER_DASHES.length + SW_DASHES.length}>
        <boxGeometry args={[1, 0.3, 0.04]} />
        <meshStandardMaterial color={SLOT} roughness={0.5} />
        {TOWER_DASHES.map((d, i) => (
          <Instance key={`t${i}`} position={[d.x, d.y, TALL.z1 + 0.01]} scale={[d.w, 1, 1]} />
        ))}
        {SW_DASHES.map((d, i) => (
          <Instance key={`w${i}`} position={[d.x, d.y, SW_PANEL.z1 + 0.01]} scale={[d.w, 1, 1]} />
        ))}
      </Instances>

      <VineCurtain lines={CURTAINS} color="#7fae55" />
    </group>
  );
}
