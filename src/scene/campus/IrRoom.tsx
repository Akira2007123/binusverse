"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { CylinderGeometry, ExtrudeGeometry, Path, Shape } from "three";
import { type ChairSpec, TaskChairs } from "./furniture";
import { IR_ROOM, VLIGHT } from "./layout";
import {
  perforatedTexture,
  posterTexture,
  screenTexture,
  signTexture,
  surfaceMaps,
} from "./textures";
import { rng } from "./vines";

/**
 * Ruang International Relations: lab MUN (Model United Nations) di video ari
 * (2026-12-14) dan foto 09. Meja cincin abu gelap dengan panel besi hitam
 * berlubang, kursi kantor hitam di dalam dan luar cincin, papan nama negara dan
 * mikrofon, plafon drum hitam dua tingkat dengan downlight dan proyektor di
 * tengahnya, dinding abu-cokelat dengan panel lampu putih acak, balok putih,
 * layar proyeksi besar di utara, mimbar, bendera, dan tulisan
 * INTERNATIONAL RELATIONS di atas layar.
 * Tribun lurus di foto diganti meja delegasi berbentuk U dengan kursi di
 * belakang meja (permintaan ari), terbuka ke arah layar.
 */

const R = IR_ROOM.rect;
const H = IR_ROOM.height;
const G = IR_ROOM.ring;
const T = IR_ROOM.tiers;
const W = R.x1 - R.x0;
const D = R.z1 - R.z0;
const CX = (R.x0 + R.x1) / 2;
const CZ = (R.z0 + R.z1) / 2;
const WALL_T = 0.15;
const IN_W = R.x0 + WALL_T / 2; // muka dalam dinding barat
const IN_E = R.x1 - WALL_T / 2;
const IN_N = R.z0 + WALL_T / 2;
/** Lapisan dinding selatan di sisi ruangan (muka dinding koridor putih). */
const SOUTH_Z = R.z1 - 0.11;

/** Sudut (ruang bentuk) pada cincin: pi/2 = utara (-z). Dunia: x = cx + r cos a, z = cz - r sin a. */
const A0 = Math.PI / 2 + G.gap / 2;
const A1 = Math.PI / 2 - G.gap / 2 + Math.PI * 2;
const at = (r: number, a: number): [number, number] => [
  G.x + Math.cos(a) * r,
  G.z - Math.sin(a) * r,
];

/** Pita cincin (sektor) diekstrusi ke atas setinggi `h`. */
function ringBand(rIn: number, rOut: number, h: number) {
  const s = new Shape();
  s.absarc(0, 0, rOut, A0, A1, false);
  s.absarc(0, 0, rIn, A1, A0, true);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 64 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Cincin penuh (dengan lubang) diekstrusi setinggi `h`. */
function fullRing(rIn: number, rOut: number, h: number) {
  const s = new Shape();
  s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
  const hole = new Path();
  hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 64 });
  g.rotateX(-Math.PI / 2);
  return g;
}

const TABLE_TOP = ringBand(G.rIn, G.rOut, 0.045);
/** Satu ubin tekstur besi berlubang (8 x 8 lubang) dalam meter. */
const PERF_TILE = 0.48;
/**
 * Panel besi berlubang mengikuti busur cincin: silinder terbuka setinggi `h`
 * dari lantai panel, UV diulang per PERF_TILE. Sudut silinder = a + pi/2.
 */
function perfBand(r: number, h: number) {
  const g = new CylinderGeometry(r, r, h, 128, 1, true, A0 + Math.PI / 2, A1 - A0);
  const uv = g.getAttribute("uv");
  const len = r * (A1 - A0);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) * len) / PERF_TILE, (uv.getY(i) * h) / PERF_TILE);
  }
  g.translate(0, h / 2, 0);
  return g;
}
const PANEL_OUT = perfBand(G.rOut - 0.1, 0.62);
const PANEL_IN = perfBand(G.rIn + 0.1, 0.62);
const DRUM = fullRing(1.6, 3.3, 0.28);

/** Kursi jaring hitam: 16 di luar cincin menghadap ke dalam, 7 di dalam menghadap ke luar. */
const OUTER = 16;
const INNER = 7;
const seatAngles = (n: number) =>
  Array.from({ length: n }, (_, k) => A0 + 0.18 + ((A1 - A0 - 0.36) * k) / (n - 1));
const RING_CHAIRS: ChairSpec[] = [
  ...seatAngles(OUTER).map((a) => {
    const [x, z] = at(G.rOut + 0.4, a);
    return { x, z, rot: a + Math.PI / 2, color: "#25272b" };
  }),
  ...seatAngles(INNER).map((a) => {
    const [x, z] = at(G.rIn - 0.42, a);
    return { x, z, rot: a - Math.PI / 2, color: "#25272b" };
  }),
];

const COUNTRIES = [
  "INDONESIA",
  "JEPANG",
  "KOREA",
  "AUSTRALIA",
  "PRANCIS",
  "BRASIL",
  "KENYA",
  "JERMAN",
  "INDIA",
  "KANADA",
  "MEKSIKO",
  "MESIR",
  "SINGAPURA",
  "BELANDA",
  "ARGENTINA",
  "VIETNAM",
];

/** Titik merata di antara a dan b, berjarak sekitar `pitch`. */
const along = (a: number, b: number, pitch = 0.8) => {
  const n = Math.max(1, Math.floor((b - a) / pitch));
  return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
};

/**
 * Tribun kursi teater dua undakan berbentuk U (video lab MUN): undakan barat
 * dan timur menghadap cincin, undakan selatan menghadap layar dengan lorong
 * di tengah menuju pintu. Panggung: [x0, x1, z0, z1, tinggi].
 */
type Stage = [number, number, number, number, number];
const STAGES: Stage[] = [0, 1].flatMap((r) => {
  const h = T.rise * (r + 1);
  const a = T.inner + T.row * r;
  const b = r ? IN_E : T.inner + T.row;
  const z0 = T.front + T.row * r;
  const z1 = r ? SOUTH_Z : T.front + T.row;
  return [
    [-b, -a, T.end, T.front, h],
    [a, b, T.end, T.front, h],
    [IN_W, T.aisle.from, z0, z1, h],
    [T.aisle.to, IN_E, z0, z1, h],
  ] as Stage[];
});
/** Kursi teater: posisi, tinggi lantai undakan, arah hadap (rotasi y, +z lokal = depan). */
type Seat = { x: number; z: number; y: number; rot: number };
const SEATS: Seat[] = [0, 1].flatMap((r) => {
  const y = T.rise * (r + 1);
  const side = T.inner + T.row * (r + 0.55);
  const south = T.front + T.row * (r + 0.55);
  return [
    ...along(T.end, T.front, 0.6).map((z) => ({ x: -side, z, y, rot: Math.PI / 2 })),
    ...along(T.end, T.front, 0.6).map((z) => ({ x: side, z, y, rot: -Math.PI / 2 })),
    ...along(IN_W, T.aisle.from, 0.6).map((x) => ({ x, z: south, y, rot: Math.PI })),
    ...along(T.aisle.to, IN_E, 0.6).map((x) => ({ x, z: south, y, rot: Math.PI })),
  ];
});
/** Titik lokal kursi (ox ke kanan, oz ke depan) dalam koordinat dunia. */
const seatAt = (s: Seat, ox: number, oz: number): [number, number] => [
  s.x + ox * Math.cos(s.rot) + oz * Math.sin(s.rot),
  s.z - ox * Math.sin(s.rot) + oz * Math.cos(s.rot),
];

/** Downlight di plafon putih mengelilingi drum, di atas tribun. */
const OUTER_LIGHTS: [number, number][] = Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * Math.PI * 2 + 0.2;
  return at(4.1, a);
}).filter(([x, z]) => x > R.x0 + 0.5 && x < R.x1 - 0.5 && z > R.z0 + 0.6 && z < R.z1 - 0.6);

/**
 * Panel lampu putih bertumpuk acak di dinding (video lab MUN): [z, y, lebar,
 * tinggi]. Lima baris, kerapatan naik-turun sepanjang dinding sehingga panel
 * tampak bergerombol seperti di video.
 */
function panelCloud(
  seed: number,
  s0: number,
  s1: number,
  avoid?: [number, number],
): [number, number, number, number][] {
  const r = rng(seed);
  const out: [number, number, number, number][] = [];
  [1.95, 2.3, 2.65, 3.0, 3.35].forEach((y, row) => {
    let z = s0 + r() * 0.8;
    while (z < s1 - 0.45) {
      const w = 0.45 + r() * 0.95;
      const dens = 0.5 + 0.5 * Math.sin((z - s0) * 1.1 + seed + row * 0.7);
      const blocked = avoid && y < 2.75 && z < avoid[1] && z + w > avoid[0];
      if (r() < 0.3 + 0.6 * dens && z + w < s1 && !blocked) {
        out.push([z + w / 2, y + (r() - 0.5) * 0.08, w, 0.22 + r() * 0.06]);
      }
      z += w + 0.12 + r() * 0.5;
    }
  });
  return out;
}
const PANELS_EAST = panelCloud(31, R.z0 + 0.35, R.z1 - 0.35);
const PANELS_WEST = panelCloud(57, R.z0 + 0.35, R.z1 - 0.35);
/** Dinding selatan (sisi pintu), dihitung sepanjang x; pintu dilewati. */
const PANELS_SOUTH = panelCloud(83, R.x0 + 0.35, R.x1 - 0.35, [
  IR_ROOM.door.from - 0.3,
  IR_ROOM.door.to + 0.3,
]);

/** Warna dinding abu-cokelat lab MUN. */
const WALL_COLOR = "#a89e98";

/** Bendera berdiri di sisi dinding layar: side 1 = dinding barat, -1 = timur. */
const FLAG_W = 0.8;
const FLAGS: { side: 1 | -1; z: number; stripes: string[]; vertical?: boolean; disc?: string }[] = [
  { side: 1, z: IR_ROOM.flags.z[0], stripes: ["#d71920", "#ffffff"] },
  { side: 1, z: IR_ROOM.flags.z[1], stripes: ["#ffffff"], disc: "#bc002d" },
  { side: -1, z: IR_ROOM.flags.z[0], stripes: ["#0055a4", "#ffffff", "#ef4135"], vertical: true },
  { side: -1, z: IR_ROOM.flags.z[1], stripes: ["#000000", "#dd0000", "#ffce00"] },
];

function Flag({ side, z, stripes, vertical, disc }: (typeof FLAGS)[number]) {
  const fw = FLAG_W;
  const fh = 0.54;
  const n = stripes.length;
  return (
    <group position={[side * (R.x0 + IR_ROOM.flags.inset), 0, z]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
        <meshStandardMaterial color="#b9bdc3" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 2.4, 8]} />
        <meshStandardMaterial color="#c9a227" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.43, 0]}>
        <sphereGeometry args={[0.035, 12, 8]} />
        <meshStandardMaterial color="#c9a227" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Kain bendera menghadap ke tengah ruang, berkibar ke arah utara */}
      <group
        position={[side * 0.01, 2.3 - fh / 2, -(fw / 2 + 0.02)]}
        rotation-y={(side * Math.PI) / 2}
      >
        {stripes.map((c, i) => (
          <mesh
            key={i}
            position={
              vertical
                ? [side * (-fw / 2 + (fw / n) * (i + 0.5)), 0, 0]
                : [0, fh / 2 - (fh / n) * (i + 0.5), 0]
            }
          >
            <planeGeometry args={vertical ? [fw / n, fh] : [fw, fh / n]} />
            <meshStandardMaterial color={c} roughness={0.8} side={2} />
          </mesh>
        ))}
        {disc && (
          <mesh position={[0, 0, 0.006]}>
            <circleGeometry args={[0.16, 32]} />
            <meshStandardMaterial color={disc} roughness={0.8} side={2} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/** Undakan tribun berkarpet dengan lis terang di tepi depan. */
function Stages() {
  return (
    <>
      {STAGES.map(([x0, x1, z0, z1, h]) => (
        <StageBox key={`${x0}:${z0}:${h}`} x0={x0} x1={x1} z0={z0} z1={z1} h={h} />
      ))}
    </>
  );
}

function StageBox({
  x0,
  x1,
  z0,
  z1,
  h,
}: {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
}) {
  const maps = useMemo(() => surfaceMaps("carpet", x1 - x0, z1 - z0, 2), [x0, x1, z0, z1]);
  // Tepi depan: sisi barat/timur menghadap pusat ruang, sisi selatan menghadap utara.
  const southSide = z0 >= T.front - 0.01 && (x1 <= T.aisle.from + 0.01 || x0 >= T.aisle.to - 0.01);
  const ns: [number, number, number, number] = southSide
    ? [(x0 + x1) / 2, z0 + 0.025, x1 - x0, 0.05]
    : x1 <= 0
      ? [x1 - 0.025, (z0 + z1) / 2, 0.05, z1 - z0]
      : [x0 + 0.025, (z0 + z1) / 2, 0.05, z1 - z0];
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, h / 2, (z0 + z1) / 2]}>
        <boxGeometry args={[x1 - x0, h, z1 - z0]} />
        <meshStandardMaterial {...maps} color="#9b948d" roughness={0.95} />
      </mesh>
      <mesh position={[ns[0], h + 0.006, ns[1]]}>
        <boxGeometry args={[ns[2], 0.012, ns[3]]} />
        <meshStandardMaterial color="#c9c3bc" roughness={0.6} userData={VLIGHT} />
      </mesh>
    </group>
  );
}

/** Kursi teater hitam berlengan kayu (video lab MUN), semua sebagai instance. */
function TheatreSeats() {
  const part = (s: Seat, ox: number, oy: number, oz: number): [number, number, number] => {
    const [x, z] = seatAt(s, ox, oz);
    return [x, s.y + oy, z];
  };
  const fabric = { color: "#1d1e22", roughness: 0.9 } as const;
  return (
    <>
      <Instances limit={SEATS.length}>
        <boxGeometry args={[0.5, 0.11, 0.46]} />
        <meshStandardMaterial {...fabric} />
        {SEATS.map((s, i) => (
          <Instance key={i} position={part(s, 0, 0.44, 0.03)} rotation-y={s.rot} />
        ))}
      </Instances>
      <Instances limit={SEATS.length}>
        <boxGeometry args={[0.5, 0.64, 0.11]} />
        <meshStandardMaterial {...fabric} />
        {SEATS.map((s, i) => (
          <Instance key={i} position={part(s, 0, 0.8, -0.22)} rotation-y={s.rot} />
        ))}
      </Instances>
      {/* Sandaran samping gelap di antara kursi, bertutup kayu */}
      <Instances limit={SEATS.length * 2}>
        <boxGeometry args={[0.05, 0.62, 0.56]} />
        <meshStandardMaterial color="#2a2c30" roughness={0.6} />
        {SEATS.flatMap((s, i) =>
          [-0.29, 0.29].map((ox) => (
            <Instance key={`${i}:${ox}`} position={part(s, ox, 0.31, -0.02)} rotation-y={s.rot} />
          )),
        )}
      </Instances>
      <Instances limit={SEATS.length * 2}>
        <boxGeometry args={[0.07, 0.04, 0.5]} />
        <meshStandardMaterial color="#8a5a36" roughness={0.45} />
        {SEATS.flatMap((s, i) =>
          [-0.29, 0.29].map((ox) => (
            <Instance key={`${i}:${ox}`} position={part(s, ox, 0.64, 0.0)} rotation-y={s.rot} />
          )),
        )}
      </Instances>
    </>
  );
}

/** Papan nama negara berbentuk tenda; tulisan menghadap +z lokal. */
function Placard({ x, z, rot, name }: { x: number; z: number; rot: number; name: string }) {
  return (
    <group position={[x, 0.765, z]} rotation-y={rot}>
      <mesh position={[0, 0.05, 0]} rotation-x={-0.35}>
        <boxGeometry args={[0.32, 0.1, 0.004]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.05, 0.018]} rotation-x={-0.35}>
        <planeGeometry args={[0.3, 0.0375]} />
        <meshStandardMaterial map={signTexture(name, "#1f2d4d", "#f7f7f5")} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.05, -0.03]} rotation-x={0.35}>
        <boxGeometry args={[0.32, 0.1, 0.004]} />
        <meshStandardMaterial color="#f7f7f5" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Mikrofon leher angsa; lengan condong ke +z lokal (ke arah delegasi). */
function Mic({ x, z, rot }: { x: number; z: number; rot: number }) {
  return (
    <group position={[x, 0.765, z]} rotation-y={rot}>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.09, 0.024, 0.12]} />
        <meshStandardMaterial color="#1f2124" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, 0.06]} rotation-x={0.55}>
        <cylinderGeometry args={[0.005, 0.005, 0.32, 6]} />
        <meshStandardMaterial color="#2a2c30" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, 0.14]}>
        <sphereGeometry args={[0.012, 8, 6]} />
        <meshStandardMaterial color="#d62f2f" emissive="#ff3b30" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

export function IrRoom() {
  const maps = useMemo(
    () => ({
      floor: surfaceMaps("carpet", W, D, 2),
      wallW: surfaceMaps("plaster", D, H, 2.4),
      wallN: surfaceMaps("plaster", W, H, 2.4),
      table: surfaceMaps("wood", G.rOut * 2, G.rOut * 2, 1.2),
    }),
    [],
  );
  const tex = useMemo(
    () => ({
      title1: signTexture("INTERNATIONAL", "#1f2d4d"),
      title2: signTexture("RELATIONS", "#e08a1e"),
      projected: screenTexture("Sidang Simulasi Diplomasi", "#ffffff", "#0b4f9c"),
      tv: screenTexture("Model United Nations", "#ffffff", "#1565c0"),
      podium: signTexture("BINUS UNIVERSITY", "#ffffff", "#3d2f26"),
      plate1: signTexture("R. 0510", "#ffffff", "#0b4f9c"),
      plate2: signTexture("Intl Relations", "#cfe0f5", "#0b4f9c"),
      agenda: posterTexture("Agenda Sidang", "#1f2d4d", "#ffffff"),
    }),
    [],
  );
  const perf = useMemo(() => perforatedTexture(), []);
  const placards = seatAngles(OUTER);
  const drumLights = Array.from({ length: 14 }, (_, k) => (k / 14) * Math.PI * 2);
  const doorMid = (IR_ROOM.door.from + IR_ROOM.door.to) / 2;
  return (
    <group>
      {/* Lantai karpet abu gelap */}
      <mesh rotation-x={-Math.PI / 2} position={[CX, 0, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial {...maps.floor} color="#ece9e4" roughness={0.95} />
      </mesh>
      {/* Plafon */}
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#e6e4df" roughness={0.9} />
      </mesh>
      {/* Dinding barat, timur, utara; dinding selatan = dinding koridor + penutup atas */}
      <mesh position={[R.x0, H / 2, CZ]}>
        <boxGeometry args={[WALL_T, H, D]} />
        <meshStandardMaterial {...maps.wallW} color={WALL_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[R.x1, H / 2, CZ]}>
        <boxGeometry args={[WALL_T, H, D]} />
        <meshStandardMaterial {...maps.wallW} color={WALL_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[CX, H / 2, R.z0]}>
        <boxGeometry args={[W + WALL_T, H, WALL_T]} />
        <meshStandardMaterial {...maps.wallN} color={WALL_COLOR} roughness={0.85} />
      </mesh>
      <mesh position={[CX, (3.2 + H) / 2, R.z1]}>
        <boxGeometry args={[W, H - 3.2, WALL_T]} />
        {/* Warna lama: kotak ini masuk zona bake koridor; sisi ruang ditutup lapisan */}
        <meshStandardMaterial {...maps.wallN} color="#dcd9d3" roughness={0.85} />
      </mesh>

      {/* Tulisan INTERNATIONAL RELATIONS di atas layar proyeksi */}
      <group position={[G.x, 0, IN_N + 0.012]}>
        <mesh position={[0, 3.72, 0]}>
          <planeGeometry args={[3.2, 0.4]} />
          <meshStandardMaterial map={tex.title1} transparent roughness={0.4} />
        </mesh>
        <mesh position={[0, 3.34, 0]}>
          <planeGeometry args={[3.2, 0.4]} />
          <meshStandardMaterial map={tex.title2} transparent roughness={0.4} />
        </mesh>
      </group>
      {FLAGS.map((f) => (
        <Flag key={`${f.side}:${f.z}`} {...f} />
      ))}

      {/* Dinding layar utara (video): layar proyeksi besar bergulung, papan tulis kiri, TV kanan */}
      <group position={[G.x, 0, IN_N]}>
        <mesh position={[0, 2.93, 0.09]}>
          <boxGeometry args={[3.5, 0.14, 0.16]} />
          <meshStandardMaterial color="#e9eaec" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.95, 0.05]}>
          <planeGeometry args={[3.2, 1.8]} />
          <meshStandardMaterial
            map={tex.projected}
            emissiveMap={tex.projected}
            color="#222222"
            emissive="#ffffff"
            emissiveIntensity={0.65}
          />
        </mesh>
        <mesh position={[0, 1.02, 0.05]}>
          <boxGeometry args={[3.24, 0.03, 0.03]} />
          <meshStandardMaterial color="#1b1c1f" roughness={0.5} />
        </mesh>
        <group position={[-2.85, 1.55, 0.03]}>
          <mesh>
            <boxGeometry args={[1.3, 1.0, 0.03]} />
            <meshStandardMaterial color="#c9cdd2" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[1.22, 0.92]} />
            <meshStandardMaterial color="#fafafa" roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.52, 0.05]}>
            <boxGeometry args={[1.0, 0.03, 0.08]} />
            <meshStandardMaterial color="#c9cdd2" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
        <group position={[2.85, 1.75, 0.04]}>
          <mesh>
            <boxGeometry args={[1.25, 0.74, 0.05]} />
            <meshStandardMaterial color="#1b1c1f" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[1.17, 0.66]} />
            <meshStandardMaterial
              map={tex.tv}
              emissiveMap={tex.tv}
              color="#222222"
              emissive="#ffffff"
              emissiveIntensity={0.85}
            />
          </mesh>
        </group>
      </group>
      {/* Proyektor gantung */}
      <group position={[G.x, H - 0.26, G.z]}>
        <mesh position={[0, -0.3, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.6, 8]} />
          <meshStandardMaterial color="#d9dbde" />
        </mesh>
        <mesh position={[0, -0.66, 0]}>
          <boxGeometry args={[0.42, 0.14, 0.34]} />
          <meshStandardMaterial color="#eceef0" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.66, -0.175]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
          <meshStandardMaterial color="#202226" roughness={0.1} />
        </mesh>
      </group>

      {/* Mimbar kayu */}
      <group position={[IR_ROOM.lectern.x, 0, IR_ROOM.lectern.z]} rotation-y={0.5}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.62, 1.1, 0.5]} />
          <meshStandardMaterial color="#6f4a2c" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.14, 0.03]} rotation-x={0.25}>
          <boxGeometry args={[0.66, 0.04, 0.5]} />
          <meshStandardMaterial color="#3d2f26" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.8, 0.252]}>
          <planeGeometry args={[0.5, 0.0625]} />
          <meshStandardMaterial map={tex.podium} roughness={0.5} />
        </mesh>
        <mesh position={[0.18, 1.3, -0.12]} rotation-x={0.5}>
          <cylinderGeometry args={[0.006, 0.006, 0.32, 6]} />
          <meshStandardMaterial color="#1f2124" />
        </mesh>
      </group>

      {/* Meja cincin: daun kayu gelap, panel logam di tepi luar dan dalam */}
      <mesh geometry={TABLE_TOP} position={[G.x, 0.72, G.z]}>
        <meshStandardMaterial {...maps.table} color="#5d5955" roughness={0.35} />
      </mesh>
      {[PANEL_OUT, PANEL_IN].map((g, i) => (
        <mesh key={i} geometry={g} position={[G.x, 0.08, G.z]}>
          <meshStandardMaterial
            map={perf}
            metalness={0.4}
            roughness={0.5}
            side={2}
            userData={VLIGHT}
          />
        </mesh>
      ))}
      {/* Tripod kamera di tengah cincin untuk merekam sidang (video) */}
      <group position={[G.x + 0.2, 0, G.z + 0.15]}>
        {[0, 2.1, 4.2].map((a) => (
          <mesh
            key={a}
            position={[Math.cos(a) * 0.17, 0.62, Math.sin(a) * 0.17]}
            rotation={[Math.sin(a) * 0.27, 0, -Math.cos(a) * 0.27]}
          >
            <cylinderGeometry args={[0.012, 0.012, 1.28, 6]} />
            <meshStandardMaterial color="#1f2124" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 1.33, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.12, 10]} />
          <meshStandardMaterial color="#1f2124" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[0.14, 0.1, 0.2]} />
          <meshStandardMaterial color="#141518" roughness={0.4} />
        </mesh>
      </group>
      <TaskChairs items={RING_CHAIRS} />
      {/* Papan nama negara dan mikrofon leher angsa di tiap kursi luar */}
      {placards.map((a, i) => {
        const [x, z] = at(G.rOut - 0.22, a);
        const [mx, mz] = at(G.rOut - 0.3, a + 0.12);
        return (
          <group key={i}>
            <Placard x={x} z={z} rot={a + Math.PI / 2} name={COUNTRIES[i % COUNTRIES.length]!} />
            <Mic x={mx} z={mz} rot={a + Math.PI / 2} />
          </group>
        );
      })}

      {/* Tribun kursi teater dua undakan berbentuk U (video lab MUN) */}
      <Stages />
      <TheatreSeats />
      {/* Lembar agenda di meja dalam */}
      {[0.9, 2.6, 4.2].map((a) => {
        const [x, z] = at(G.rIn + 0.25, a + Math.PI / 2);
        return (
          <mesh key={a} position={[x, 0.768, z]} rotation-x={-Math.PI / 2} rotation-z={a}>
            <planeGeometry args={[0.21, 0.28]} />
            <meshStandardMaterial map={tex.agenda} roughness={0.8} />
          </mesh>
        );
      })}

      {/* Plafon drum hitam dengan downlight (foto 09) */}
      <mesh geometry={DRUM} position={[G.x, H - 0.75, G.z]}>
        <meshStandardMaterial color="#1c1d20" roughness={0.6} />
      </mesh>
      <mesh position={[G.x, H - 0.2, G.z]}>
        <cylinderGeometry args={[1.2, 1.2, 0.12, 48]} />
        <meshStandardMaterial color="#1c1d20" roughness={0.6} />
      </mesh>
      {[0.01, 0.6].map((dr, i) => (
        <mesh key={i} position={[G.x, H - 0.75 - 0.004, G.z]} rotation-x={Math.PI / 2}>
          <ringGeometry args={[i ? 3.26 : 1.6, i ? 3.3 : 1.64 + dr, 64]} />
          <meshStandardMaterial color="#d9dbde" roughness={0.5} side={2} />
        </mesh>
      ))}
      <Instances limit={drumLights.length + 5}>
        <cylinderGeometry args={[0.075, 0.075, 0.025, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8ee"
          emissiveIntensity={22}
          toneMapped={false}
        />
        {drumLights.map((a) => {
          const [x, z] = at(2.45, a);
          return <Instance key={a} position={[x, H - 0.75 - 0.012, z]} />;
        })}
        {[0, 1, 2, 3, 4].map((k) => {
          const [x, z] = k ? at(0.75, (k / 4) * Math.PI * 2 + 0.4) : [G.x, G.z];
          return <Instance key={`c${k}`} position={[x, H - 0.26 - 0.012, z]} />;
        })}
      </Instances>
      {/* Downlight di depan dinding layar, di pintu masuk, dan di atas meja U */}
      <Instances limit={4 + OUTER_LIGHTS.length}>
        <cylinderGeometry args={[0.08, 0.08, 0.025, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8ee"
          emissiveIntensity={20}
          toneMapped={false}
        />
        {[G.x - 2.5, G.x, G.x + 2.5].map((x) => (
          <Instance key={x} position={[x, H - 0.012, R.z0 + 0.9]} />
        ))}
        <Instance position={[doorMid, H - 0.012, R.z1 - 0.9]} />
        {OUTER_LIGHTS.map(([x, z]) => (
          <Instance key={`o${x}:${z}`} position={[x, H - 0.012, z]} />
        ))}
      </Instances>
      {/* Kisi AC persegi */}
      {[
        [R.x1 - 0.9, R.z0 + 0.9],
        [R.x0 + 0.9, R.z1 - 0.9],
        [R.x1 - 0.9, R.z1 - 0.9],
      ].map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x!, H, z!]}>
          <mesh position={[0, -0.006, 0]}>
            <boxGeometry args={[0.6, 0.012, 0.6]} />
            <meshStandardMaterial color="#d9dbde" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.015, 0]}>
            <boxGeometry args={[0.46, 0.006, 0.46]} />
            <meshStandardMaterial color="#5d636b" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Panel lampu putih bergerombol di dinding timur dan barat (video) */}
      <Instances limit={PANELS_EAST.length + PANELS_WEST.length + PANELS_SOUTH.length}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff6e6"
          emissiveIntensity={1.3}
          toneMapped={false}
        />
        {PANELS_EAST.map(([z, y, w, h]) => (
          <Instance
            key={`e${z}:${y}`}
            position={[IN_E - 0.012, y, z]}
            rotation-y={-Math.PI / 2}
            scale={[w, h, 1]}
          />
        ))}
        {PANELS_SOUTH.map(([x, y, w, h]) => (
          <Instance
            key={`s${x}:${y}`}
            position={[x, y, SOUTH_Z - 0.005]}
            rotation-y={Math.PI}
            scale={[w, h, 1]}
          />
        ))}
        {PANELS_WEST.map(([z, y, w, h]) => (
          <Instance
            key={`w${z}:${y}`}
            position={[IN_W + 0.012, y, z]}
            rotation-y={Math.PI / 2}
            scale={[w, h, 1]}
          />
        ))}
      </Instances>
      {/* Dinding selatan abu-cokelat di sisi ruangan, kecuali bukaan pintu */}
      {[
        [R.x0 + WALL_T / 2, IR_ROOM.door.from - 0.08, 0, H - 0.01],
        [IR_ROOM.door.to + 0.08, R.x1 - WALL_T / 2, 0, H - 0.01],
        [IR_ROOM.door.from - 0.08, IR_ROOM.door.to + 0.08, 2.6, H - 0.01],
      ].map(([x0, x1, y0, y1]) => (
        <mesh
          key={`${x0}:${y0}`}
          position={[(x0! + x1!) / 2, (y0! + y1!) / 2, SOUTH_Z]}
          rotation-y={Math.PI}
        >
          <planeGeometry args={[x1! - x0!, y1! - y0!]} />
          <meshStandardMaterial {...maps.wallN} color={WALL_COLOR} roughness={0.85} />
        </mesh>
      ))}
      {/* Balok putih melintang di plafon sisi pintu (video) */}
      <mesh position={[CX, H - 0.19, R.z1 - 1.55]}>
        <boxGeometry args={[W - WALL_T, 0.38, 0.4]} />
        <meshStandardMaterial color="#eeeeec" roughness={0.8} userData={VLIGHT} />
      </mesh>

      {/* Pintu ganda kayu ke koridor: kusen gelap, daun terbuka ke dalam */}
      {[IR_ROOM.door.from - 0.04, IR_ROOM.door.to + 0.04].map((x) => (
        <mesh key={x} position={[x, 1.27, R.z1]}>
          <boxGeometry args={[0.08, 2.54, 0.26]} />
          <meshStandardMaterial color="#2a2d31" roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[doorMid, 2.55, R.z1]}>
        <boxGeometry args={[IR_ROOM.door.to - IR_ROOM.door.from + 0.16, 0.1, 0.26]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.4} />
      </mesh>
      {[IR_ROOM.door.from + 0.07, IR_ROOM.door.to - 0.07].map((x) => (
        <group key={`leaf${x}`} position={[x, 0, R.z1 - 0.6]}>
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[0.045, 2.4, 0.95]} />
            <meshStandardMaterial color="#6f4a2c" roughness={0.5} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.05, 1.05, -0.38]}>
              <boxGeometry args={[0.02, 0.025, 0.14]} />
              <meshStandardMaterial color="#c9cdd2" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Papan nama ruang di sisi koridor */}
      <group position={[IR_ROOM.door.to + 0.5, 1.6, R.z1 + WALL_T / 2 + 0.012]}>
        <mesh>
          <boxGeometry args={[0.46, 0.17, 0.02]} />
          <meshStandardMaterial color="#0b4f9c" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.035, 0.011]}>
          <planeGeometry args={[0.42, 0.0525]} />
          <meshStandardMaterial map={tex.plate1} />
        </mesh>
        <mesh position={[0, -0.035, 0.011]}>
          <planeGeometry args={[0.42, 0.0525]} />
          <meshStandardMaterial map={tex.plate2} />
        </mesh>
      </group>
    </group>
  );
}
