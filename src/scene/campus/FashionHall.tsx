"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { CORRIDOR, FASHION, FASHION_HALL, VLIGHT } from "./layout";
import { signTexture, surfaceMaps } from "./textures";
import { rng } from "./vines";

/**
 * Koridor menuju Studio Fashion (foto 61). Lantai dan plafonnya dibuat Room
 * di CampusModel; di sini dinding selatan abu gelap dengan grafis garis putih
 * bertangga, petak granit hitam dan abu terang di lantai, plafon turun di
 * sisi kaca, kisi AC besar, kanopi yang menjorok ke taman kecil di ujung
 * barat, hidran pilar merah, dan papan "lantai basah".
 */

const H = CORRIDOR.height;
const Z0 = CORRIDOR.rect.z0;
const Z1 = CORRIDOR.rect.z1;
const X0 = FASHION_HALL.x0;
const X1 = FASHION_HALL.x1;
/** Muka dalam dinding selatan koridor (dinding 15 cm berpusat di z1). */
const SOUTH = Z1 - 0.075;
const WALL_DARK = "#5c5d61";
const STRIPE = "#e3e3e0";

/**
 * Grafis dinding: baris-baris pita putih yang patah naik-turun seperti anak
 * tangga dan putus di beberapa tempat (foto 61). Tetap sama tiap kunjungan.
 */
const STRIPES = (() => {
  const r = rng(6161);
  const out: { x: number; y: number; w: number; h: number }[] = [];
  [0.55, 1.12, 1.69, 2.26].forEach((base, row) => {
    const h = 0.2;
    const STEP = 0.14;
    let x = X0 + 0.25 + r() * 0.6;
    let up = row % 2 === 0;
    let joined = false;
    while (x < X1 - 0.5) {
      const len = Math.min(0.9 + r() * 2.0, X1 - 0.3 - x);
      if (len < 0.4) break;
      if (r() < 0.38) {
        // Putus: celah sebelum pita berikutnya
        x += len * 0.5;
        joined = false;
        continue;
      }
      out.push({ x: x + len / 2, y: base + (up ? STEP : 0) + h / 2, w: len, h });
      // Sambungan tegak tempat pita naik atau turun satu anak tangga
      if (joined) out.push({ x: x + 0.03, y: base + (STEP + h) / 2, w: 0.06, h: STEP + h });
      joined = true;
      up = !up;
      x += len;
    }
  });
  return out;
})();

/** Petak granit di lantai, mengikuti nat ubin 120 x 60 cm. */
const PATCHES = (() => {
  const r = rng(6162);
  const out: { x: number; z: number; w: number; d: number; dark: boolean }[] = [];
  const cols = Math.round((X1 - X0) / 1.2);
  for (let row = 0; row < 5; row++) {
    let col = 0;
    while (col < cols) {
      const p = r();
      const dark = p < 0.17;
      const light = !dark && p < 0.27;
      if (!dark && !light) {
        col++;
        continue;
      }
      const run = Math.min(cols - col, dark ? 1 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2));
      out.push({
        x: X0 + (col + run / 2) * 1.2,
        z: Z1 - (row + 0.5) * 0.6,
        w: run * 1.2 - 0.01,
        d: 0.59,
        dark,
      });
      col += run + 1;
    }
  }
  return out;
})();

/** Bilah kisi AC (sejajar z) di tiap kisi besar plafon. */
const SLATS = FASHION_HALL.grilles.flatMap((gx) =>
  Array.from({ length: 25 }, (_, k) => ({ x: gx - 0.6 + k * 0.05, z: -17.35 })),
);

function Hydrant({ x, z }: { x: number; z: number }) {
  const red = { color: "#c62828", roughness: 0.4, metalness: 0.15 } as const;
  return (
    <group position={[x, 0, z]} rotation-y={Math.PI / 2}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.15, 0.17, 0.06, 20]} />
        <meshStandardMaterial color="#8a8d92" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.085, 0.095, 0.66, 18]} />
        <meshStandardMaterial {...red} />
      </mesh>
      <mesh position={[0, 0.74, 0]}>
        <sphereGeometry args={[0.11, 18, 12]} />
        <meshStandardMaterial {...red} />
      </mesh>
      <mesh position={[0, 0.86, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 0.08, 12]} />
        <meshStandardMaterial {...red} />
      </mesh>
      {/* Dua mulut sambungan (siamese) menghadap koridor */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.09, 0.7, 0.06]} rotation-y={s * 0.6}>
          <mesh position={[0, 0, 0.09]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.048, 0.048, 0.18, 14]} />
            <meshStandardMaterial {...red} />
          </mesh>
          <mesh position={[0, 0, 0.19]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.058, 0.058, 0.04, 14]} />
            <meshStandardMaterial color="#a01f1f" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WetFloorSign({ x, z }: { x: number; z: number }) {
  const text = useMemo(() => signTexture("LANTAI BASAH", "#1d1d1d"), []);
  return (
    <group position={[x, 0, z]} rotation-y={0.5}>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0.31, s * 0.055]} rotation-x={s * 0.18}>
          <mesh>
            <boxGeometry args={[0.3, 0.62, 0.012]} />
            <meshStandardMaterial color="#f2c230" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.06, s * 0.0065]} rotation-y={s > 0 ? 0 : Math.PI}>
            <planeGeometry args={[0.28, 0.035]} />
            <meshStandardMaterial map={text} transparent roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.08, s * 0.0065]} rotation-y={s > 0 ? 0 : Math.PI}>
            <circleGeometry args={[0.06, 3]} />
            <meshStandardMaterial color="#1d1d1d" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function FashionHall() {
  const cx0 = FASHION_HALL.canopyX0;
  const canopyW = X0 - cx0;
  const canopyZ0 = FASHION.rect.z1;
  const canopyD = Z1 - canopyZ0;
  const tex = useMemo(
    () => ({
      dark: surfaceMaps("granite", 1.2, 0.6, 1.2),
      light: surfaceMaps("graniteLight", 1.2, 0.6, 1.2),
      canopy: surfaceMaps("granite", canopyW / 2, canopyD, 1.2),
      grass: surfaceMaps("grass", 2.1, 5, 2),
    }),
    [canopyW, canopyD],
  );
  const wallLen = X1 - X0;

  return (
    <group>
      {/* Dinding selatan abu gelap (foto 61) */}
      <mesh position={[(X0 + X1) / 2, (0.12 + H) / 2, SOUTH - 0.012]} rotation-y={Math.PI}>
        <planeGeometry args={[wallLen, H - 0.12]} />
        <meshStandardMaterial color={WALL_DARK} roughness={0.85} />
      </mesh>
      {/* Grafis pita putih bertangga, sedikit menonjol dari dinding */}
      <Instances limit={STRIPES.length}>
        <boxGeometry args={[1, 1, 0.018]} />
        <meshStandardMaterial color={STRIPE} roughness={0.55} />
        {STRIPES.map((s, i) => (
          <Instance key={i} position={[s.x, s.y, SOUTH - 0.022]} scale={[s.w, s.h, 1]} />
        ))}
      </Instances>

      {/* Petak granit hitam dan abu terang di lantai abu */}
      {PATCHES.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, 0.004, p.z]}>
          <planeGeometry args={[p.w, p.d]} />
          <meshStandardMaterial
            {...(p.dark ? tex.dark : tex.light)}
            color={p.dark ? "#4a4b4f" : "#e6e8ea"}
            roughness={p.dark ? 0.12 : 0.2}
            envMapIntensity={0.8}
          />
        </mesh>
      ))}

      {/* Plafon turun di sisi kaca studio */}
      <mesh position={[(X0 + X1) / 2, H - 0.13, Z0 - 0.15 + 0.3]}>
        <boxGeometry args={[wallLen, 0.26, 0.6]} />
        <meshStandardMaterial color="#f2f2ef" roughness={0.85} />
      </mesh>

      {/* Kisi AC besar berbilah (foto 61) */}
      <Instances limit={FASHION_HALL.grilles.length}>
        <boxGeometry args={[1.36, 0.02, 0.8]} />
        <meshStandardMaterial color="#e6e7e8" roughness={0.6} />
        {FASHION_HALL.grilles.map((x) => (
          <Instance key={x} position={[x, H - 0.012, -17.35]} />
        ))}
      </Instances>
      <Instances limit={FASHION_HALL.grilles.length}>
        <planeGeometry args={[1.24, 0.68]} />
        <meshStandardMaterial color="#2f3236" roughness={0.9} />
        {FASHION_HALL.grilles.map((x) => (
          <Instance key={x} position={[x, H - 0.0235, -17.35]} rotation-x={Math.PI / 2} />
        ))}
      </Instances>
      <Instances limit={SLATS.length}>
        <boxGeometry args={[0.014, 0.035, 0.68]} />
        <meshStandardMaterial color="#d8dadc" roughness={0.5} />
        {SLATS.map((s, i) => (
          <Instance key={i} position={[s.x, H - 0.045, s.z]} rotation-z={0.5} />
        ))}
      </Instances>

      {/* Kanopi dan lantai yang menjorok ke taman kecil di ujung barat */}
      <mesh position={[cx0 + canopyW / 2, H + 0.15, canopyZ0 + canopyD / 2]}>
        <boxGeometry args={[canopyW, 0.3, canopyD]} />
        <meshStandardMaterial color="#efefec" roughness={0.8} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[cx0 + canopyW / 2, 0, canopyZ0 + canopyD / 2]}>
        <planeGeometry args={[canopyW, canopyD]} />
        <meshStandardMaterial {...tex.canopy} roughness={0.2} envMapIntensity={0.6} />
      </mesh>
      <mesh position={[cx0 - 0.05, -0.02, canopyZ0 + canopyD / 2]} userData={VLIGHT}>
        <boxGeometry args={[0.12, 0.1, canopyD + 0.1]} />
        <meshStandardMaterial color="#8d9096" roughness={0.7} />
      </mesh>
      <Instances limit={2}>
        <cylinderGeometry args={[0.1, 0.1, 0.03, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8ee"
          emissiveIntensity={9}
          toneMapped={false}
        />
        {[-18.2, -16.9].map((z) => (
          <Instance key={z} position={[cx0 + canopyW / 2, H - 0.012, z]} />
        ))}
      </Instances>

      {/* Bedeng rumput di antara kanopi dan pagar semak */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[(cx0 - 0.12 + FASHION_HALL.hedge.x - 0.8) / 2, -0.008, -17.5]}
      >
        <planeGeometry args={[cx0 - 0.12 - (FASHION_HALL.hedge.x - 0.8), 5]} />
        <meshStandardMaterial {...tex.grass} roughness={0.95} />
      </mesh>
      {FASHION_HALL.hydrants.map((h) => (
        <Hydrant key={h.z} x={h.x} z={h.z} />
      ))}

      <WetFloorSign x={FASHION_HALL.wetSign.x} z={FASHION_HALL.wetSign.z} />
    </group>
  );
}
