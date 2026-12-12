"use client";

import { Instance, Instances, RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, CylinderGeometry, Euler, InstancedMesh, Object3D } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CLASSROOM, CORRIDOR, LIBRARY, LIFT, LOBBY, type Rect } from "./layout";
import { C } from "./palette";
import { posterTexture, screenTexture, signTexture, surfaceMaps } from "./textures";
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
  floorMap?: { kind: Parameters<typeof surfaceMaps>[0]; tile: number; roughness?: number };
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
    () => (floorMap ? surfaceMaps(floorMap.kind, w, d, floorMap.tile) : null),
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
        glass: glass.includes(side) && s.y0 === 0,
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
            <mesh position={[wl.pos[0], wl.size[1] - 0.05, wl.pos[2]]}>
              <boxGeometry args={[wl.size[0] + 0.02, 0.1, wl.size[2] + 0.02]} />
              <meshStandardMaterial color="#5b6168" />
            </mesh>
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
            <mesh position={[wl.pos[0], 2.4, wl.pos[2]]}>
              <boxGeometry args={[wl.size[0] + 0.02, 0.05, wl.size[2] + 0.02]} />
              <meshStandardMaterial color="#4b5057" metalness={0.6} roughness={0.35} />
            </mesh>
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

/** Petak granit terang acak (tetap sama tiap kunjungan). */
const LOBBY_PATCHES = (() => {
  let seed = 4242;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out: { x: number; z: number; w: number; d: number; mid: boolean }[] = [];
  let i = 0;
  for (let z = -3; z < 11.5; z += 1.1 + r() * 0.9) {
    const w = 2.5 + r() * 7;
    const x = -9 + w / 2 + r() * (18 - w);
    // Pita abu terang dan abu sedang berselang (foto 21)
    out.push({ x, z, w, d: 0.45 + r() * 0.6, mid: i++ % 3 === 2 });
  }
  return out;
})();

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
        shadows={shadows}
      />
      {/* Petak granit abu terang tak beraturan di lantai hitam (foto 18, 21, 22) */}
      {LOBBY_PATCHES.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, 0.003, p.z]}>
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
            <meshStandardMaterial color={C.sofa} roughness={0.6} />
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
                <meshStandardMaterial color={C.sofa} roughness={0.55} />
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
            <meshStandardMaterial color={C.sofa} roughness={0.75} />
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
      {/* Kisi AC memanjang di plafon (foto 21) */}
      {[-7.4, -2.2, 3.0, 8.2].flatMap((x) =>
        [-1, 3, 7, 11].map((z) => (
          <mesh
            key={`ac${x}:${z}`}
            rotation-x={Math.PI / 2}
            position={[x, LOBBY.height - 0.012, z]}
          >
            <planeGeometry args={[0.18, 1.4]} />
            <meshStandardMaterial color="#8a8f96" roughness={0.6} />
          </mesh>
        )),
      )}
      {/* Lampu garis panjang di plafon (foto 18, 21) */}
      <CeilingLights rect={r} y={LOBBY.height} every={2.6} size={[0.12, 5]} />
      {/* Bulkhead plafon di atas pilar */}
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, LOBBY.height - 0.25, (r.z0 + r.z1) / 2]}>
          <boxGeometry args={[1.4, 0.5, r.z1 - r.z0]} />
          <meshStandardMaterial color="#f4f4f1" roughness={0.9} />
        </mesh>
      ))}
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
  const posters: number[] = [];
  for (let x = r.x0 + 1.5; x < r.x1 - 1; x += 2.6) posters.push(x);
  return (
    <group>
      <Room
        rect={r}
        height={CORRIDOR.height}
        floor={C.tile}
        floorMap={{ kind: "tile", tile: 1.2, roughness: 0.3 }}
        wall={C.wallWhite}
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
      <mesh rotation-x={-Math.PI / 2} position={[(r.x0 + r.x1) / 2, 0.003, r.z0 + 0.4]}>
        <planeGeometry args={[r.x1 - r.x0, 0.08]} />
        <meshStandardMaterial color={C.yellow} />
      </mesh>
      {/* Loker kayu (foto 15) */}
      {CORRIDOR.lockers.map((x) => (
        <mesh key={x} position={[x, 0.9, r.z0 + 0.3]} castShadow={shadows}>
          <boxGeometry args={[1.1, 1.8, 0.45]} />
          <meshStandardMaterial color={C.wood} />
        </mesh>
      ))}
      <CeilingLights rect={r} y={CORRIDOR.height} every={3} size={[0.4, 0.4]} />
    </group>
  );
}

const CHAIR_COLORS = [C.orange, "#22c55e", "#3b82f6", "#ef4444", C.yellow];

const CLASS_CHAIRS: ChairSpec[] = CLASSROOM.tables.flatMap((t, ti) =>
  [-0.7, 0, 0.7].flatMap((dx, ci) => [
    { x: t.x + dx, z: t.z - 0.9, rot: Math.PI, color: pick(CHAIR_COLORS, ti + ci) },
    { x: t.x + dx, z: t.z + 0.9, rot: 0, color: pick(CHAIR_COLORS, ti + ci + 2) },
  ]),
);

function Classroom({ shadows }: { shadows: boolean }) {
  const r = CLASSROOM.rect;
  return (
    <group>
      <Room
        rect={r}
        height={CLASSROOM.height}
        floor="#e7e5e0"
        floorMap={{ kind: "tile", tile: 1.2, roughness: 0.35 }}
        wall={C.wallWhite}
        // Dinding selatan = dinding koridor (berpintu), jangan digambar dua kali.
        open={["s"]}
        shadows={shadows}
      />
      {/* Pita kuning di dinding (foto 14) */}
      {[
        { pos: [(r.x0 + r.x1) / 2, 2.2, r.z0 + 0.09] as const, size: [r.x1 - r.x0, 0.25, 0.02] },
        { pos: [r.x0 + 0.09, 2.2, (r.z0 + r.z1) / 2] as const, size: [0.02, 0.25, r.z1 - r.z0] },
        { pos: [r.x1 - 0.09, 2.2, (r.z0 + r.z1) / 2] as const, size: [0.02, 0.25, r.z1 - r.z0] },
      ].map((b, i) => (
        <mesh key={i} position={[...b.pos]}>
          <boxGeometry args={b.size as [number, number, number]} />
          <meshStandardMaterial color={C.yellow} />
        </mesh>
      ))}
      {/* Papan tulis, layar proyektor, dan TV di dinding depan */}
      <mesh position={[-11, 1.5, r.z0 + 0.1]}>
        <boxGeometry args={[3.6, 1.2, 0.05]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      <mesh position={[-14.2, 1.6, r.z0 + 0.12]}>
        <boxGeometry args={[1.4, 0.8, 0.06]} />
        <meshStandardMaterial color="#111827" emissive="#1e3a8a" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[-7.8, 1.6, r.z0 + 0.12]}>
        <boxGeometry args={[1.4, 0.8, 0.06]} />
        <meshStandardMaterial color="#111827" emissive="#1e3a8a" emissiveIntensity={0.3} />
      </mesh>
      {/* Meja dosen */}
      <mesh position={[-11, 0.4, r.z0 + 1.6]} castShadow={shadows}>
        <boxGeometry args={[1.6, 0.8, 0.7]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      {/* Kelompok meja putih dengan kursi warna-warni (foto 03, 14) */}
      {CLASSROOM.tables.map((t, ti) => (
        <group key={ti}>
          <RoundedBox
            args={[2.4, 0.04, 1.2]}
            radius={0.018}
            smoothness={2}
            position={[t.x, 0.74, t.z]}
            castShadow={shadows}
            receiveShadow={shadows}
          >
            <meshStandardMaterial color="#f4f4f2" roughness={0.35} />
          </RoundedBox>
          {[-0.9, 0.9].flatMap((dx) =>
            [-0.45, 0.45].map((dz) => (
              <mesh key={`${dx}:${dz}`} position={[t.x + dx, 0.36, t.z + dz]}>
                <cylinderGeometry args={[0.025, 0.025, 0.72, 6]} />
                <meshStandardMaterial color="#9ca3af" />
              </mesh>
            )),
          )}
        </group>
      ))}
      <Chairs items={CLASS_CHAIRS} />
      <CeilingLights rect={r} y={CLASSROOM.height} every={2.5} size={[1.2, 0.25]} />
    </group>
  );
}

/** Susunan buku acak tetap (seed) di setiap rak. */
function makeBooks() {
  const out: { x: number; y: number; z: number; h: number; c: string }[] = [];
  const palette = ["#7f1d1d", "#1e3a8a", "#065f46", "#92400e", "#334155", "#a16207", "#6d28d9"];
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (const s of LIBRARY.shelves)
    for (const side of [-1, 1])
      for (let level = 0; level < 4; level++)
        for (let z = s.z - s.len / 2 + 0.1; z < s.z + s.len / 2 - 0.1; z += 0.07) {
          if (rnd() < 0.12) continue;
          const h = 0.22 + rnd() * 0.1;
          out.push({
            x: s.x + side * 0.15,
            y: 0.12 + level * 0.45 + h / 2,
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
    [-1.8, -0.6, 0.6, 1.8].map((dx) => ({ x: d.x + dx, z: d.z + 0.8, rot: 0, color: "#1f2937" })),
  ),
  ...Array.from({ length: LIBRARY.booths.count }, (_, i) => ({
    x: LIBRARY.booths.x - 0.55,
    z: LIBRARY.booths.z0 + i * LIBRARY.booths.pitch,
    rot: -Math.PI / 2,
    color: "#111827",
  })),
  ...[0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * Math.PI * 2;
    return {
      x: LIBRARY.round.x + Math.sin(a) * 1.5,
      z: LIBRARY.round.z + Math.cos(a) * 1.5,
      rot: a,
      color: "#111827",
    };
  }),
];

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
        floor="#e9e6e0"
        floorMap={{ kind: "tile", tile: 1.2, roughness: 0.14 }}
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
      {/* Rak buku (foto 08) */}
      {LIBRARY.shelves.map((s) => (
        <group key={s.x}>
          <mesh position={[s.x, 0.95, s.z]} castShadow={shadows}>
            <boxGeometry args={[0.04, 1.9, s.len]} />
            <meshStandardMaterial color={C.woodDark} />
          </mesh>
          {[0, 1, 2, 3, 4].map((lv) => (
            <mesh key={lv} position={[s.x, 0.1 + lv * 0.45, s.z]}>
              <boxGeometry args={[0.5, 0.03, s.len]} />
              <meshStandardMaterial color={C.woodDark} />
            </mesh>
          ))}
          {[-1, 1].map((e) => (
            <mesh key={e} position={[s.x, 0.95, s.z + (e * s.len) / 2]}>
              <boxGeometry args={[0.5, 1.9, 0.04]} />
              <meshStandardMaterial color={C.woodDark} />
            </mesh>
          ))}
        </group>
      ))}
      <Books />
      {/* Garis hitam di lantai putih mengilap (foto b1, c1) */}
      {[9.2, 11.6, 15.6].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, 0.004, -27.2]}>
          <planeGeometry args={[0.1, 6.8]} />
          <meshStandardMaterial color="#1b1c1f" roughness={0.2} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[12, 0.004, -23.4]}>
        <planeGeometry args={[11.2, 0.1]} />
        <meshStandardMaterial color="#1b1c1f" roughness={0.2} />
      </mesh>
      {/* Meja belajar berpanel oranye dengan sekat tinggi (foto 08, c1) */}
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
          {Array.from({ length: Math.round(d.w / 1.25) + 1 }, (_, k) => (
            <mesh
              key={k}
              position={[d.x - d.w / 2 + (k * d.w) / Math.round(d.w / 1.25), 0.95, d.z]}
              castShadow={shadows}
            >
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
        </group>
      ))}
      {/* Bilik belajar di dinding timur (foto 13) */}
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
      {/* Meja diskusi bundar (foto 10) */}
      <mesh position={[LIBRARY.round.x, 0.74, LIBRARY.round.z]} castShadow={shadows}>
        <cylinderGeometry args={[LIBRARY.round.r, LIBRARY.round.r, 0.05, 32]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <mesh position={[LIBRARY.round.x, 0.37, LIBRARY.round.z]}>
        <cylinderGeometry args={[0.1, 0.25, 0.72, 12]} />
        <meshStandardMaterial color="#374151" />
      </mesh>
      {/* Langit-langit bundar kuning hangat (foto 10) */}
      <mesh position={[LIBRARY.round.x, LIBRARY.height - 0.15, LIBRARY.round.z]}>
        <cylinderGeometry args={[2, 2, 0.1, 32]} />
        <meshStandardMaterial color="#f3d9a4" emissive="#f3d9a4" emissiveIntensity={0.4} />
      </mesh>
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
