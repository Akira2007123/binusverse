"use client";

import { Instance, Instances } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, Object3D } from "three";
import { CLASSROOM, CORRIDOR, LIBRARY, LIFT, LOBBY, type Rect } from "./layout";
import { surface } from "./textures";

/**
 * Kampus 3D sementara dari bentuk sederhana, mengikuti foto referensi
 * (docs/referensi-ruangan): lobi utama, lift lobby, koridor poster, ruang
 * kelas, dan perpustakaan. Drop-off, taman, dan atrium menyusul.
 */

// Palet dari foto
const C = {
  granite: "#4b4f56",
  graniteLight: "#b4b9c0",
  pillar: "#f2f2ef",
  wallWhite: "#eeeeea",
  wallGrey: "#d9d9d6",
  marble: "#c9c2b6",
  marbleDark: "#8f877b",
  steel: "#c3c7cc",
  ceiling: "#f7f7f5",
  tile: "#e9e3d8",
  wood: "#b98a55",
  woodDark: "#6f4a2c",
  sofa: "#1d1f22",
  glass: "#bfe3f2",
  orange: "#f7941d",
  binusBlue: "#0a5da8",
  yellow: "#f2c230",
  screen: "#2d9cdb",
  green: "#4f9a4a",
};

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
  shadows,
}: {
  rect: Rect;
  height: number;
  floor: string;
  /** Tekstur lantai dan ukuran ulangnya (meter). */
  floorMap?: { kind: Parameters<typeof surface>[0]; tile: number; roughness?: number };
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
    () => (floorMap ? surface(floorMap.kind, w, d, floorMap.tile) : null),
    [floorMap, w, d],
  );
  const ceilTex = useMemo(() => surface("ceiling", w, d, 1.2), [w, d]);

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
            map={floorTex}
            roughness={floorMap?.roughness ?? 0.35}
            envMapIntensity={0.6}
          />
        ) : (
          <meshStandardMaterial color={floor} roughness={0.5} />
        )}
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[cx, height, cz]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={ceiling} map={ceilTex} roughness={0.9} />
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
          </group>
        ) : (
          <group key={i}>
            <mesh position={wl.pos} receiveShadow={shadows}>
              <boxGeometry args={wl.size} />
              <meshStandardMaterial color={wall} roughness={0.85} />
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

/**
 * Kursi sebagai instance (dudukan, sandaran, kaki), jadi ratusan kursi tetap
 * tiga draw call saja.
 */
function Chairs({ items }: { items: ChairSpec[] }) {
  const at = (c: ChairSpec, ox: number, oz: number): [number, number, number] => [
    c.x + ox * Math.cos(c.rot) + oz * Math.sin(c.rot),
    0,
    c.z - ox * Math.sin(c.rot) + oz * Math.cos(c.rot),
  ];
  return (
    <group>
      <Instances limit={items.length}>
        <boxGeometry args={[0.46, 0.07, 0.44]} />
        <meshStandardMaterial roughness={0.55} />
        {items.map((c, i) => {
          const p = at(c, 0, 0);
          return (
            <Instance key={i} position={[p[0], 0.46, p[2]]} rotation-y={c.rot} color={c.color} />
          );
        })}
      </Instances>
      <Instances limit={items.length}>
        <boxGeometry args={[0.46, 0.5, 0.05]} />
        <meshStandardMaterial roughness={0.55} />
        {items.map((c, i) => {
          const p = at(c, 0, 0.2);
          return (
            <Instance
              key={i}
              position={[p[0], 0.78, p[2]]}
              rotation={[-0.12 * 0, c.rot, 0]}
              color={c.color}
            />
          );
        })}
      </Instances>
      <Instances limit={items.length}>
        <cylinderGeometry args={[0.025, 0.035, 0.44, 8]} />
        <meshStandardMaterial color="#8b9097" metalness={0.6} roughness={0.35} />
        {items.map((c, i) => (
          <Instance key={i} position={[c.x, 0.22, c.z]} />
        ))}
      </Instances>
    </group>
  );
}

function Lobby({ shadows }: { shadows: boolean }) {
  const r = LOBBY.rect;
  return (
    <group>
      <Room
        rect={r}
        height={LOBBY.height}
        floor={C.granite}
        floorMap={{ kind: "granite", tile: 1.2, roughness: 0.32 }}
        wall={C.wallWhite}
        openings={{ n: [[-2, 2]], s: [[-3, 3]] }}
        glass={["e", "s"]}
        shadows={shadows}
      />
      {/* Garis granit terang di lantai (foto 18, 21) */}
      {[-7, -2.5, 2, 6.5, 10].map((z, i) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[i % 2 ? 1.5 : -1.5, 0.003, z]}>
          <planeGeometry args={[14, 0.6]} />
          <meshStandardMaterial color={C.graniteLight} roughness={0.3} />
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
          <mesh position={[0, 0.22, 0]} castShadow={shadows}>
            <boxGeometry args={[s.w, 0.44, s.d]} />
            <meshStandardMaterial color={C.sofa} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.6, s.d / 2 - 0.1]} castShadow={shadows}>
            <boxGeometry args={[s.w, 0.5, 0.2]} />
            <meshStandardMaterial color={C.sofa} roughness={0.6} />
          </mesh>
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
      {/* Dinding aksen gelap di sekitar pintu lift lobby (foto 22) */}
      <mesh position={[-5.5, 2.5, r.z0 + 0.1]}>
        <boxGeometry args={[7, 5, 0.05]} />
        <meshStandardMaterial color="#4a4d52" roughness={0.3} />
      </mesh>
      <mesh position={[5.5, 2.5, r.z0 + 0.1]}>
        <boxGeometry args={[7, 5, 0.05]} />
        <meshStandardMaterial color="#4a4d52" roughness={0.3} />
      </mesh>
      <CeilingLights rect={r} y={LOBBY.height} every={4} size={[2.4, 0.2]} />
      {/* Taman di balik kaca (dibuat detail setelah foto taman ada) */}
      <mesh rotation-x={-Math.PI / 2} position={[18, -0.01, 4]}>
        <planeGeometry args={[16, 30]} />
        <meshStandardMaterial color={C.green} />
      </mesh>
      {(
        [
          [13, -1],
          [15, 4],
          [13.5, 9],
          [17, 0],
          [17.5, 8],
        ] as const
      ).map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.12, 0.16, 2.4, 8]} />
            <meshStandardMaterial color="#6b4f35" />
          </mesh>
          <mesh position={[0, 3, 0]}>
            <sphereGeometry args={[1.3, 12, 10]} />
            <meshStandardMaterial color="#3f8f3a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LiftLobby({ shadows }: { shadows: boolean }) {
  const r = LIFT.rect;
  return (
    <group>
      <Room
        rect={r}
        height={LIFT.height}
        floor={C.marble}
        floorMap={{ kind: "marble", tile: 2, roughness: 0.2 }}
        wall={C.marble}
        open={["n", "s"]}
        shadows={shadows}
      />
      {/* Pintu lift baja di kedua sisi (foto 16) */}
      {LIFT.doorsZ.flatMap((z) =>
        [r.x0 + 0.09, r.x1 - 0.09].map((x) => (
          <group key={`${x}:${z}`} position={[x, 0, z]}>
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[0.04, 2.3, 1.3]} />
              <meshStandardMaterial color={C.steel} metalness={0.25} roughness={0.35} />
            </mesh>
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[0.05, 2.3, 0.02]} />
              <meshStandardMaterial color="#5f646a" />
            </mesh>
            {/* Lampu biru di atas pintu */}
            <mesh position={[0, 2.55, 0]}>
              <boxGeometry args={[0.05, 0.12, 0.6]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.5} />
            </mesh>
          </group>
        )),
      )}
      {/* Garis marmer gelap di dinding */}
      {[r.x0 + 0.08, r.x1 - 0.08].map((x) => (
        <mesh key={x} position={[x, 0.08, (r.z0 + r.z1) / 2]}>
          <boxGeometry args={[0.02, 0.16, r.z1 - r.z0]} />
          <meshStandardMaterial color={C.marbleDark} />
        </mesh>
      ))}
      {/* Layar info di ujung utara (foto 16) */}
      <mesh position={[0, 2.4, r.z0 + 0.05]}>
        <boxGeometry args={[2.2, 1.1, 0.06]} />
        <meshStandardMaterial color={C.screen} emissive={C.screen} emissiveIntensity={0.8} />
      </mesh>
      <CeilingLights rect={r} y={LIFT.height} every={2} size={[0.5, 0.5]} />
    </group>
  );
}

const POSTER_COLORS = [C.binusBlue, C.orange, "#0e7490", "#1e3a8a", C.yellow, "#be123c"];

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
          n: [
            [CLASSROOM.door.from, CLASSROOM.door.to],
            [LIBRARY.door.from, LIBRARY.door.to],
          ],
        }}
        shadows={shadows}
      />
      {/* Poster di dinding selatan (foto 20) */}
      {posters
        .filter((x) => Math.abs(x) > 2.6)
        .map((x, i) => (
          <mesh key={x} position={[x, 1.6, r.z1 - 0.09]} rotation-y={Math.PI}>
            <planeGeometry args={[1.2, 1.6]} />
            <meshStandardMaterial color={pick(POSTER_COLORS, i)} />
          </mesh>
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
        openings={{ s: [[CLASSROOM.door.from, CLASSROOM.door.to]] }}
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
          <mesh position={[t.x, 0.74, t.z]} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[2.4, 0.04, 1.2]} />
            <meshStandardMaterial color="#fafafa" />
          </mesh>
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
  return (
    <group>
      <Room
        rect={r}
        height={LIBRARY.height}
        floor="#d8d2c6"
        floorMap={{ kind: "carpet", tile: 2, roughness: 0.95 }}
        wall={C.wallGrey}
        openings={{ s: [[LIBRARY.door.from, LIBRARY.door.to]] }}
        glass={["n"]}
        shadows={shadows}
      />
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
      {/* Meja baca oranye panjang (foto 08) */}
      {LIBRARY.desks.map((d) => (
        <group key={d.x}>
          <mesh position={[d.x, 0.74, d.z]} castShadow={shadows}>
            <boxGeometry args={[d.w, 0.05, d.d]} />
            <meshStandardMaterial color={C.wood} />
          </mesh>
          <mesh position={[d.x, 0.37, d.z]}>
            <boxGeometry args={[d.w, 0.72, 0.08]} />
            <meshStandardMaterial color={C.orange} />
          </mesh>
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
    <group>
      {/* Tanah di luar gedung */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#9aa3ad" />
      </mesh>
      <Lobby shadows={shadows} />
      <LiftLobby shadows={shadows} />
      <PosterCorridor shadows={shadows} />
      <Classroom shadows={shadows} />
      <Library shadows={shadows} />
    </group>
  );
}
