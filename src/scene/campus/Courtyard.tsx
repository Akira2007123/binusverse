"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { ExtrudeGeometry, Path, Shape } from "three";
import { FLOOR_H, TOWER_TOP } from "./Building";
import { COURTYARD, GARDEN, VLIGHT, colonnadeColumns } from "./layout";
import { signTexture, surfaceMaps } from "./textures";
import { type CurtainLine, VineCurtain } from "./vines";

/**
 * Ujung timur taman seperti foto 57: huruf BINUS berwarna, gedung penghubung
 * satu lantai berkaca di belakangnya, menara tertinggi dengan inti beton
 * bertaman gantung di tiap lantai, gedung selatan bertirai tanaman lebat,
 * dan selasar berpilar di kaki gedung utara. Kulit gedungnya ada di Building.
 */

const L = COURTYARD.link;
const T = COURTYARD.tower;
const K = COURTYARD.core;
const S = COURTYARD.south;
const N = COURTYARD.colonnade;
/** Muka barat menara (menghadap taman) dan muka depan inti betonnya. */
const TX = T.x0;
const CORE_X = TX - K.out;
/** Lantai menara yang terlihat di atas gedung penghubung. */
const TOWER_FLOORS = Array.from({ length: T.floors - 1 }, (_, i) => i + 2).filter(
  (f) => f * FLOOR_H < TOWER_TOP - 1,
);
/** Kaca selasar utara mundur dari muka gedung utara. */
const COLONNADE_GLASS_Z = -12.4;
const NORTH_FACE_Z = -10.2;
/** Downlight selasar: satu di tengah tiap jarak antarpilar. */
const COLONNADE_COLS = colonnadeColumns();
const COLONNADE_LAMPS = COLONNADE_COLS.slice(1).map(
  (c, i) => (c.x + (COLONNADE_COLS[i]?.x ?? c.x)) / 2,
);

// ---------------------------------------------------------------- huruf BINUS

const LH = 1.7;
const ST = 0.36;
const DEPTH = 0.32;

function letterShape(ch: string): { shape: Shape; w: number } {
  const s = new Shape();
  if (ch === "I") {
    s.moveTo(0, 0);
    s.lineTo(ST, 0);
    s.lineTo(ST, LH);
    s.lineTo(0, LH);
    s.closePath();
    return { shape: s, w: ST };
  }
  if (ch === "N") {
    const w = 1.15;
    s.moveTo(0, 0);
    s.lineTo(ST, 0);
    s.lineTo(ST, LH * 0.6);
    s.lineTo(w - ST, 0);
    s.lineTo(w, 0);
    s.lineTo(w, LH);
    s.lineTo(w - ST, LH);
    s.lineTo(w - ST, LH * 0.4);
    s.lineTo(ST, LH);
    s.lineTo(0, LH);
    s.closePath();
    return { shape: s, w };
  }
  if (ch === "U") {
    const w = 1.1;
    const r = w / 2;
    s.moveTo(0, LH);
    s.lineTo(0, r);
    s.absarc(r, r, r, Math.PI, Math.PI * 2, false);
    s.lineTo(w, LH);
    s.lineTo(w - ST, LH);
    s.lineTo(w - ST, r);
    s.absarc(r, r, r - ST, 0, Math.PI, true);
    s.lineTo(ST, LH);
    s.closePath();
    return { shape: s, w };
  }
  if (ch === "B") {
    const w = 1.05;
    const mid = LH * 0.52;
    const cxl = w * 0.52;
    const cxu = w * 0.48;
    const wu = w - 0.07;
    s.moveTo(0, 0);
    s.lineTo(cxl, 0);
    s.absellipse(cxl, mid / 2, w - cxl, mid / 2, -Math.PI / 2, Math.PI / 2, false, 0);
    s.lineTo(cxu, mid);
    s.absellipse(
      cxu,
      (mid + LH) / 2,
      wu - cxu,
      (LH - mid) / 2,
      -Math.PI / 2,
      Math.PI / 2,
      false,
      0,
    );
    s.lineTo(0, LH);
    s.closePath();
    const lo = new Path();
    const loTop = mid - ST / 2;
    lo.moveTo(ST, ST);
    lo.lineTo(cxl, ST);
    lo.absellipse(
      cxl,
      (ST + loTop) / 2,
      w - ST - cxl,
      (loTop - ST) / 2,
      -Math.PI / 2,
      Math.PI / 2,
      false,
      0,
    );
    lo.lineTo(ST, loTop);
    lo.closePath();
    const up = new Path();
    const upBot = mid + ST / 2;
    up.moveTo(ST, upBot);
    up.lineTo(cxu, upBot);
    up.absellipse(
      cxu,
      (upBot + LH - ST) / 2,
      wu - ST - cxu,
      (LH - ST - upBot) / 2,
      -Math.PI / 2,
      Math.PI / 2,
      false,
      0,
    );
    up.lineTo(ST, LH - ST);
    up.closePath();
    s.holes.push(lo, up);
    return { shape: s, w };
  }
  // S: garis tengah dua lengkung elips, ditebalkan ke kiri dan kanan.
  const w = 1.05;
  const rx = (w - ST) / 2;
  const ry = (LH - ST) / 4;
  const cx = w / 2;
  const cyU = LH - ST / 2 - ry;
  const cyL = ST / 2 + ry;
  const center: [number, number][] = [];
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const a = 0.3 + ((Math.PI * 1.5 - 0.3) * i) / n;
    center.push([cx + rx * Math.cos(a), cyU + ry * Math.sin(a)]);
  }
  for (let i = 1; i <= n; i++) {
    const a = Math.PI / 2 - ((Math.PI * 1.5 - 0.3) * i) / n;
    center.push([cx + rx * Math.cos(a), cyL + ry * Math.sin(a)]);
  }
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  center.forEach((p, i) => {
    const q = center[Math.min(i + 1, center.length - 1)]!;
    const o = center[Math.max(i - 1, 0)]!;
    const tx = q[0] - o[0];
    const ty = q[1] - o[1];
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    left.push([p[0] + (nx * ST) / 2, p[1] + (ny * ST) / 2]);
    right.push([p[0] - (nx * ST) / 2, p[1] - (ny * ST) / 2]);
  });
  const pts = [...left, ...right.reverse()];
  s.moveTo(pts[0]![0], pts[0]![1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  s.closePath();
  return { shape: s, w };
}

/** Warna huruf seperti foto 57: merah, kuning, hijau, biru, ungu. */
const LETTER_COLORS = ["#d7262e", "#f4b41a", "#35a646", "#1f72d2", "#9a3fb8"];

export function BinusLetters() {
  const letters = useMemo(() => {
    const gap = 0.12;
    const parts = "BINUS".split("").map((ch) => {
      const { shape, w } = letterShape(ch);
      const geo = new ExtrudeGeometry(shape, {
        depth: DEPTH,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.02,
        bevelSegments: 2,
        curveSegments: 12,
      });
      return { geo, w };
    });
    const total = parts.reduce((a, p) => a + p.w, 0) + gap * (parts.length - 1);
    return parts.map((p, i) => ({
      ...p,
      offset: -total / 2 + parts.slice(0, i).reduce((a, q) => a + q.w + gap, 0),
      color: LETTER_COLORS[i]!,
    }));
  }, []);
  const g = GARDEN.letters;
  // Bentuk huruf di bidang XY diekstrusi ke +Z; diputar supaya muka depan
  // menghadap barat (ke jalur batu) dan teks terbaca dari utara ke selatan.
  return (
    <group position={[g.x + DEPTH / 2, 0.34, g.z]} rotation-y={-Math.PI / 2}>
      {letters.map((l) => (
        <mesh key={l.color} geometry={l.geo} position={[l.offset, 0, -DEPTH / 2]}>
          <meshStandardMaterial color={l.color} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- tirai tanaman

const TOWER_CURTAINS: CurtainLine[] = TOWER_FLOORS.flatMap((f, i) => {
  const y = f * FLOOR_H - 0.08;
  const x = TX - 1.12;
  return [
    { seed: 400 + i, x0: x, z0: T.z0 + 0.3, x1: x, z1: K.z0 - 0.15, y, min: 1.5, max: 3.0 },
    { seed: 450 + i, x0: x, z0: K.z1 + 0.15, x1: x, z1: T.z1 - 0.3, y, min: 1.5, max: 3.0 },
  ];
});

/** Kotak tanaman gantung di muka inti beton, satu per lantai. */
const CORE_CURTAINS: CurtainLine[] = TOWER_FLOORS.map((f, i) => ({
  seed: 500 + i,
  x0: CORE_X - 0.32,
  z0: K.z0 + 0.35,
  x1: CORE_X - 0.32,
  z1: K.z1 - 0.35,
  y: f * FLOOR_H + 2.9,
  min: 2.0,
  max: 2.7,
}));

/** Gedung selatan: tirai lebat dari tiap lantai, menghadap taman (utara). */
const SOUTH_CURTAINS: CurtainLine[] = [1, 2, 3].map((f) => ({
  seed: 600 + f,
  x0: S.x0 + 0.4,
  z0: S.z0 - 0.75,
  x1: Math.min(S.x1, L.x0) - 0.3,
  z1: S.z0 - 0.75,
  y: f * FLOOR_H - 0.05,
  min: f === 1 ? 1.1 : 2.3,
  max: f === 1 ? 1.9 : 3.4,
  flip: true,
}));

// ---------------------------------------------------------------- komponen

export function Courtyard() {
  const foliage = useMemo(() => surfaceMaps("foliage", K.z1 - K.z0 - 0.4, 2.5, 1.2), []);
  const admission = useMemo(() => signTexture("ADMISSION", "#7b2b2b"), []);
  const southGlassX1 = Math.min(S.x1, L.x0);
  const glassLen = southGlassX1 - S.x0;
  const linkLen = L.z1 - L.z0;
  const colLen = L.x0 - 10.4;
  const columns = colonnadeColumns();
  const linkPosts = Array.from({ length: Math.round(linkLen / 4.6) + 1 }, (_, i) => {
    const n = Math.round(linkLen / 4.6);
    return L.z0 + 0.6 + (i * (linkLen - 1.2)) / n;
  });
  const southFins = Array.from(
    { length: Math.floor(glassLen / 0.6) },
    (_, i) => S.x0 + 0.3 + i * 0.6,
  );
  const mullions = (len: number, pitch: number) =>
    Array.from(
      { length: Math.round(len / pitch) + 1 },
      (_, i) => (i * len) / Math.round(len / pitch),
    );

  return (
    <group>
      <BinusLetters />

      {/* ---------------- Gedung penghubung satu lantai berkaca ---------------- */}
      <mesh position={[L.x0 + 0.05, L.h / 2 - 0.2, (L.z0 + L.z1) / 2]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[linkLen, L.h - 0.4]} />
        <meshStandardMaterial color="#26303a" roughness={0.08} metalness={0.4} />
      </mesh>
      <Instances limit={64}>
        <boxGeometry args={[0.06, L.h - 0.4, 0.06]} />
        <meshStandardMaterial color="#3b4048" metalness={0.5} roughness={0.4} />
        {mullions(linkLen, 1.5).map((d) => (
          <Instance key={d} position={[L.x0, L.h / 2 - 0.2, L.z0 + d]} />
        ))}
      </Instances>
      {/* Atap datar menjorok dengan lis abu tebal */}
      <mesh position={[L.x0 - 0.5, L.h - 0.1, (L.z0 + L.z1) / 2]}>
        <boxGeometry args={[1.4, 0.2, linkLen]} />
        <meshStandardMaterial color="#d6d7d6" roughness={0.7} />
      </mesh>
      <mesh position={[L.x0 - 1.15, L.h + 0.1, (L.z0 + L.z1) / 2]}>
        <boxGeometry args={[0.18, 0.62, linkLen]} />
        <meshStandardMaterial color="#8f9396" roughness={0.6} />
      </mesh>
      {linkPosts.map((z) => (
        <mesh key={z} position={[L.x0 - 0.7, (L.h - 0.2) / 2, z]}>
          <cylinderGeometry args={[0.16, 0.16, L.h - 0.2, 14]} />
          <meshStandardMaterial color="#eeeeec" roughness={0.5} />
        </mesh>
      ))}

      {/* ---------------- Menara: inti beton bertaman gantung ---------------- */}
      <mesh position={[CORE_X + K.out / 2, TOWER_TOP / 2 + 1.5, (K.z0 + K.z1) / 2]}>
        <boxGeometry args={[K.out, TOWER_TOP + 3, K.z1 - K.z0]} />
        <meshStandardMaterial color="#d3d4d1" roughness={0.85} />
      </mesh>
      {TOWER_FLOORS.map((f) => (
        <group key={f}>
          {/* Panel tanaman di muka inti */}
          <mesh position={[CORE_X - 0.14, f * FLOOR_H + 1.6, (K.z0 + K.z1) / 2]}>
            <boxGeometry args={[0.28, 2.5, K.z1 - K.z0 - 0.4]} />
            <meshStandardMaterial {...foliage} color="#7fae52" roughness={0.9} />
          </mesh>
          {/* Pelat balkon putih di kiri-kanan inti, dengan pagar */}
          {[
            [T.z0, K.z0],
            [K.z1, T.z1],
          ].map(([a, b]) => (
            <group key={a}>
              <mesh position={[TX - 0.6, f * FLOOR_H, (a! + b!) / 2]}>
                <boxGeometry args={[1.2, 0.26, b! - a!]} />
                <meshStandardMaterial color="#f2f2ef" roughness={0.7} />
              </mesh>
              {[0.55, 1.05].map((h) => (
                <mesh key={h} position={[TX - 1.12, f * FLOOR_H + h, (a! + b!) / 2]}>
                  <boxGeometry args={[0.05, 0.05, b! - a!]} />
                  <meshStandardMaterial color="#e9e9e6" roughness={0.5} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      <VineCurtain lines={TOWER_CURTAINS} color="#86b35a" />
      <VineCurtain lines={CORE_CURTAINS} color="#7fae52" />

      {/* ---------------- Gedung selatan bertirai tanaman ---------------- */}
      {/* Kaca lantai dasar menghadap taman */}
      <mesh position={[(S.x0 + southGlassX1) / 2, 1.7, S.z0 - 0.04]} rotation-y={Math.PI}>
        <planeGeometry args={[glassLen, 3.3]} />
        <meshStandardMaterial color="#2a333c" roughness={0.08} metalness={0.4} />
      </mesh>
      <Instances limit={64}>
        <boxGeometry args={[0.07, 3.3, 0.07]} />
        <meshStandardMaterial color="#3b4048" metalness={0.5} roughness={0.4} />
        {mullions(glassLen, 1.8).map((d) => (
          <Instance key={d} position={[S.x0 + d, 1.7, S.z0 - 0.06]} />
        ))}
      </Instances>
      {[1, 2, 3].map((f) => (
        <mesh key={f} position={[(S.x0 + southGlassX1) / 2, f * FLOOR_H, S.z0 - 0.4]}>
          <boxGeometry args={[glassLen, 0.25, 0.8]} />
          <meshStandardMaterial color="#f1f1ee" roughness={0.8} />
        </mesh>
      ))}
      {/* Sirip putih tegak di lantai teratas (foto 57 kanan atas) */}
      <Instances limit={southFins.length}>
        <boxGeometry args={[0.08, FLOOR_H - 0.4, 0.45]} />
        <meshStandardMaterial color="#f4f4f1" roughness={0.6} />
        {southFins.map((x) => (
          <Instance key={x} position={[x, 3 * FLOOR_H + FLOOR_H / 2, S.z0 - 0.25]} />
        ))}
      </Instances>
      <VineCurtain lines={SOUTH_CURTAINS} color="#7fb04f" />

      {/* ---------------- Selasar berpilar di kaki gedung utara ---------------- */}
      <mesh position={[(10.4 + L.x0) / 2, 1.95, COLONNADE_GLASS_Z]}>
        <planeGeometry args={[colLen, 3.9]} />
        <meshStandardMaterial color="#3d4a55" roughness={0.08} metalness={0.4} />
      </mesh>
      <Instances limit={64}>
        <boxGeometry args={[0.07, 3.9, 0.07]} />
        <meshStandardMaterial color="#3b4048" metalness={0.5} roughness={0.4} />
        {mullions(colLen, 1.6).map((d) => (
          <Instance key={d} position={[10.4 + d, 1.95, COLONNADE_GLASS_Z + 0.03]} />
        ))}
      </Instances>
      <mesh position={[15, 2.3, COLONNADE_GLASS_Z + 0.04]}>
        <planeGeometry args={[3.4, 0.425]} />
        <meshStandardMaterial map={admission} transparent roughness={0.4} />
      </mesh>
      {/* Plafon gelap selasar dan lantainya */}
      <mesh
        rotation-x={Math.PI / 2}
        position={[(10.4 + L.x0) / 2, N.roofY, (COLONNADE_GLASS_Z + NORTH_FACE_Z) / 2]}
      >
        <planeGeometry args={[colLen, NORTH_FACE_Z - COLONNADE_GLASS_Z]} />
        <meshStandardMaterial color="#555a61" roughness={0.8} />
      </mesh>
      {/* Downlight di plafon selasar supaya lorongnya tidak gelap pekat */}
      <Instances limit={COLONNADE_LAMPS.length}>
        <cylinderGeometry args={[0.18, 0.18, 0.02, 20]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={20} />
        {COLONNADE_LAMPS.map((x) => (
          <Instance
            key={x}
            position={[x, N.roofY - 0.012, (COLONNADE_GLASS_Z + NORTH_FACE_Z) / 2]}
          />
        ))}
      </Instances>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[(10.4 + L.x0) / 2, 0.004, (COLONNADE_GLASS_Z + NORTH_FACE_Z) / 2]}
      >
        <planeGeometry args={[colLen, NORTH_FACE_Z - COLONNADE_GLASS_Z]} />
        <meshStandardMaterial color="#9a9d9f" roughness={0.6} />
      </mesh>
      {/* Lis tepi selasar */}
      <mesh position={[(10.4 + L.x0) / 2, N.roofY + 0.2, NORTH_FACE_Z + 0.05]}>
        <boxGeometry args={[colLen, 0.5, 0.3]} />
        <meshStandardMaterial color="#e9e9e6" roughness={0.7} />
      </mesh>
      {/* Dinding penutup ujung timur selasar */}
      <mesh position={[L.x0 - 0.02, N.roofY / 2, (COLONNADE_GLASS_Z + NORTH_FACE_Z) / 2]}>
        <boxGeometry args={[0.2, N.roofY, NORTH_FACE_Z - COLONNADE_GLASS_Z]} />
        <meshStandardMaterial color="#e4e3de" roughness={0.8} />
      </mesh>
      {columns.map((c) => (
        <mesh key={c.x} position={[c.x, N.roofY / 2, c.z]}>
          <cylinderGeometry args={[0.2, 0.2, N.roofY, 16]} />
          {/* Cahaya per vertex: di lightmap pilar ramping ini belang seperti kulit kayu */}
          <meshStandardMaterial color="#f0f0ee" roughness={0.5} userData={VLIGHT} />
        </mesh>
      ))}
    </group>
  );
}
