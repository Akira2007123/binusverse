"use client";

import { Instance, Instances, RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  InstancedMesh,
  Object3D,
  Shape,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CLASSROOM, CORRIDOR, LIBRARY, LIFT, LOBBY, type Rect, VLIGHT } from "./layout";
import { C } from "./palette";
import { muralTexture, posterTexture, screenTexture, signTexture, surfaceMaps } from "./textures";
import { Atrium } from "./Atrium";
import { Building } from "./Building";
import { Outdoor } from "./Outdoor";

/**
 * Kampus 3D sementara dari bentuk sederhana, mengikuti foto referensi
 * (docs/referensi-ruangan): lobi utama, lift lobby, koridor poster, ruang
 * kelas, perpustakaan, drop-off, koridor beratap, taman, dan atrium.
 */

const DOOR_H = 2.5;

/** Ambil elemen ke-i secara berputar. */
const pick = (arr: readonly string[], i: number) => arr[i % arr.length] ?? "#ffffff";
type Side = "n" | "s" | "e" | "w";
type Opening = [number, number];

/** Satu ruangan: lantai, plafon, dan dinding dengan bukaan (pintu) per sisi. */
function Room({
  rect,
  height,
  floor,
  wall,
  ceiling = C.ceiling,
  openings = {},
  open = [],
  glass = [],
  floorMap,
  wallKind = "plaster",
  wallTile = 2.4,
  plainCeiling = false,
  shadows,
}: {
  /** Tekstur dinding (cat atau marmer). */
  wallKind?: "plaster" | "marble" | "marbleWhite";
  /** Ukuran ulang tekstur dinding (meter). */
  wallTile?: number;
  /** Plafon polos tanpa kisi akustik (diberi detail sendiri). */
  plainCeiling?: boolean;
  rect: Rect;
  height: number;
  floor: string;
  /** Tekstur lantai dan ukuran ulangnya (meter). */
  floorMap?: {
    kind: Parameters<typeof surfaceMaps>[0];
    tile: number;
    roughness?: number;
    /** Warna pengali tekstur lantai (default putih). */
    tint?: string;
    /** Ubin memanjang searah x: panjang = aspect x lebar (foto 24). */
    aspect?: number;
  };
  wall: string;
  ceiling?: string;
  openings?: Partial<Record<Side, Opening[]>>;
  /** Sisi tanpa dinding sama sekali (menyambung ke ruangan lain). */
  open?: Side[];
  /** Sisi berupa dinding kaca. */
  glass?: Side[];
  shadows: boolean;
}) {
  const w = rect.x1 - rect.x0;
  const d = rect.z1 - rect.z0;
  const cx = (rect.x0 + rect.x1) / 2;
  const cz = (rect.z0 + rect.z1) / 2;
  const floorTex = useMemo(
    () =>
      floorMap ? surfaceMaps(floorMap.kind, w / (floorMap.aspect ?? 1), d, floorMap.tile) : null,
    [floorMap, w, d],
  );
  const ceilTex = useMemo(() => surfaceMaps("ceiling", w, d, 1.2), [w, d]);
  const wallTex = useMemo(
    () => surfaceMaps(wallKind, Math.max(w, d), height, wallTile),
    [w, d, height, wallKind, wallTile],
  );

  const walls: {
    pos: [number, number, number];
    size: [number, number, number];
    glass?: boolean;
  }[] = [];
  (["n", "s", "e", "w"] as Side[]).forEach((side) => {
    if (open.includes(side)) return;
    const alongX = side === "n" || side === "s";
    const start = alongX ? rect.x0 : rect.z0;
    const end = alongX ? rect.x1 : rect.z1;
    const fixed = { n: rect.z0, s: rect.z1, e: rect.x1, w: rect.x0 }[side];
    const holes = [...(openings[side] ?? [])].sort((a, b) => a[0] - b[0]);
    const segs: { a: number; b: number; y0: number; y1: number }[] = [];
    let cur = start;
    for (const [a, b] of holes) {
      if (a > cur) segs.push({ a: cur, b: a, y0: 0, y1: height });
      segs.push({ a, b, y0: DOOR_H, y1: height });
      cur = b;
    }
    if (cur < end) segs.push({ a: cur, b: end, y0: 0, y1: height });
    for (const s of segs) {
      const len = s.b - s.a;
      const mid = (s.a + s.b) / 2;
      const h = s.y1 - s.y0;
      walls.push({
        pos: alongX ? [mid, s.y0 + h / 2, fixed] : [fixed, s.y0 + h / 2, mid],
        size: alongX ? [len, h, 0.15] : [0.15, h, len],
        // Di atas pintu kaca tetap kaca (foto 18), dengan ambang rangka.
        glass: glass.includes(side),
      });
    }
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0, cz]} receiveShadow={shadows}>
        <planeGeometry args={[w, d]} />
        {floorTex ? (
          <meshStandardMaterial
            {...floorTex}
            color={floorMap?.tint ?? "#ffffff"}
            roughness={floorMap?.roughness ?? 0.35}
            envMapIntensity={0.6}
          />
        ) : (
          <meshStandardMaterial color={floor} roughness={0.5} />
        )}
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[cx, height, cz]}>
        <planeGeometry args={[w, d]} />
        {plainCeiling ? (
          <meshStandardMaterial color={ceiling} roughness={0.9} />
        ) : (
          <meshStandardMaterial color={ceiling} {...ceilTex} roughness={0.9} />
        )}
      </mesh>
      {walls.map((wl, i) =>
        wl.glass ? (
          <group key={i}>
            <mesh position={wl.pos}>
              <boxGeometry args={wl.size} />
              <meshStandardMaterial color={C.glass} transparent opacity={0.28} roughness={0.05} />
            </mesh>
            {/* Rangka kaca */}
            {[wl.pos[1] + wl.size[1] / 2 - 0.05, wl.pos[1] - wl.size[1] / 2 + 0.05]
              .filter((y) => y > 0.1)
              .map((y) => (
                <mesh key={`f${y}`} position={[wl.pos[0], y, wl.pos[2]]}>
                  <boxGeometry args={[wl.size[0] + 0.02, 0.1, wl.size[2] + 0.02]} />
                  <meshStandardMaterial color="#5b6168" />
                </mesh>
              ))}
            {/* Tiang rangka vertikal tiap 1,5 m dan lis tengah (foto 17, 18) */}
            {Array.from(
              { length: Math.floor(Math.max(wl.size[0], wl.size[2]) / 1.5) + 1 },
              (_, k) => {
                const alongX = wl.size[0] > wl.size[2];
                const len = Math.max(wl.size[0], wl.size[2]);
                const off = -len / 2 + (k * len) / Math.floor(len / 1.5 || 1);
                return (
                  <mesh
                    key={k}
                    position={[
                      wl.pos[0] + (alongX ? off : 0),
                      wl.pos[1],
                      wl.pos[2] + (alongX ? 0 : off),
                    ]}
                  >
                    <boxGeometry args={[0.06, wl.size[1], 0.06]} />
                    <meshStandardMaterial color="#4b5057" metalness={0.6} roughness={0.35} />
                  </mesh>
                );
              },
            )}
            {[2.4, 4.2]
              .filter(
                (y) => y > wl.pos[1] - wl.size[1] / 2 + 0.2 && y < wl.pos[1] + wl.size[1] / 2 - 0.2,
              )
              .map((y) => (
                <mesh key={y} position={[wl.pos[0], y, wl.pos[2]]}>
                  <boxGeometry args={[wl.size[0] + 0.02, 0.05, wl.size[2] + 0.02]} />
                  <meshStandardMaterial color="#4b5057" metalness={0.6} roughness={0.35} />
                </mesh>
              ))}
          </group>
        ) : (
          <group key={i}>
            <mesh position={wl.pos} receiveShadow={shadows}>
              <boxGeometry args={wl.size} />
              <meshStandardMaterial color={wall} map={wallTex.map} roughness={0.85} />
            </mesh>
            {wl.pos[1] - wl.size[1] / 2 < 0.01 && (
              /* Plint bawah dinding */
              <mesh position={[wl.pos[0], 0.06, wl.pos[2]]}>
                <boxGeometry args={[wl.size[0] + 0.02, 0.12, wl.size[2] + 0.02]} />
                <meshStandardMaterial color="#6b6f75" roughness={0.6} />
              </mesh>
            )}
          </group>
        ),
      )}
    </group>
  );
}

/** Lampu panel di plafon (emisif) dalam grid, satu draw call per ruangan. */
function CeilingLights({
  rect,
  y,
  every = 3,
  size = [1.2, 0.3] as [number, number],
}: {
  rect: Rect;
  y: number;
  every?: number;
  size?: [number, number];
}) {
  const items: [number, number][] = [];
  for (let x = rect.x0 + every / 2; x < rect.x1; x += every)
    for (let z = rect.z0 + every / 2; z < rect.z1; z += every) items.push([x, z]);
  return (
    <Instances limit={items.length}>
      <boxGeometry args={[size[0], 0.03, size[1]]} />
      <meshStandardMaterial
        color="#ffffff"
        emissive="#fff8e6"
        emissiveIntensity={1.6}
        toneMapped={false}
      />
      {items.map(([x, z]) => (
        <Instance key={`${x}:${z}`} position={[x, y - 0.02, z]} />
      ))}
    </Instances>
  );
}

type ChairSpec = { x: number; z: number; rot: number; color: string };

/** Geometri kursi bersama: dudukan dan sandaran bersudut bulat (foto 03, 14). */
const SEAT_GEO = new RoundedBoxGeometry(0.46, 0.045, 0.44, 2, 0.02);
const BACK_GEO = new RoundedBoxGeometry(0.44, 0.34, 0.035, 2, 0.016);
const LEG_GEO = new CylinderGeometry(0.011, 0.011, 0.46, 8);
const BAR_GEO = new CylinderGeometry(0.01, 0.01, 0.4, 6);

/**
 * Kursi sebagai instance (dudukan, sandaran miring, empat kaki logam, dua
 * tiang sandaran), jadi ratusan kursi tetap beberapa draw call saja.
 */
function Chairs({ items }: { items: ChairSpec[] }) {
  const at = (c: ChairSpec, ox: number, oz: number): [number, number] => [
    c.x + ox * Math.cos(c.rot) + oz * Math.sin(c.rot),
    c.z - ox * Math.sin(c.rot) + oz * Math.cos(c.rot),
  ];
  const legs = items.flatMap((c) =>
    [
      [-0.19, -0.18],
      [0.19, -0.18],
      [-0.19, 0.18],
      [0.19, 0.18],
    ].map(([ox, oz]) => at(c, ox!, oz!)),
  );
  const bars = items.flatMap((c) =>
    [-0.15, 0.15].map((ox) => ({ p: at(c, ox, 0.215), rot: c.rot })),
  );
  return (
    <group>
      <Instances limit={items.length} geometry={SEAT_GEO}>
        <meshStandardMaterial roughness={0.45} />
        {items.map((c, i) => (
          <Instance key={i} position={[c.x, 0.46, c.z]} rotation-y={c.rot} color={c.color} />
        ))}
      </Instances>
      <Instances limit={items.length} geometry={BACK_GEO}>
        <meshStandardMaterial roughness={0.45} />
        {items.map((c, i) => {
          const [x, z] = at(c, 0, 0.235);
          return (
            <Instance
              key={i}
              position={[x, 0.8, z]}
              rotation={new Euler(-0.16, c.rot, 0, "YXZ")}
              color={c.color}
            />
          );
        })}
      </Instances>
      <Instances limit={legs.length} geometry={LEG_GEO}>
        <meshStandardMaterial color="#2b2e33" metalness={0.6} roughness={0.35} />
        {legs.map(([x, z], i) => (
          <Instance key={i} position={[x, 0.23, z]} />
        ))}
      </Instances>
      <Instances limit={bars.length} geometry={BAR_GEO}>
        <meshStandardMaterial color="#2b2e33" metalness={0.6} roughness={0.35} />
        {bars.map((b, i) => (
          <Instance
            key={i}
            position={[b.p[0], 0.66, b.p[1]]}
            rotation={new Euler(-0.16, b.rot, 0, "YXZ")}
          />
        ))}
      </Instances>
    </group>
  );
}

/**
 * Pola lantai lobi (foto 21, 22, 43, 53): granit hitam dengan pita abu terang
 * melintang aula yang patah-patah (tiap potong bergeser sedikit), pita abu
 * sedang, dan pita memanjang ke pintu lift lobby. Tetap sama tiap kunjungan.
 */
const LOBBY_BANDS = (() => {
  let seed = 4242;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out: { x: number; z: number; w: number; d: number; mid: boolean; y: number }[] = [];
  // Pita melintang (sepanjang x), dipotong 2-3 bagian dengan geser z.
  [-2.3, 1.0, 5.0, 8.4, 11.0].forEach((z0, row) => {
    const cuts = [-9.8, -9.8 + 4 + r() * 5, 2 + r() * 4, 9.8].sort((p, q) => p - q);
    for (let k = 0; k < cuts.length - 1; k++) {
      const x0 = cuts[k]!;
      const x1 = cuts[k + 1]!;
      if (x1 - x0 < 1.2) continue;
      const d = row % 2 ? 0.6 + r() * 0.35 : 0.9 + r() * 0.4;
      out.push({
        x: (x0 + x1) / 2,
        z: z0 + (r() - 0.5) * 0.8,
        w: x1 - x0 - 0.05,
        d,
        mid: (row + k) % 3 === 1,
        y: 0.004,
      });
    }
  });
  // Pita memanjang: satu di tengah menuju portal kayu, dua putus-putus di samping.
  out.push({ x: 0, z: 4, w: 0.7, d: 15.9, mid: false, y: 0.009 });
  for (const x of [-7.2, 7.2]) {
    out.push({ x, z: -1.2, w: 0.5, d: 5.2, mid: true, y: 0.009 });
    out.push({ x: x * 0.97, z: 8.6, w: 0.5, d: 4.6, mid: true, y: 0.009 });
  }
  return out;
})();

/**
 * Plafon lobi bertingkat (foto 18, 21, 43, 53): balok besar di garis pilar dan
 * melintang di atas pilar, pita plafon turun bertingkat sejajar aula dengan
 * celah diffuser AC di tepinya, lampu panel di bibir bawah, downlight di balok
 * besar, dan kisi AC persegi di plafon atas.
 */
function LobbyCeiling() {
  const r = LOBBY.rect;
  const H = LOBBY.height;
  const len = r.z1 - r.z0;
  const cz = (r.z0 + r.z1) / 2;
  const STRIPS = [-8.4, -1.6, 1.6, 8.4];
  const troffers: [number, number][] = [];
  // Posisi z menghindari balok melintang di z = 0 dan z = 6.
  for (const x of STRIPS) for (const z of [-2.6, 1.9, 4.1, 8.2, 10.6]) troffers.push([x, z]);
  const downs: [number, number][] = [];
  for (const x of [-5, 5]) for (let z = r.z0 + 0.8; z < r.z1; z += 1.6) downs.push([x, z]);
  const slots: [number, number, number][] = [];
  for (const x of STRIPS) for (const dx of [-0.4, 0.4]) slots.push([x + dx, H - 0.8 - 0.006, cz]);
  for (const x of [-5, 5]) for (const dx of [-0.6, 0.6]) slots.push([x + dx, 4.5 - 0.006, cz]);
  const grilles: [number, number][] = [];
  for (const x of [-6.7, -3.3, 3.3, 6.7]) for (const z of [-2.2, 3.0, 9.0]) grilles.push([x, z]);
  return (
    <group>
      {/* Balok besar sepanjang garis pilar dan melintang di atas pilar */}
      {[-5, 5].map((x) => (
        <mesh key={`bx${x}`} position={[x, (4.5 + H) / 2, cz]}>
          <boxGeometry args={[1.5, H - 4.5, len]} />
          <meshStandardMaterial color="#f3f3f0" roughness={0.9} />
        </mesh>
      ))}
      {[0, 6].map((z) => (
        <mesh key={`bz${z}`} position={[0, (4.62 + H) / 2, z]}>
          <boxGeometry args={[r.x1 - r.x0, H - 4.62, 1.3]} />
          <meshStandardMaterial color="#f3f3f0" roughness={0.9} />
        </mesh>
      ))}
      {/* Pita plafon turun dengan bibir bawah (profil bertingkat) */}
      {STRIPS.map((x) => (
        <group key={`s${x}`}>
          <mesh position={[x, H - 0.4, cz]}>
            <boxGeometry args={[1.0, 0.8, len]} />
            <meshStandardMaterial color="#f5f5f2" roughness={0.9} />
          </mesh>
          <mesh position={[x, H - 0.9, cz]}>
            <boxGeometry args={[0.5, 0.2, len]} />
            <meshStandardMaterial color="#f5f5f2" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Celah diffuser AC memanjang (gelap) */}
      <Instances limit={slots.length}>
        <boxGeometry args={[0.06, 0.012, len - 0.2]} />
        <meshStandardMaterial color="#3a3e44" roughness={0.7} />
        {slots.map(([x, y, z]) => (
          <Instance key={`${x}:${y}`} position={[x, y, z]} />
        ))}
      </Instances>
      {/* Kisi AC persegi di plafon atas */}
      <Instances limit={grilles.length}>
        <boxGeometry args={[0.6, 0.012, 0.6]} />
        <meshStandardMaterial color="#9aa0a7" roughness={0.6} />
        {grilles.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, H - 0.008, z]} />
        ))}
      </Instances>
      {/* Lampu panel di bibir pita plafon */}
      <Instances limit={troffers.length}>
        <boxGeometry args={[0.32, 0.03, 1.2]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff6e4"
          emissiveIntensity={7}
          toneMapped={false}
        />
        {troffers.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, H - 1.0 - 0.012, z]} />
        ))}
      </Instances>
      {/* Downlight bundar di balok besar */}
      <Instances limit={downs.length}>
        <cylinderGeometry args={[0.09, 0.09, 0.03, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff1d6"
          emissiveIntensity={10}
          toneMapped={false}
        />
        {downs.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, 4.5 - 0.012, z]} />
        ))}
      </Instances>
    </group>
  );
}

/**
 * Detail lobi dari foto 43 dan 53: tulisan BINUS UNIVERSITY di dinding gelap,
 * kotak lampu poster di pilar, meja informasi, meja kopi, tanda EXIT di atas
 * pintu, kotak hidran dan APAR, kamera CCTV.
 */
function LobbyDetails({ shadows }: { shadows: boolean }) {
  const r = LOBBY.rect;
  const tex = useMemo(
    () => ({
      logo: signTexture("BINUS UNIVERSITY", "#e4e7eb"),
      logoSub: signTexture("Alam Sutera", "#c9cdd2"),
      boxes: [
        posterTexture("Open House BINUS", "#13294b", "#f6c21c"),
        posterTexture("Beasiswa BINUS 2027", "#ffffff", "#1497de"),
      ],
      info: signTexture("INFORMASI", "#ffffff", "#0b4f9c"),
      exit: signTexture("EXIT", "#ffffff", "#0d8a3a"),
      hydrant: signTexture("HYDRANT", "#ffffff", "#c62828"),
    }),
    [],
  );
  const c = LOBBY.counter;
  const exits: { p: [number, number, number]; ry: number }[] = [
    { p: [r.x1 - 0.1, 2.75, (LOBBY.doors.east[0] + LOBBY.doors.east[1]) / 2], ry: -Math.PI / 2 },
    { p: [r.x0 + 0.1, 2.75, (LOBBY.doors.west[0] + LOBBY.doors.west[1]) / 2], ry: Math.PI / 2 },
    { p: [0, 2.75, r.z1 - 0.1], ry: Math.PI },
  ];
  return (
    <group>
      {/* Tulisan BINUS UNIVERSITY Alam Sutera di dinding kaca gelap, kiri portal lift */}
      <mesh position={[-3.85, 3.05, r.z0 + 0.165]}>
        <planeGeometry args={[3.0, 0.375]} />
        <meshStandardMaterial map={tex.logo} transparent roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[-3.85, 2.7, r.z0 + 0.165]}>
        <planeGeometry args={[2.0, 0.25]} />
        <meshStandardMaterial map={tex.logoSub} transparent roughness={0.3} metalness={0.4} />
      </mesh>
      {/* Kotak lampu poster di muka pilar */}
      {LOBBY.lightboxes.map((b, i) => (
        <group key={`lb${b.x}`} position={[b.x, 0, b.z]}>
          <mesh position={[0, 1.45, 0]} castShadow={shadows}>
            <boxGeometry args={[1.0, 2.2, 0.14]} />
            <meshStandardMaterial color="#d7dade" roughness={0.35} metalness={0.3} />
          </mesh>
          <mesh position={[0, 1.45, 0.078]}>
            <planeGeometry args={[0.86, 2.04]} />
            <meshStandardMaterial
              map={tex.boxes[i % 2]}
              emissiveMap={tex.boxes[i % 2]}
              color="#1a1a1a"
              emissive="#ffffff"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>
      ))}
      {/* Meja informasi putih dengan daun meja gelap */}
      <group position={[c.x, 0, c.z]}>
        <mesh position={[0, 0.52, 0]} castShadow={shadows}>
          <boxGeometry args={[c.w, 1.04, c.d]} />
          <meshStandardMaterial color="#f2f2ef" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.065, 0]}>
          <boxGeometry args={[c.w + 0.08, 0.05, c.d + 0.08]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.3} />
        </mesh>
        <mesh position={[c.w / 2 + 0.01, 0.06, 0]}>
          <boxGeometry args={[0.02, 0.12, c.d]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.4} />
        </mesh>
        <mesh position={[c.w / 2 + 0.008, 0.72, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[1.6, 0.2]} />
          <meshStandardMaterial map={tex.info} roughness={0.5} />
        </mesh>
        {/* Monitor di atas meja */}
        <mesh position={[-0.1, 1.3, -0.8]} rotation-y={Math.PI / 2}>
          <boxGeometry args={[0.55, 0.34, 0.03]} />
          <meshStandardMaterial color="#17191c" roughness={0.3} />
        </mesh>
        <mesh position={[-0.1, 1.12, -0.8]}>
          <boxGeometry args={[0.05, 0.06, 0.05]} />
          <meshStandardMaterial color="#17191c" />
        </mesh>
      </group>
      {/* Meja kopi bundar putih di antara sofa oranye */}
      <mesh position={[LOBBY.coffeeTable.x, 0.2, LOBBY.coffeeTable.z]} castShadow={shadows}>
        <cylinderGeometry args={[LOBBY.coffeeTable.r, LOBBY.coffeeTable.r * 0.9, 0.4, 32]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.35} />
      </mesh>
      {/* Tanda EXIT hijau menyala di atas pintu */}
      {exits.map((e, i) => (
        <group key={`ex${i}`} position={e.p} rotation-y={e.ry}>
          <mesh>
            <boxGeometry args={[0.4, 0.16, 0.06]} />
            <meshStandardMaterial color="#e9ecef" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.038]}>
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
      ))}
      {/* Kotak hidran merah dan APAR di dinding barat */}
      <group position={[r.x0 + 0.17, 0, 6.6]} rotation-y={Math.PI / 2}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.75, 0.95, 0.18]} />
          <meshStandardMaterial color="#c62828" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.52, 0.098]}>
          <planeGeometry args={[0.6, 0.075]} />
          <meshStandardMaterial map={tex.hydrant} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.15, 0.098]}>
          <planeGeometry args={[0.6, 0.5]} />
          <meshStandardMaterial color="#9bb5c4" roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[0.62, 0.3, 0.02]}>
          <cylinderGeometry args={[0.085, 0.085, 0.5, 20]} />
          <meshStandardMaterial color="#d32f2f" roughness={0.35} />
        </mesh>
        <mesh position={[0.62, 0.6, 0.02]}>
          <boxGeometry args={[0.06, 0.12, 0.06]} />
          <meshStandardMaterial color="#222428" />
        </mesh>
      </group>
      {/* Kamera CCTV kubah di balok */}
      {[
        [-5, -3.2],
        [5, 11.2],
      ].map(([x, z]) => (
        <mesh key={`cc${x}`} position={[x!, 4.5, z!]} rotation-x={Math.PI}>
          <sphereGeometry args={[0.08, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#25282c" roughness={0.15} />
        </mesh>
      ))}
    </group>
  );
}

function Lobby({ shadows }: { shadows: boolean }) {
  const r = LOBBY.rect;
  const totemTex = useMemo(
    () => [
      posterTexture("Open House BINUS", "#ffffff", "#0b4f9c"),
      posterTexture("Selamat Datang", "#ffffff", "#0b4f9c"),
    ],
    [],
  );
  return (
    <group>
      <Room
        rect={r}
        height={LOBBY.height}
        floor={C.granite}
        floorMap={{ kind: "granite", tile: 1.2, roughness: 0.2 }}
        wall={C.wallWhite}
        openings={{ n: [[-2, 2]], s: [[-3, 3]], e: [LOBBY.doors.east], w: [LOBBY.doors.west] }}
        glass={["e", "s"]}
        plainCeiling
        shadows={shadows}
      />
      {/* Pita granit abu terang dan abu sedang di lantai hitam (foto 21, 22, 43, 53) */}
      {LOBBY_BANDS.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, p.y, p.z]}>
          <planeGeometry args={[p.w, p.d]} />
          <meshStandardMaterial
            {...surfaceMaps("graniteLight", p.w, p.d, 1.2)}
            color={p.mid ? "#a3a8ae" : "#ffffff"}
            roughness={0.22}
            envMapIntensity={0.8}
          />
        </mesh>
      ))}
      {/* Pilar besar putih */}
      {LOBBY.pillars.map((p) => (
        <mesh
          key={`${p.x}:${p.z}`}
          position={[p.x, LOBBY.height / 2, p.z]}
          castShadow={shadows}
          receiveShadow={shadows}
        >
          <boxGeometry args={[LOBBY.pillarSize, LOBBY.height, LOBBY.pillarSize]} />
          <meshStandardMaterial color={C.pillar} />
        </mesh>
      ))}
      {/* Sofa hitam */}
      {LOBBY.sofas.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation-y={s.rot}>
          {/* Rangka bawah dan bantalan duduk terpisah (foto 18, 22) */}
          <RoundedBox
            args={[s.w, 0.26, s.d]}
            radius={0.04}
            smoothness={2}
            position={[0, 0.13, 0]}
            castShadow={shadows}
          >
            <meshStandardMaterial color={s.color} roughness={0.6} />
          </RoundedBox>
          {Array.from({ length: Math.max(1, Math.round(s.w / 0.75)) }, (_, k) => {
            const cw = s.w / Math.max(1, Math.round(s.w / 0.75));
            return (
              <RoundedBox
                key={k}
                args={[cw - 0.02, 0.16, s.d - 0.24]}
                radius={0.06}
                smoothness={3}
                position={[-s.w / 2 + cw * (k + 0.5), 0.33, -0.1]}
                castShadow={shadows}
              >
                <meshStandardMaterial color={s.color} roughness={0.55} />
              </RoundedBox>
            );
          })}
          <RoundedBox
            args={[s.w, 0.55, 0.22]}
            radius={0.08}
            smoothness={3}
            position={[0, 0.62, s.d / 2 - 0.11]}
            castShadow={shadows}
          >
            <meshStandardMaterial color={s.color} roughness={0.75} />
          </RoundedBox>
        </group>
      ))}
      {/* Banner berdiri */}
      {LOBBY.banners.map((b) => (
        <group key={`${b.x}:${b.z}`} position={[b.x, 0, b.z]}>
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[0.6, 1.8, 0.04]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0, 1.25, 0.03]}>
            <planeGeometry args={[0.5, 0.7]} />
            <meshStandardMaterial color={C.binusBlue} />
          </mesh>
          <mesh position={[0, 0.7, 0.03]}>
            <planeGeometry args={[0.5, 0.25]} />
            <meshStandardMaterial color={C.orange} />
          </mesh>
        </group>
      ))}
      {/* Dinding kaca gelap dengan lis baja di sekitar pintu lift lobby (foto 17, 22) */}
      {[-5.5, 5.5].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.5, r.z0 + 0.1]}>
            <boxGeometry args={[7, 5, 0.05]} />
            <meshStandardMaterial color="#2f3236" roughness={0.12} metalness={0.3} />
          </mesh>
          <mesh position={[x, 2.2, r.z0 + 0.14]}>
            <boxGeometry args={[7, 0.06, 0.03]} />
            <meshStandardMaterial color="#c9ccd0" metalness={0.8} roughness={0.25} />
          </mesh>
          {[-1.75, 0, 1.75].map((dx) => (
            <mesh key={dx} position={[x + dx, 2.5, r.z0 + 0.14]}>
              <boxGeometry args={[0.03, 5, 0.03]} />
              <meshStandardMaterial color="#5a5e63" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Portal kayu di pintu menuju lift lobby (foto 22) */}
      <mesh position={[-2.15, 1.45, r.z0 + 0.15]}>
        <boxGeometry args={[0.3, 2.9, 0.4]} />
        <meshStandardMaterial color={C.wood} roughness={0.55} />
      </mesh>
      <mesh position={[2.15, 1.45, r.z0 + 0.15]}>
        <boxGeometry args={[0.3, 2.9, 0.4]} />
        <meshStandardMaterial color={C.wood} roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.95, r.z0 + 0.15]}>
        <boxGeometry args={[4.6, 0.3, 0.4]} />
        <meshStandardMaterial color={C.wood} roughness={0.55} />
      </mesh>
      {/* Alas hitam pilar (foto 21) */}
      {LOBBY.pillars.map((p) => (
        <mesh key={`b${p.x}:${p.z}`} position={[p.x, 0.06, p.z]}>
          <boxGeometry args={[LOBBY.pillarSize + 0.04, 0.12, LOBBY.pillarSize + 0.04]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.3} />
        </mesh>
      ))}
      {/* Pouf kulit hitam (foto 21) */}
      {LOBBY.poufs.map((p) => (
        <group key={`pf${p.x}:${p.z}`} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.2, 0]} castShadow={shadows}>
            <cylinderGeometry args={[0.25, 0.25, 0.4, 28]} />
            <meshStandardMaterial color={C.sofa} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.405, 0]}>
            <cylinderGeometry args={[0.235, 0.25, 0.03, 28]} />
            <meshStandardMaterial color="#26282c" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Papan tulis berkaki (foto 21) */}
      {LOBBY.easels.map((e) => (
        <group key={`e${e.x}`} position={[e.x, 0, e.z]} rotation-y={e.rot}>
          <mesh position={[0, 1.3, 0]} rotation-x={-0.12}>
            <boxGeometry args={[0.75, 1.0, 0.02]} />
            <meshStandardMaterial color="#f5f6f7" roughness={0.25} />
          </mesh>
          {[-0.3, 0.3].map((x) => (
            <mesh key={x} position={[x, 0.85, 0.05]} rotation-x={-0.12}>
              <boxGeometry args={[0.025, 1.75, 0.025]} />
              <meshStandardMaterial color="#c8a27a" />
            </mesh>
          ))}
          <mesh position={[0, 0.8, -0.3]} rotation-x={0.3}>
            <boxGeometry args={[0.025, 1.65, 0.025]} />
            <meshStandardMaterial color="#c8a27a" />
          </mesh>
          <mesh position={[0, 0.78, 0.06]}>
            <boxGeometry args={[0.72, 0.03, 0.06]} />
            <meshStandardMaterial color="#c8a27a" />
          </mesh>
        </group>
      ))}
      {/* Papan pengumuman jaring berangka merah dengan kertas (foto 21) */}
      {LOBBY.noticeBoards.map((n, i) => (
        <group key={`n${i}`} position={[n.x, 0, n.z]} rotation-y={n.rot}>
          {[-0.42, 0.42].map((x) => (
            <mesh key={x} position={[x, 0.95, 0]}>
              <boxGeometry args={[0.035, 1.9, 0.035]} />
              <meshStandardMaterial color="#d62f2f" roughness={0.4} />
            </mesh>
          ))}
          {[0.5, 1.85].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.88, 0.035, 0.035]} />
              <meshStandardMaterial color="#d62f2f" roughness={0.4} />
            </mesh>
          ))}
          {[-0.42, 0.42].map((x) => (
            <mesh key={`f${x}`} position={[x, 0.02, 0]}>
              <boxGeometry args={[0.04, 0.04, 0.5]} />
              <meshStandardMaterial color="#d62f2f" roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 1.17, 0]}>
            <boxGeometry args={[0.8, 1.3, 0.006]} />
            <meshStandardMaterial color="#e6e9ec" roughness={0.7} />
          </mesh>
          {[
            [-0.2, 1.55, "Chinese for Career"],
            [0.18, 1.45, "Beasiswa BINUS"],
            [-0.15, 0.95, "Seminar Karier"],
            [0.2, 0.9, "Lomba Desain"],
          ].map(([x, y, t]) => (
            <mesh key={t as string} position={[x as number, y as number, 0.012]}>
              <planeGeometry args={[0.26, 0.35]} />
              <meshStandardMaterial
                map={posterTexture(t as string, "#ffffff", "#c0392b")}
                roughness={0.8}
              />
            </mesh>
          ))}
        </group>
      ))}
      {/* Totem layar digital (foto b20) */}
      {LOBBY.totems.map((t) => (
        <group key={`t${t.x}`} position={[t.x, 0, t.z]}>
          <mesh position={[0, 0.98, 0]} castShadow={shadows}>
            <boxGeometry args={[0.62, 1.9, 0.14]} />
            <meshStandardMaterial color="#e8eaed" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.72, 0.04, 0.42]} />
            <meshStandardMaterial color="#2b2d31" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.2, 0.077]}>
            <planeGeometry args={[0.52, 0.9]} />
            <meshStandardMaterial
              map={totemTex[t.x < 0 ? 0 : 1]}
              emissiveMap={totemTex[t.x < 0 ? 0 : 1]}
              color="#111111"
              emissive="#ffffff"
              emissiveIntensity={0.85}
            />
          </mesh>
        </group>
      ))}
      <LobbyCeiling />
      <LobbyDetails shadows={shadows} />
    </group>
  );
}

/** Pintu lift baja dengan kusen, kotak lampu biru, indikator lantai, dan tombol (foto 16). */
function LiftDoor({ side, z, floor }: { side: -1 | 1; z: number; floor: number }) {
  const steel = useMemo(() => surfaceMaps("steel", 1.3, 2.3, 1.3), []);
  const frame = useMemo(() => surfaceMaps("steel", 0.6, 2.6, 0.6), []);
  // side -1 = dinding barat (pintu menghadap +x), 1 = dinding timur.
  const x = side * (LIFT.rect.x1 - 0.075);
  const face = -side;
  return (
    <group position={[x, 0, z]}>
      {/* Daun pintu (dua bilah, sedikit masuk ke dinding) */}
      {[-0.33, 0.33].map((dz) => (
        <mesh key={dz} position={[face * 0.02, 1.15, dz]}>
          <boxGeometry args={[0.04, 2.3, 0.64]} />
          <meshStandardMaterial {...steel} color="#e3e6ea" metalness={0.3} roughness={0.32} />
        </mesh>
      ))}
      {/* Kusen baja tebal */}
      {[-0.74, 0.74].map((dz) => (
        <mesh key={dz} position={[face * 0.08, 1.2, dz]}>
          <boxGeometry args={[0.08, 2.4, 0.1]} />
          <meshStandardMaterial {...frame} color="#d5d9de" metalness={0.3} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[face * 0.08, 2.35, 0]}>
        <boxGeometry args={[0.08, 0.1, 1.58]} />
        <meshStandardMaterial {...frame} color="#d5d9de" metalness={0.3} roughness={0.3} />
      </mesh>
      {/* Kotak lampu biru di atas pintu dengan angka lantai merah */}
      <mesh position={[face * 0.07, 2.58, 0]}>
        <boxGeometry args={[0.06, 0.3, 1.58]} />
        <meshStandardMaterial color="#1e7fe0" emissive="#4a9be6" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[face * 0.103, 2.58, 0.35]}>
        <boxGeometry args={[0.012, 0.12, 0.2]} />
        <meshStandardMaterial color="#300" emissive="#ff3b30" emissiveIntensity={1.4} />
      </mesh>
      {/* Panel tombol panggil */}
      <mesh position={[face * 0.01, 1.1, 0.98]}>
        <boxGeometry args={[0.02, 0.24, 0.1]} />
        <meshStandardMaterial {...frame} color="#d5d9de" metalness={0.3} roughness={0.3} />
      </mesh>
      {[1.15, 1.05].map((y) => (
        <mesh key={y} position={[face * 0.025, y, 0.98]}>
          <boxGeometry args={[0.012, 0.035, 0.035]} />
          <meshStandardMaterial color="#cbd5e1" emissive="#e0f2fe" emissiveIntensity={0.5} />
        </mesh>
      ))}
      {/* Nomor lift kecil di atas kotak lampu */}
      <mesh position={[face * 0.02, 3.0, 0]}>
        <boxGeometry args={[0.02, 0.16, 0.12]} />
        <meshStandardMaterial color={floor % 2 ? "#3a3d42" : "#4a4e54"} metalness={0.4} />
      </mesh>
    </group>
  );
}

function LiftLobby({ shadows }: { shadows: boolean }) {
  const r = LIFT.rect;
  const tv = useMemo(() => screenTexture("Info Kampus Hari Ini"), []);
  const tvSide = useMemo(() => screenTexture("Jadwal Kelas", "#ffffff", "#0d47a1"), []);
  const wood = useMemo(() => surfaceMaps("wood", 0.6, r.z1 - r.z0, 1.2), [r.z0, r.z1]);
  const len = r.z1 - r.z0;
  const cz = (r.z0 + r.z1) / 2;
  return (
    <group>
      <Room
        rect={r}
        height={LIFT.height}
        floor={C.marble}
        floorMap={{ kind: "marble", tile: 2, roughness: 0.18 }}
        wall="#ffffff"
        wallKind="marbleWhite"
        wallTile={1.4}
        ceiling="#4a4c50"
        plainCeiling
        open={["n", "s"]}
        shadows={shadows}
      />
      {LIFT.doorsZ.flatMap((z, i) =>
        ([-1, 1] as const).map((side) => (
          <LiftDoor key={`${side}:${z}`} side={side} z={z} floor={i * 2 + (side > 0 ? 2 : 1)} />
        )),
      )}
      {/* Plafon: bulkhead kayu hangat di kedua sisi, tengah gelap (foto 16) */}
      {[r.x0 + 0.35, r.x1 - 0.35].map((x) => (
        <mesh key={x} position={[x, LIFT.height - 0.075, cz]}>
          <boxGeometry args={[0.7, 0.15, len]} />
          <meshStandardMaterial {...wood} color="#a8784a" roughness={0.6} />
        </mesh>
      ))}
      {/* Lampu sorot kecil di bulkhead kayu */}
      <Instances limit={32}>
        <cylinderGeometry args={[0.085, 0.085, 0.02, 16]} />
        <meshStandardMaterial
          color="#fff"
          emissive="#ffe2b0"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
        {[r.x0 + 0.35, r.x1 - 0.35].flatMap((x) =>
          Array.from({ length: Math.floor(len / 1.5) }, (_, k) => (
            <Instance key={`${x}:${k}`} position={[x, LIFT.height - 0.16, r.z0 + 0.75 + k * 1.5]} />
          )),
        )}
      </Instances>
      {/* Lampu garis tersembunyi di tepi plafon gelap */}
      {[r.x0 + 0.9, r.x1 - 0.9].map((x) => (
        <mesh key={x} position={[x, LIFT.height - 0.03, cz]}>
          <boxGeometry args={[0.34, 0.03, len - 0.4]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#fff3dc"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* Garis marmer gelap di kaki dinding */}
      {[r.x0 + 0.08, r.x1 - 0.08].map((x) => (
        <mesh key={x} position={[x, 0.08, cz]}>
          <boxGeometry args={[0.02, 0.16, len]} />
          <meshStandardMaterial color={C.marbleDark} />
        </mesh>
      ))}
      {/* TV gantung di ujung utara (foto 16) */}
      <group position={[0, 2.55, r.z0 + 0.5]}>
        <mesh>
          <boxGeometry args={[1.9, 1.1, 0.07]} />
          <meshStandardMaterial color="#111214" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.043]}>
          <planeGeometry args={[1.82, 1.02]} />
          <meshStandardMaterial
            map={tv}
            emissiveMap={tv}
            color="#111111"
            emissive="#ffffff"
            emissiveIntensity={0.9}
          />
        </mesh>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.7, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.35, 8]} />
            <meshStandardMaterial color="#2a2b2e" />
          </mesh>
        ))}
      </group>
      {/* TV dinding di antara pintu lift */}
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * (r.x1 - 0.1), 1.85, -11.5]}>
          <mesh>
            <boxGeometry args={[0.05, 0.6, 1.0]} />
            <meshStandardMaterial color="#111214" roughness={0.4} />
          </mesh>
          <mesh position={[-side * 0.033, 0, 0]} rotation-y={-side * (Math.PI / 2)}>
            <planeGeometry args={[0.94, 0.54]} />
            <meshStandardMaterial
              map={tvSide}
              emissiveMap={tvSide}
              color="#111111"
              emissive="#ffffff"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      ))}
      {/* Tempat sampah baja di antara pintu */}
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * (r.x1 - 0.3), 0.36, -8.5]} castShadow={shadows}>
          <boxGeometry args={[0.32, 0.72, 0.32]} />
          <meshStandardMaterial
            {...surfaceMaps("steel", 0.32, 0.72, 0.6)}
            color="#d7dade"
            metalness={0.7}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

const POSTER_COLORS = [C.binusBlue, "#d9730d", "#0e7490", "#1e3a8a", "#b7791f", "#be123c"];
const POSTER_TITLES = [
  "Komunikasi Berkelas Dunia",
  "Global Class Program",
  "Beasiswa Prestasi",
  "Career Center",
  "Student Exchange",
  "Tech Week 2027",
  "Open House",
  "BINUS Festival",
  "Riset Mahasiswa",
  "Kompetisi Startup",
];

function PosterCorridor({ shadows }: { shadows: boolean }) {
  const r = CORRIDOR.rect;
  const H = CORRIDOR.height;
  const posters: number[] = [];
  // Dinding selatan: grafis dinding lebar di barat (foto 20), poster di sisanya.
  for (let x = -7.4; x < r.x1 - 1; x += 2.6) posters.push(x);
  const tex = useMemo(
    () => ({
      mural: muralTexture("Bergabunglah dengan Komunitas Berkelas Dunia"),
      kiosk: screenTexture("Peta Kampus", "#ffffff", "#0b4f9c"),
      exit: signTexture("EXIT", "#ffffff", "#0d8a3a"),
      hydrant: signTexture("HYDRANT", "#ffffff", "#c62828"),
    }),
    [],
  );
  const downs: number[] = [];
  for (let x = r.x0 + 0.85; x < r.x1; x += 1.7) downs.push(x);
  const cz = (r.z0 + r.z1) / 2;
  return (
    <group>
      <Room
        rect={r}
        height={H}
        floor={C.tile}
        floorMap={{ kind: "tile", tile: 0.6, roughness: 0.3, aspect: 2 }}
        wall={C.wallWhite}
        plainCeiling
        openings={{
          s: [[-2, 2]],
          // Depan perpustakaan seluruhnya kaca (foto b3): dinding koridor
          // hanya menyisakan bulkhead di atasnya.
          n: [
            [CLASSROOM.door.from, CLASSROOM.door.to],
            [LIBRARY.rect.x0, LIBRARY.rect.x1],
          ],
        }}
        shadows={shadows}
      />
      {/* Grafis dinding lebar (foto 20) */}
      <group position={[-12.2, 1.55, r.z1 - 0.085]} rotation-y={Math.PI}>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[6.3, 2.15, 0.02]} />
          <meshStandardMaterial color="#c7cbd0" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.006]}>
          <planeGeometry args={[6.2, 2.05]} />
          <meshStandardMaterial map={tex.mural} roughness={0.35} />
        </mesh>
      </group>
      {/* Poster di dinding selatan (foto 20) */}
      {posters
        .filter((x) => Math.abs(x) > 2.6)
        .map((x, i) => (
          <group key={x} position={[x, 1.6, r.z1 - 0.09]} rotation-y={Math.PI}>
            {/* Bingkai aluminium tipis */}
            <mesh position={[0, 0, -0.016]}>
              <boxGeometry args={[1.26, 1.66, 0.024]} />
              <meshStandardMaterial color="#c7cbd0" metalness={0.5} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.004]}>
              <planeGeometry args={[1.2, 1.6]} />
              <meshStandardMaterial
                map={posterTexture(pick(POSTER_TITLES, i), "#ffffff", pick(POSTER_COLORS, i))}
                roughness={0.5}
              />
            </mesh>
          </group>
        ))}
      {/* Garis kuning penanda di lantai */}
      <mesh rotation-x={-Math.PI / 2} position={[(r.x0 + r.x1) / 2, 0.006, r.z0 + 0.4]}>
        <planeGeometry args={[r.x1 - r.x0, 0.08]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      {/* Loker kayu berpintu dengan pegangan (foto 15) */}
      {CORRIDOR.lockers.map((x) => (
        <group key={x} position={[x, 0, r.z0 + 0.3]}>
          <mesh position={[0, 0.9, 0]} castShadow={shadows}>
            <boxGeometry args={[1.1, 1.8, 0.45]} />
            <meshStandardMaterial color={C.wood} />
          </mesh>
          {[0, 1, 2].flatMap((row) =>
            [-0.27, 0.27].map((dx) => (
              <mesh key={`${row}:${dx}`} position={[dx, 0.35 + row * 0.6, 0.232]}>
                <boxGeometry args={[0.03, 0.1, 0.02]} />
                <meshStandardMaterial color="#2b2d31" metalness={0.5} roughness={0.4} />
              </mesh>
            )),
          )}
          {[0.6, 1.2].map((y) => (
            <mesh key={y} position={[0, y, 0.228]}>
              <boxGeometry args={[1.1, 0.008, 0.01]} />
              <meshStandardMaterial color="#6f4a2c" />
            </mesh>
          ))}
          <mesh position={[0, 0.9, 0.228]}>
            <boxGeometry args={[0.008, 1.8, 0.01]} />
            <meshStandardMaterial color="#6f4a2c" />
          </mesh>
        </group>
      ))}
      {/* Bangku kayu berkaki baja (foto 15) */}
      {CORRIDOR.benches.map((x) => (
        <group key={`b${x}`} position={[x, 0, r.z0 + 0.28]}>
          <mesh position={[0, 0.45, 0]} castShadow={shadows}>
            <boxGeometry args={[1.6, 0.05, 0.42]} />
            <meshStandardMaterial color={C.wood} roughness={0.5} />
          </mesh>
          {[-0.7, 0.7].map((dx) => (
            <mesh key={dx} position={[dx, 0.22, 0]}>
              <boxGeometry args={[0.05, 0.44, 0.38]} />
              <meshStandardMaterial color="#2b2d31" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Kios info layar miring (foto 19) */}
      <group position={[CORRIDOR.kiosk.x, 0, CORRIDOR.kiosk.z]} rotation-y={Math.PI}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.5, 0.04, 0.5]} />
          <meshStandardMaterial color="#2b2d31" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.48, -0.05]} rotation-x={0.12}>
          <boxGeometry args={[0.1, 0.92, 0.08]} />
          <meshStandardMaterial color="#2b2d31" roughness={0.4} />
        </mesh>
        <group position={[0, 0.98, 0.02]} rotation-x={-0.9}>
          <mesh>
            <boxGeometry args={[0.6, 0.42, 0.04]} />
            <meshStandardMaterial color="#1c1d20" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.54, 0.36]} />
            <meshStandardMaterial
              map={tex.kiosk}
              emissiveMap={tex.kiosk}
              color="#111111"
              emissive="#ffffff"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      </group>
      {/* Tempat sampah putih di dekat lift lobby (foto 24) */}
      <mesh position={[2.6, 0.33, r.z1 - 0.3]} castShadow={shadows}>
        <boxGeometry args={[0.36, 0.66, 0.3]} />
        <meshStandardMaterial color="#f1f2f3" roughness={0.4} />
      </mesh>
      {/* Hidran dan APAR di dinding utara */}
      <group position={[5.2, 0, r.z0 + 0.1]}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.75, 0.95, 0.18]} />
          <meshStandardMaterial color="#c62828" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.52, 0.098]}>
          <planeGeometry args={[0.6, 0.075]} />
          <meshStandardMaterial map={tex.hydrant} roughness={0.5} />
        </mesh>
        <mesh position={[0.62, 0.3, 0.05]}>
          <cylinderGeometry args={[0.085, 0.085, 0.5, 20]} />
          <meshStandardMaterial color="#d32f2f" roughness={0.35} />
        </mesh>
      </group>
      {/* Tanda EXIT gantung di kedua ujung koridor */}
      {[r.x0 + 1.2, r.x1 - 1.2].map((x) => (
        <group
          key={`ex${x}`}
          position={[x, H - 0.3, cz]}
          rotation-y={x < 0 ? -Math.PI / 2 : Math.PI / 2}
        >
          <mesh>
            <boxGeometry args={[0.42, 0.17, 0.05]} />
            <meshStandardMaterial color="#e9ecef" roughness={0.4} />
          </mesh>
          {[1, -1].map((side) => (
            <mesh key={side} position={[0, 0, side * 0.033]} rotation-y={side > 0 ? 0 : Math.PI}>
              <planeGeometry args={[0.38, 0.13]} />
              <meshStandardMaterial
                map={tex.exit}
                emissiveMap={tex.exit}
                color="#222222"
                emissive="#ffffff"
                emissiveIntensity={0.9}
              />
            </mesh>
          ))}
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.01, 0.18, 0.01]} />
            <meshStandardMaterial color="#8a8f96" />
          </mesh>
        </group>
      ))}
      {/* Plafon rata: downlight bundar dan detektor asap (foto 24) */}
      <Instances limit={downs.length}>
        <cylinderGeometry args={[0.1, 0.1, 0.03, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8ee"
          emissiveIntensity={9}
          toneMapped={false}
        />
        {downs.map((x) => (
          <Instance key={x} position={[x, H - 0.012, cz]} />
        ))}
      </Instances>
      <Instances limit={6}>
        <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.5} />
        {[-12, -6, 0, 6, 12, 16].map((x) => (
          <Instance key={x} position={[x, H - 0.02, cz + 0.6]} />
        ))}
      </Instances>
    </group>
  );
}

/** Warna jok kursi kelas (foto 03, 14): merah, oranye, hijau muda, biru. */
const CHAIR_COLORS = ["#d62d2d", "#f07a1a", "#7cc242", "#2f8fd8", "#f07a1a"];

/** Kursi kerja beroda: 3 di tiap sisi panjang meja, 1 di tiap ujung. */
const CLASS_CHAIRS: ChairSpec[] = CLASSROOM.tables.flatMap((t, ti) => [
  ...[-0.75, 0, 0.75].flatMap((dx, ci) => [
    { x: t.x + dx, z: t.z - 0.95, rot: Math.PI, color: pick(CHAIR_COLORS, ti + ci) },
    { x: t.x + dx, z: t.z + 0.95, rot: 0, color: pick(CHAIR_COLORS, ti + ci + 2) },
  ]),
  { x: t.x - 1.55, z: t.z, rot: -Math.PI / 2, color: pick(CHAIR_COLORS, ti + 1) },
  { x: t.x + 1.55, z: t.z, rot: Math.PI / 2, color: pick(CHAIR_COLORS, ti + 3) },
]);

const TASK_SEAT = new RoundedBoxGeometry(0.48, 0.09, 0.46, 3, 0.04);
const TASK_BACK = new RoundedBoxGeometry(0.44, 0.44, 0.07, 3, 0.035);
const TASK_COL = new CylinderGeometry(0.025, 0.025, 0.3, 10);
const TASK_SPOKE = new BoxGeometry(0.3, 0.03, 0.045);
const TASK_WHEEL = new CylinderGeometry(0.028, 0.028, 0.03, 10);

/**
 * Kursi kerja beroda (foto 03, 14): jok dan sandaran berwarna, tiang gas,
 * kaki bintang lima hitam dengan roda. Semua instance, beberapa draw call.
 */
function TaskChairs({ items }: { items: ChairSpec[] }) {
  const at = (c: ChairSpec, ox: number, oz: number): [number, number] => [
    c.x + ox * Math.cos(c.rot) + oz * Math.sin(c.rot),
    c.z - ox * Math.sin(c.rot) + oz * Math.cos(c.rot),
  ];
  const spokes = items.flatMap((c, i) =>
    [0, 1, 2, 3, 4].map((k) => {
      const a = c.rot + i * 0.4 + (k / 5) * Math.PI * 2;
      return { x: c.x + Math.cos(a) * 0.15, z: c.z - Math.sin(a) * 0.15, a };
    }),
  );
  return (
    <group>
      <Instances limit={items.length} geometry={TASK_SEAT}>
        <meshStandardMaterial roughness={0.75} />
        {items.map((c, i) => (
          <Instance key={i} position={[c.x, 0.47, c.z]} rotation-y={c.rot} color={c.color} />
        ))}
      </Instances>
      <Instances limit={items.length} geometry={TASK_BACK}>
        <meshStandardMaterial roughness={0.75} />
        {items.map((c, i) => {
          const [x, z] = at(c, 0, 0.25);
          return (
            <Instance
              key={i}
              position={[x, 0.84, z]}
              rotation={new Euler(-0.12, c.rot, 0, "YXZ")}
              color={c.color}
            />
          );
        })}
      </Instances>
      {/* Tiang penyangga sandaran dari belakang jok */}
      <Instances limit={items.length}>
        <boxGeometry args={[0.06, 0.34, 0.025]} />
        <meshStandardMaterial color="#1f2124" roughness={0.5} />
        {items.map((c, i) => {
          const [x, z] = at(c, 0, 0.27);
          return (
            <Instance
              key={i}
              position={[x, 0.62, z]}
              rotation={new Euler(-0.12, c.rot, 0, "YXZ")}
            />
          );
        })}
      </Instances>
      <Instances limit={items.length} geometry={TASK_COL}>
        <meshStandardMaterial color="#2b2e33" metalness={0.5} roughness={0.35} />
        {items.map((c, i) => (
          <Instance key={i} position={[c.x, 0.27, c.z]} />
        ))}
      </Instances>
      <Instances limit={spokes.length} geometry={TASK_SPOKE}>
        <meshStandardMaterial color="#1f2124" roughness={0.5} />
        {spokes.map((s, i) => (
          <Instance key={i} position={[s.x, 0.09, s.z]} rotation-y={s.a} />
        ))}
      </Instances>
      <Instances limit={spokes.length} geometry={TASK_WHEEL}>
        <meshStandardMaterial color="#141518" roughness={0.5} />
        {spokes.map((s, i) => (
          <Instance
            key={i}
            position={[s.x + Math.cos(s.a) * 0.15, 0.03, s.z - Math.sin(s.a) * 0.15]}
            rotation-x={Math.PI / 2}
          />
        ))}
      </Instances>
    </group>
  );
}

/** Daun meja kelompok segi enam memanjang bersudut bulat (meja modular foto 14). */
const HEX_TOP = (() => {
  const sh = new Shape();
  const pts: [number, number][] = [
    [-1.25, 0],
    [-0.85, -0.62],
    [0.85, -0.62],
    [1.25, 0],
    [0.85, 0.62],
    [-0.85, 0.62],
  ];
  sh.moveTo(pts[0]![0], pts[0]![1]);
  for (const [x, y] of pts.slice(1)) sh.lineTo(x, y);
  sh.closePath();
  const g = new ExtrudeGeometry(sh, {
    depth: 0.035,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  g.rotateX(Math.PI / 2);
  return g;
})();

/**
 * Plafon terbuka kelas (foto 03, 14): pelat dicat putih, balok beton
 * melintang, saluran AC persegi dengan kisi, pipa, lampu TL gantung,
 * proyektor gantung, dan speaker.
 */
function ClassroomCeiling() {
  const r = CLASSROOM.rect;
  const H = CLASSROOM.height;
  const len = r.z1 - r.z0;
  const cz = (r.z0 + r.z1) / 2;
  const lights: [number, number][] = [];
  for (const x of [-14.5, -10.6, -7.4])
    for (const z of [-27.6, -25, -22.9, -20.3]) lights.push([x, z]);
  const grilles: [number, number][] = [];
  for (const z of [-28, -24, -20]) grilles.push([-12.5, z]);
  for (const z of [-27, -23]) grilles.push([-9.2, z]);
  return (
    <group>
      {/* Balok beton melintang */}
      {[-26.3, -21.6].map((z) => (
        <mesh key={z} position={[(r.x0 + r.x1) / 2, H - 0.2, z]}>
          <boxGeometry args={[r.x1 - r.x0, 0.4, 0.4]} />
          <meshStandardMaterial color="#ecebe7" roughness={0.9} userData={VLIGHT} />
        </mesh>
      ))}
      {/* Saluran AC putih di bawah balok */}
      <mesh position={[-12.5, H - 0.6, cz]}>
        <boxGeometry args={[0.7, 0.4, len]} />
        <meshStandardMaterial color="#f1f1ee" roughness={0.6} metalness={0.1} userData={VLIGHT} />
      </mesh>
      <mesh position={[-9.2, H - 0.55, cz]}>
        <boxGeometry args={[0.5, 0.3, len]} />
        <meshStandardMaterial color="#f1f1ee" roughness={0.6} metalness={0.1} userData={VLIGHT} />
      </mesh>
      <Instances limit={grilles.length}>
        <boxGeometry args={[0.36, 0.012, 0.9]} />
        <meshStandardMaterial color="#5d636b" roughness={0.7} />
        {grilles.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, x < -12 ? H - 0.806 : H - 0.706, z]} />
        ))}
      </Instances>
      {/* Pipa sprinkler dan listrik */}
      {[
        [-15.2, 0.05, "#d9dbde"],
        [-14.85, 0.035, "#c62828"],
        [-6.8, 0.04, "#d9dbde"],
      ].map(([x, rr, col]) => (
        <mesh key={x as number} position={[x as number, H - 0.5, cz]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[rr as number, rr as number, len, 10]} />
          <meshStandardMaterial color={col as string} roughness={0.5} userData={VLIGHT} />
        </mesh>
      ))}
      {/* Lampu TL gantung: rumah putih, diffuser menyala, dua kawat */}
      <Instances limit={lights.length}>
        <boxGeometry args={[0.14, 0.07, 1.26]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.5} />
        {lights.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, 2.66, z]} />
        ))}
      </Instances>
      <Instances limit={lights.length}>
        <boxGeometry args={[0.1, 0.02, 1.2]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8ea"
          emissiveIntensity={5}
          toneMapped={false}
        />
        {lights.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, 2.62, z]} />
        ))}
      </Instances>
      <Instances limit={lights.length * 2}>
        <boxGeometry args={[0.006, H - 2.7, 0.006]} />
        <meshStandardMaterial color="#8a8f96" />
        {lights.flatMap(([x, z]) =>
          [-0.5, 0.5].map((dz) => (
            <Instance key={`${x}:${z}:${dz}`} position={[x, (H + 2.7) / 2, z + dz]} />
          )),
        )}
      </Instances>
      {/* Proyektor gantung */}
      <group position={[-11, 0, -25.6]}>
        <mesh position={[0, H - 0.35, 0]}>
          <boxGeometry args={[0.04, 0.7, 0.04]} />
          <meshStandardMaterial color="#d9dbde" />
        </mesh>
        <mesh position={[0, H - 0.76, 0]}>
          <boxGeometry args={[0.38, 0.13, 0.32]} />
          <meshStandardMaterial color="#f2f2f0" roughness={0.4} />
        </mesh>
        <mesh position={[0, H - 0.76, -0.162]}>
          <circleGeometry args={[0.04, 16]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.1} />
        </mesh>
      </group>
      {/* Speaker di sudut depan */}
      {[r.x0 + 0.3, r.x1 - 0.3].map((x) => (
        <mesh key={x} position={[x, 2.75, r.z0 + 0.25]}>
          <boxGeometry args={[0.24, 0.34, 0.22]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Classroom({ shadows }: { shadows: boolean }) {
  const r = CLASSROOM.rect;
  const H = CLASSROOM.height;
  const tv = useMemo(() => screenTexture("Selamat Datang di Kelas"), []);
  // Panel papan tulis putih mengilap di dinding samping di bawah pita kuning (foto 03, 14).
  const boards: { x: number; z: number; ry: number; w: number }[] = [];
  for (const z of [-27.6, -25.2, -22.8, -20.4]) {
    boards.push({ x: r.x0 + 0.1, z, ry: Math.PI / 2, w: 2.3 });
    boards.push({ x: r.x1 - 0.1, z, ry: -Math.PI / 2, w: 2.3 });
  }
  return (
    <group>
      <Room
        rect={r}
        height={H}
        floor="#efeeea"
        floorMap={{ kind: "tile", tile: 0.6, roughness: 0.3, tint: "#fbfbfa" }}
        wall={C.wallWhite}
        plainCeiling
        ceiling="#e9e7e3"
        // Dinding selatan = dinding koridor (berpintu), jangan digambar dua kali.
        open={["s"]}
        shadows={shadows}
      />
      {/* Dinding koridor hanya setinggi 3,2 m: tutup celah sampai plafon kelas */}
      <mesh position={[(r.x0 + r.x1) / 2, (3.2 + H) / 2, r.z1]}>
        <boxGeometry args={[r.x1 - r.x0, H - 3.2, 0.15]} />
        <meshStandardMaterial color={C.wallWhite} roughness={0.85} />
      </mesh>
      {/* Pita kuning di dinding (foto 14) */}
      {[
        { pos: [(r.x0 + r.x1) / 2, 2.3, r.z0 + 0.09] as const, size: [r.x1 - r.x0, 0.25, 0.02] },
        { pos: [r.x0 + 0.09, 2.3, (r.z0 + r.z1) / 2] as const, size: [0.02, 0.25, r.z1 - r.z0] },
        { pos: [r.x1 - 0.09, 2.3, (r.z0 + r.z1) / 2] as const, size: [0.02, 0.25, r.z1 - r.z0] },
      ].map((b, i) => (
        <mesh key={i} position={[...b.pos]}>
          <boxGeometry args={b.size as [number, number, number]} />
          <meshStandardMaterial color={C.yellow} />
        </mesh>
      ))}
      {boards.map((b, i) => (
        <group key={`wb${i}`} position={[b.x, 1.5, b.z]} rotation-y={b.ry}>
          <mesh>
            <boxGeometry args={[b.w, 1.15, 0.02]} />
            <meshStandardMaterial color="#fbfbfa" roughness={0.12} />
          </mesh>
          <mesh position={[0, -0.6, 0.03]}>
            <boxGeometry args={[b.w, 0.03, 0.06]} />
            <meshStandardMaterial color="#b8bcc2" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Layar proyektor tarik di tengah dinding depan, TV di kiri-kanan */}
      <mesh position={[-11, 3.05, r.z0 + 0.16]}>
        <boxGeometry args={[2.7, 0.12, 0.12]} />
        <meshStandardMaterial color="#2b2d31" roughness={0.4} />
      </mesh>
      <mesh position={[-11, 2.15, r.z0 + 0.14]}>
        <boxGeometry args={[2.5, 1.65, 0.01]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.8} />
      </mesh>
      {[-14.2, -7.8].map((x) => (
        <group key={x} position={[x, 1.6, r.z0 + 0.12]}>
          <mesh>
            <boxGeometry args={[1.4, 0.8, 0.06]} />
            <meshStandardMaterial color="#111318" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.038]}>
            <planeGeometry args={[1.32, 0.72]} />
            <meshStandardMaterial
              map={tv}
              emissiveMap={tv}
              color="#111111"
              emissive="#ffffff"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      ))}
      {/* Meja dosen putih dengan monitor */}
      <group position={[-13.6, 0, r.z0 + 1.3]}>
        <mesh position={[0, 0.74, 0]} castShadow={shadows}>
          <boxGeometry args={[1.6, 0.04, 0.7]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.37, -0.32]}>
          <boxGeometry args={[1.56, 0.72, 0.03]} />
          <meshStandardMaterial color="#d9dbde" roughness={0.5} />
        </mesh>
        {[-0.76, 0.76].map((x) => (
          <mesh key={x} position={[x, 0.37, 0]}>
            <boxGeometry args={[0.04, 0.72, 0.66]} />
            <meshStandardMaterial color="#d9dbde" roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0.2, 1.0, -0.12]} rotation-y={Math.PI}>
          <boxGeometry args={[0.52, 0.32, 0.025]} />
          <meshStandardMaterial color="#141518" roughness={0.3} />
        </mesh>
      </group>
      {/* Meja kelompok segi enam putih berkaki krom (foto 14) */}
      {CLASSROOM.tables.map((t, ti) => (
        <group key={ti} position={[t.x, 0, t.z]}>
          <mesh geometry={HEX_TOP} position={[0, 0.765, 0]} castShadow={shadows}>
            <meshStandardMaterial color="#f5f5f3" roughness={0.3} />
          </mesh>
          {[-0.85, 0.85].flatMap((dx) =>
            [-0.5, 0.5].map((dz) => (
              <mesh key={`${dx}:${dz}`} position={[dx, 0.36, dz]}>
                <cylinderGeometry args={[0.022, 0.022, 0.72, 8]} />
                <meshStandardMaterial color="#b9bdc3" metalness={0.6} roughness={0.3} />
              </mesh>
            )),
          )}
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[1.7, 0.04, 0.04]} />
            <meshStandardMaterial color="#b9bdc3" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <TaskChairs items={CLASS_CHAIRS} />
      <ClassroomCeiling />
    </group>
  );
}

/** Tinggi papan rak ke-k (6 papan, rak 2,1 m, foto 25/44). */
const SHELF_BOARD = (k: number) => 0.08 + k * 0.4;

/**
 * Susunan buku acak tetap (seed) di setiap rak: punggung buku akademik
 * berwarna kalem, kebanyakan putih, abu, biru tua, dan krem (foto 25, 44).
 */
function makeBooks() {
  const out: { x: number; y: number; z: number; h: number; c: string }[] = [];
  const palette = [
    "#ece9e2",
    "#d5d8dc",
    "#2f5d7c",
    "#9fb7c9",
    "#f3efe6",
    "#1f3b5a",
    "#c8b99a",
    "#7a8a99",
    "#4a6b5d",
    "#e0d2b4",
  ];
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (const s of LIBRARY.shelves)
    for (const side of [-1, 1])
      for (let level = 0; level < 5; level++)
        for (let z = s.z - s.len / 2 + 0.1; z < s.z + s.len / 2 - 0.1; z += 0.075) {
          if (rnd() < 0.14) continue;
          const h = 0.22 + rnd() * 0.1;
          out.push({
            x: s.x + side * 0.13,
            y: SHELF_BOARD(level) + 0.015 + h / 2,
            z,
            h,
            c: pick(palette, Math.floor(rnd() * palette.length)),
          });
        }
  return out;
}

/** Dihitung sekali saat modul dimuat. */
const BOOKS = makeBooks();

/** Buku di rak sebagai satu InstancedMesh supaya ringan. */
function Books() {
  const ref = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const col = new Color();
    BOOKS.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z);
      o.scale.set(1, b.h / 0.3, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(b.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BOOKS.length]}>
      <boxGeometry args={[0.18, 0.3, 0.05]} />
      <meshStandardMaterial />
    </instancedMesh>
  );
}

const LIBRARY_CHAIRS: ChairSpec[] = [
  ...LIBRARY.desks.flatMap((d) =>
    Array.from({ length: Math.round(d.w / 1.2) }, (_, k) => ({
      x: d.x - d.w / 2 + 0.6 + k * 1.2,
      z: d.z + 0.75,
      rot: 0,
      color: "#1f2124",
    })),
  ),
  ...Array.from({ length: LIBRARY.booths.count }, (_, i) => ({
    x: LIBRARY.booths.x - 0.55,
    z: LIBRARY.booths.z0 + i * LIBRARY.booths.pitch,
    rot: -Math.PI / 2,
    color: "#111827",
  })),
  ...LIBRARY.tables.flatMap((t) =>
    [-0.8, 0, 0.8].flatMap((dx) => [
      { x: t.x + dx, z: t.z - 0.85, rot: Math.PI, color: "#1f2124" },
      { x: t.x + dx, z: t.z + 0.85, rot: 0, color: "#1f2124" },
    ]),
  ),
  {
    x: LIBRARY.circulation.x + 0.75,
    z: LIBRARY.circulation.z - 0.5,
    rot: Math.PI / 2,
    color: "#1f2124",
  },
];

/**
 * Detail Knowledge Center: meja sirkulasi berdaun hitam dengan tulisan emas
 * (foto 45, 47), bangku batu biru (foto 47), tiang gerbang keamanan di pintu
 * (foto 27), jam dinding (foto 26), dan troli buku hijau (foto 08).
 */
function LibraryDetails({ shadows }: { shadows: boolean }) {
  const r = LIBRARY.rect;
  const c = LIBRARY.circulation;
  const circ = useMemo(() => signTexture("CIRCULATION", "#e9b934"), []);
  return (
    <group>
      <group position={[c.x, 0, c.z]}>
        <mesh position={[0, 0.52, 0]} castShadow={shadows}>
          <boxGeometry args={[c.w, 1.04, c.d]} />
          <meshStandardMaterial color="#8a7a69" roughness={0.5} />
        </mesh>
        <mesh position={[-0.04, 1.065, 0]}>
          <boxGeometry args={[c.w + 0.12, 0.05, c.d + 0.1]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.25} />
        </mesh>
        <mesh position={[-c.w / 2 - 0.008, 0.7, 0]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[1.9, 0.2375]} />
          <meshStandardMaterial map={circ} transparent roughness={0.3} metalness={0.6} />
        </mesh>
        <mesh position={[0.1, 1.3, -0.5]} rotation-y={-Math.PI / 2}>
          <boxGeometry args={[0.52, 0.32, 0.025]} />
          <meshStandardMaterial color="#141518" roughness={0.3} />
        </mesh>
      </group>
      {/* Bangku batu biru bertumpuk */}
      {LIBRARY.pebbles.map((p) => (
        <group key={p.x} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.2, 0]} scale={[0.46, 0.2, 0.4]} castShadow={shadows}>
            <sphereGeometry args={[1, 24, 12]} />
            <meshStandardMaterial color="#5b86b8" roughness={0.8} />
          </mesh>
          <mesh position={[0.05, 0.5, -0.03]} scale={[0.38, 0.17, 0.33]} castShadow={shadows}>
            <sphereGeometry args={[1, 24, 12]} />
            <meshStandardMaterial color="#6a93c2" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Tiang gerbang keamanan di sisi pintu */}
      {[LIBRARY.door.from + 0.15, LIBRARY.door.to - 0.15].map((x) => (
        <group key={x} position={[x, 0, r.z1 - 0.62]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.18, 1.0, 0.8]} />
            <meshStandardMaterial color="#c3c7cc" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.005, 0]}>
            <boxGeometry args={[0.16, 0.01, 0.74]} />
            <meshStandardMaterial color="#1c1d20" roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Jam dinding di dinding barat */}
      <group position={[r.x0 + 0.09, 2.55, -21.4]} rotation-y={Math.PI / 2}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.2, 0.2, 0.04, 32]} />
          <meshStandardMaterial color="#1c1d20" />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <circleGeometry args={[0.18, 32]} />
          <meshStandardMaterial color="#f7f7f5" />
        </mesh>
        <mesh position={[0.03, 0.05, 0.03]} rotation-z={-0.6}>
          <boxGeometry args={[0.012, 0.13, 0.004]} />
          <meshStandardMaterial color="#1c1d20" />
        </mesh>
        <mesh position={[-0.04, -0.01, 0.03]} rotation-z={1.3}>
          <boxGeometry args={[0.012, 0.09, 0.004]} />
          <meshStandardMaterial color="#1c1d20" />
        </mesh>
      </group>
      {/* Troli buku hijau di ujung rak */}
      <group position={[LIBRARY.trolley.x, 0, LIBRARY.trolley.z]} rotation-y={Math.PI / 2}>
        {[0.25, 0.6, 0.95].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[0.85, 0.02, 0.42]} />
            <meshStandardMaterial color="#7d9157" roughness={0.5} metalness={0.3} />
          </mesh>
        ))}
        {[-0.41, 0.41].flatMap((x) =>
          [-0.2, 0.2].map((z) => (
            <mesh key={`${x}:${z}`} position={[x, 0.55, z]}>
              <boxGeometry args={[0.025, 1.0, 0.025]} />
              <meshStandardMaterial color="#7d9157" roughness={0.5} metalness={0.3} />
            </mesh>
          )),
        )}
        {[0.25, 0.6].flatMap((y, row) =>
          [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
            <mesh key={`${y}:${k}`} position={[-0.36 + k * 0.09, y + 0.13, 0]}>
              <boxGeometry args={[0.05, 0.24 - ((k + row) % 3) * 0.02, 0.18]} />
              <meshStandardMaterial color={pick(["#ece9e2", "#2f5d7c", "#c8b99a"], k + row)} />
            </mesh>
          )),
        )}
      </group>
    </group>
  );
}

function Library({ shadows }: { shadows: boolean }) {
  const r = LIBRARY.rect;
  const b = LIBRARY.booths;
  const sign = useMemo(() => signTexture("KNOWLEDGE CENTER"), []);
  const doorX = (LIBRARY.door.from + LIBRARY.door.to) / 2;
  return (
    <group>
      {/* Papan "Knowledge Center" di atas pintu kaca (foto 27 / b3) */}
      <mesh position={[doorX, 2.85, r.z1 + 0.108]}>
        <planeGeometry args={[4.4, 0.55]} />
        <meshStandardMaterial map={sign} transparent roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[doorX, 2.85, r.z1 + 0.08]}>
        <boxGeometry args={[4.8, 0.7, 0.04]} />
        <meshStandardMaterial color="#e7e8ea" metalness={0.3} roughness={0.3} />
      </mesh>
      {/* Keset hitam di depan pintu */}
      <mesh rotation-x={-Math.PI / 2} position={[doorX, 0.006, r.z1 + 0.8]}>
        <planeGeometry args={[1.8, 1.1]} />
        <meshStandardMaterial color="#1f2124" roughness={1} />
      </mesh>
      <Room
        rect={r}
        height={LIBRARY.height}
        floor="#f4f2ee"
        floorMap={{ kind: "tile", tile: 1.2, roughness: 0.14, tint: "#f7f9fc" }}
        wall={C.wallGrey}
        open={["s"]}
        glass={["n"]}
        shadows={shadows}
      />
      {/* Depan kaca perpustakaan sedikit di dalam ruangan (tidak berimpit dengan
          dinding koridor), dengan celah pintu (foto b3). */}
      {[
        [r.x0, LIBRARY.door.from],
        [LIBRARY.door.to, r.x1],
      ].map(([a, b]) => {
        const len = b! - a!;
        const z = r.z1 - 0.12;
        return (
          <group key={a}>
            <mesh position={[(a! + b!) / 2, 1.25, z]}>
              <boxGeometry args={[len, 2.5, 0.03]} />
              <meshStandardMaterial color={C.glass} transparent opacity={0.28} roughness={0.05} />
            </mesh>
            {Array.from({ length: Math.round(len / 1.5) + 1 }, (_, k) => (
              <mesh key={k} position={[a! + (k * len) / Math.round(len / 1.5), 1.25, z]}>
                <boxGeometry args={[0.06, 2.5, 0.06]} />
                <meshStandardMaterial color="#4b5057" metalness={0.6} roughness={0.35} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* Rak tinggi berangka abu gelap, panel ujung kayu, label (foto 25, 44) */}
      {LIBRARY.shelves.map((s) => (
        <group key={s.x}>
          <mesh position={[s.x, 1.08, s.z]} castShadow={shadows}>
            <boxGeometry args={[0.03, 2.16, s.len]} />
            <meshStandardMaterial color="#3f4247" roughness={0.6} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((lv) => (
            <mesh key={lv} position={[s.x, SHELF_BOARD(lv), s.z]}>
              <boxGeometry args={[0.5, 0.03, s.len]} />
              <meshStandardMaterial color="#45484e" roughness={0.55} />
            </mesh>
          ))}
          {[-1, 1].map((e) => (
            <group key={e}>
              <mesh position={[s.x, 1.08, s.z + e * (s.len / 2 + 0.02)]} castShadow={shadows}>
                <boxGeometry args={[0.54, 2.16, 0.045]} />
                <meshStandardMaterial color="#8a7a69" roughness={0.5} />
              </mesh>
              {/* Label klasifikasi buku */}
              <mesh
                position={[s.x, 1.65, s.z + e * (s.len / 2 + 0.051)]}
                rotation-y={e > 0 ? 0 : Math.PI}
              >
                <planeGeometry args={[0.32, 0.16]} />
                <meshStandardMaterial color="#f4f4f2" roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <Books />
      {/* Garis hitam di lantai putih mengilap, mengikuti lorong rak (foto 25, 26, 44) */}
      {[
        [8.4, -25.4, 0.08, 6.2],
        [10.4, -25.4, 0.08, 6.2],
        [12.6, -24.4, 0.08, 9.4],
        [11.1, -28.9, 9.8, 0.08],
        [15.2, -21.6, 4.6, 0.08],
      ].map(([x, z, w, d]) => (
        <mesh key={`${x}:${z}`} rotation-x={-Math.PI / 2} position={[x!, 0.004, z!]}>
          <planeGeometry args={[w!, d!]} />
          <meshStandardMaterial color="#1b1c1f" roughness={0.2} />
        </mesh>
      ))}
      {/* Bilik belajar berpanel oranye menghadap kaca, dengan monitor (foto 44, 08) */}
      {LIBRARY.desks.map((d) => (
        <group key={d.x}>
          <mesh position={[d.x, 0.74, d.z]} castShadow={shadows}>
            <boxGeometry args={[d.w, 0.04, d.d]} />
            <meshStandardMaterial color="#26282c" roughness={0.35} />
          </mesh>
          <mesh position={[d.x, 0.58, d.z - d.d / 2 + 0.04]}>
            <boxGeometry args={[d.w, 1.16, 0.06]} />
            <meshStandardMaterial color="#e8741a" roughness={0.55} />
          </mesh>
          {Array.from({ length: Math.round(d.w / 1.2) + 1 }, (_, k) => (
            <mesh key={k} position={[d.x - d.w / 2 + k * 1.2, 0.95, d.z]} castShadow={shadows}>
              <boxGeometry args={[0.05, 0.46, d.d]} />
              <meshStandardMaterial color="#e8741a" roughness={0.55} />
            </mesh>
          ))}
          {[-1, 1].map((e) => (
            <mesh key={e} position={[d.x + (e * (d.w - 0.05)) / 2, 0.37, d.z]}>
              <boxGeometry args={[0.05, 0.74, d.d]} />
              <meshStandardMaterial color="#e8741a" roughness={0.55} />
            </mesh>
          ))}
          {Array.from({ length: Math.round(d.w / 1.2) }, (_, k) => (
            <group key={`m${k}`} position={[d.x - d.w / 2 + 0.6 + k * 1.2, 0, d.z - 0.12]}>
              <mesh position={[0, 1.0, 0]}>
                <boxGeometry args={[0.52, 0.32, 0.025]} />
                <meshStandardMaterial color="#141518" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.8, -0.02]}>
                <boxGeometry args={[0.05, 0.12, 0.05]} />
                <meshStandardMaterial color="#141518" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.765, 0.18]}>
                <boxGeometry args={[0.42, 0.015, 0.14]} />
                <meshStandardMaterial color="#2b2d31" roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* Meja belajar besar krem berkaki krom (foto 25, 26) */}
      {LIBRARY.tables.map((t) => (
        <group key={t.z} position={[t.x, 0, t.z]}>
          <mesh position={[0, 0.74, 0]} castShadow={shadows}>
            <boxGeometry args={[2.4, 0.04, 1.2]} />
            <meshStandardMaterial color="#ece6da" roughness={0.35} />
          </mesh>
          {[-1.12, 1.12].flatMap((x) =>
            [-0.52, 0.52].map((z) => (
              <mesh key={`${x}:${z}`} position={[x, 0.36, z]}>
                <boxGeometry args={[0.05, 0.72, 0.05]} />
                <meshStandardMaterial color="#c3c7cc" metalness={0.6} roughness={0.3} />
              </mesh>
            )),
          )}
        </group>
      ))}
      {/* Bilik kayu di dinding timur (foto 13) */}
      {Array.from({ length: b.count + 1 }, (_, i) => (
        <mesh
          key={`p${i}`}
          position={[b.x, 0.75, b.z0 - b.pitch / 2 + i * b.pitch]}
          castShadow={shadows}
        >
          <boxGeometry args={[1.2, 1.5, 0.05]} />
          <meshStandardMaterial color="#8a7a69" />
        </mesh>
      ))}
      {Array.from({ length: b.count }, (_, i) => (
        <group key={`d${i}`}>
          <mesh position={[b.x + 0.15, 0.74, b.z0 + i * b.pitch]}>
            <boxGeometry args={[0.8, 0.04, 1.1]} />
            <meshStandardMaterial color="#9b8b78" />
          </mesh>
        </group>
      ))}
      <LibraryDetails shadows={shadows} />
      <Chairs items={LIBRARY_CHAIRS} />
      <CeilingLights rect={r} y={LIBRARY.height} every={3} size={[1.2, 0.25]} />
    </group>
  );
}

export function CampusModel({ shadows }: { shadows: boolean }) {
  return (
    <group name="campus-root">
      {/* Tanah di luar gedung */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color="#a4aa9c" roughness={0.95} />
      </mesh>
      <Lobby shadows={shadows} />
      <LiftLobby shadows={shadows} />
      <PosterCorridor shadows={shadows} />
      <Classroom shadows={shadows} />
      <Library shadows={shadows} />
      <Outdoor shadows={shadows} />
      <Atrium shadows={shadows} />
      <Building />
    </group>
  );
}
