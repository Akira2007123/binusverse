"use client";

import { Instance, Instances, RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import { Euler, ExtrudeGeometry, Path, Shape } from "three";
import { type ChairSpec, TaskChairs } from "./furniture";
import { IR_ROOM, VLIGHT } from "./layout";
import { posterTexture, screenTexture, signTexture, surfaceMaps } from "./textures";

/**
 * Ruang International Relations dari foto 09: meja cincin kayu gelap berpanel
 * logam, kursi jaring hitam di dalam dan luar cincin, papan nama negara dan
 * mikrofon, plafon drum hitam dengan downlight, tribun tiga undakan berkursi
 * teater di depan dinding oranye berpanel lampu, dinding layar di utara,
 * mimbar, bendera, dan tulisan INTERNATIONAL RELATIONS.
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
const PANEL_OUT = ringBand(G.rOut - 0.11, G.rOut - 0.09, 0.62);
const PANEL_IN = ringBand(G.rIn + 0.09, G.rIn + 0.11, 0.62);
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

/** Kursi teater di tribun (menghadap barat). */
const TIER_SEATS = (() => {
  const out: { x: number; y: number; z: number }[] = [];
  const n = Math.floor((T.z1 - T.z0) / 0.68) + 1;
  for (let k = 0; k < T.rows; k++)
    for (let i = 0; i < n; i++)
      out.push({ x: T.x0 + k * T.step + 0.55, y: k * T.rise, z: T.z0 + i * 0.68 + 0.1 });
  return out;
})();
const TIER_ARMS = (() => {
  const out: { x: number; y: number; z: number }[] = [];
  const n = Math.floor((T.z1 - T.z0) / 0.68) + 1;
  for (let k = 0; k < T.rows; k++)
    for (let i = 0; i <= n; i++)
      out.push({ x: T.x0 + k * T.step + 0.55, y: k * T.rise, z: T.z0 + i * 0.68 + 0.1 - 0.34 });
  return out;
})();

/** Panel lampu putih di dinding oranye (foto 09): [z, y, lebar, tinggi]. */
/** Downlight di plafon putih mengelilingi drum (foto 09), hanya yang di dalam ruang dan di depan tribun. */
const OUTER_LIGHTS: [number, number][] = Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * Math.PI * 2 + 0.2;
  return at(4.1, a);
}).filter(([x, z]) => x > R.x0 + 0.5 && x < T.x0 - 0.2 && z > R.z0 + 0.6 && z < R.z1 - 0.6);

const LIGHT_PANELS: [number, number, number, number][] = [
  [-28.9, 3.0, 1.3, 0.3],
  [-28.5, 2.5, 1.1, 0.36],
  [-26.3, 2.8, 1.5, 0.34],
  [-25.6, 2.25, 0.9, 0.26],
  [-23.6, 2.6, 1.6, 0.28],
  [-22.4, 2.05, 1.3, 0.3],
  [-21.0, 2.85, 0.9, 0.24],
];

/** Bendera berdiri: warna garis (atas ke bawah, atau kiri ke kanan bila `vertical`). */
const FLAGS: { z: number; stripes: string[]; vertical?: boolean; disc?: string }[] = [
  { z: -28.3, stripes: ["#d71920", "#ffffff"] },
  { z: -27.3, stripes: ["#ffffff"], disc: "#bc002d" },
  { z: -26.3, stripes: ["#0055a4", "#ffffff", "#ef4135"], vertical: true },
  { z: -25.3, stripes: ["#000000", "#dd0000", "#ffce00"] },
];

function Flag({ z, stripes, vertical, disc }: (typeof FLAGS)[number]) {
  const fw = 0.9;
  const fh = 0.6;
  const n = stripes.length;
  return (
    <group position={[IN_W + 0.45, 0, z]}>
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
      {/* Kain bendera menghadap timur (ke ruangan) */}
      <group position={[0.01, 2.3 - fh / 2, fw / 2 + 0.02]} rotation-y={Math.PI / 2}>
        {stripes.map((c, i) => (
          <mesh
            key={i}
            position={
              vertical
                ? [-fw / 2 + (fw / n) * (i + 0.5), 0, 0]
                : [0, fh / 2 - (fh / n) * (i + 0.5), 0]
            }
          >
            <planeGeometry args={vertical ? [fw / n, fh] : [fw, fh / n]} />
            <meshStandardMaterial color={c} roughness={0.8} side={2} />
          </mesh>
        ))}
        {disc && (
          <mesh position={[0, 0, 0.006]}>
            <circleGeometry args={[0.18, 32]} />
            <meshStandardMaterial color={disc} roughness={0.8} side={2} />
          </mesh>
        )}
      </group>
    </group>
  );
}

export function IrRoom() {
  const maps = useMemo(
    () => ({
      floor: surfaceMaps("carpet", W, D, 2),
      tier: surfaceMaps("carpet", T.step * 2, T.z1 - T.z0, 2),
      wallW: surfaceMaps("plaster", D, H, 2.4),
      wallN: surfaceMaps("plaster", W, H, 2.4),
      woodN: surfaceMaps("wood", 8.8, 2.9, 1.2),
      woodW: surfaceMaps("wood", D, 1.1, 1.2),
      table: surfaceMaps("wood", G.rOut * 2, G.rOut * 2, 1.2),
    }),
    [],
  );
  const tex = useMemo(
    () => ({
      title1: signTexture("INTERNATIONAL", "#1f2d4d"),
      title2: signTexture("RELATIONS", "#e08a1e"),
      sub: signTexture("Simulasi Diplomasi", "#4b5563"),
      projected: screenTexture("Sidang Simulasi Diplomasi", "#ffffff", "#0b4f9c"),
      podium: signTexture("BINUS UNIVERSITY", "#ffffff", "#3d2f26"),
      plate1: signTexture("R. 0510", "#ffffff", "#0b4f9c"),
      plate2: signTexture("Intl Relations", "#cfe0f5", "#0b4f9c"),
      agenda: posterTexture("Agenda Sidang", "#1f2d4d", "#ffffff"),
    }),
    [],
  );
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
        <meshStandardMaterial {...maps.wallW} color="#dcd9d3" roughness={0.85} />
      </mesh>
      <mesh position={[R.x1, H / 2, CZ]}>
        <boxGeometry args={[WALL_T, H, D]} />
        <meshStandardMaterial {...maps.wallW} color="#dcd9d3" roughness={0.85} />
      </mesh>
      <mesh position={[CX, H / 2, R.z0]}>
        <boxGeometry args={[W + WALL_T, H, WALL_T]} />
        <meshStandardMaterial {...maps.wallN} color="#dcd9d3" roughness={0.85} />
      </mesh>
      <mesh position={[CX, (3.2 + H) / 2, R.z1]}>
        <boxGeometry args={[W, H - 3.2, WALL_T]} />
        <meshStandardMaterial {...maps.wallN} color="#dcd9d3" roughness={0.85} />
      </mesh>

      {/* Lambri kayu gelap di dinding barat */}
      <mesh position={[IN_W + 0.012, 0.55, CZ]}>
        <boxGeometry args={[0.024, 1.1, D - WALL_T]} />
        <meshStandardMaterial {...maps.woodW} color="#6b4f3a" roughness={0.55} />
      </mesh>
      {/* Tulisan INTERNATIONAL RELATIONS di dinding barat */}
      <group position={[IN_W + 0.012, 0, -25.4]} rotation-y={Math.PI / 2}>
        <mesh position={[0, 3.55, 0]}>
          <planeGeometry args={[3.4, 0.425]} />
          <meshStandardMaterial map={tex.title1} transparent roughness={0.4} />
        </mesh>
        <mesh position={[0, 3.15, 0]}>
          <planeGeometry args={[3.4, 0.425]} />
          <meshStandardMaterial map={tex.title2} transparent roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <planeGeometry args={[2.0, 0.25]} />
          <meshStandardMaterial map={tex.sub} transparent roughness={0.4} />
        </mesh>
      </group>
      {FLAGS.map((f) => (
        <Flag key={f.z} {...f} />
      ))}

      {/* Dinding layar utara: panel kayu, dua layar proyeksi, papan tulis */}
      <mesh position={[G.x + 0.3, 1.75, IN_N + 0.015]}>
        <boxGeometry args={[8.8, 2.9, 0.03]} />
        <meshStandardMaterial {...maps.woodN} color="#5e4838" roughness={0.5} />
      </mesh>
      {[G.x - 2.5, G.x + 2.5].map((x, i) => (
        <group key={x} position={[x, 1.85, IN_N + 0.045]}>
          <mesh>
            <boxGeometry args={[2.1, 1.35, 0.03]} />
            <meshStandardMaterial color="#1b1c1f" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[2.0, 1.25]} />
            {i === 1 ? (
              <meshStandardMaterial
                map={tex.projected}
                emissiveMap={tex.projected}
                color="#222222"
                emissive="#ffffff"
                emissiveIntensity={0.65}
              />
            ) : (
              <meshStandardMaterial color="#f2f3f4" roughness={0.6} />
            )}
          </mesh>
        </group>
      ))}
      <group position={[G.x, 1.6, IN_N + 0.045]}>
        <mesh>
          <boxGeometry args={[1.9, 1.15, 0.03]} />
          <meshStandardMaterial color="#c9cdd2" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.016]}>
          <planeGeometry args={[1.82, 1.07]} />
          <meshStandardMaterial color="#fafafa" roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.6, 0.05]}>
          <boxGeometry args={[1.5, 0.03, 0.08]} />
          <meshStandardMaterial color="#c9cdd2" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
      {/* Proyektor gantung */}
      <group position={[G.x + 0.6, H, R.z0 + 1.6]}>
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
        <meshStandardMaterial {...maps.table} color="#a8a098" roughness={0.45} />
      </mesh>
      <mesh geometry={PANEL_OUT} position={[G.x, 0.08, G.z]}>
        <meshStandardMaterial color="#2f3237" metalness={0.5} roughness={0.45} userData={VLIGHT} />
      </mesh>
      <mesh geometry={PANEL_IN} position={[G.x, 0.08, G.z]}>
        <meshStandardMaterial color="#2f3237" metalness={0.5} roughness={0.45} userData={VLIGHT} />
      </mesh>
      <TaskChairs items={RING_CHAIRS} />
      {/* Papan nama negara dan mikrofon leher angsa di tiap kursi luar */}
      {placards.map((a, i) => {
        const [x, z] = at(G.rOut - 0.22, a);
        const [mx, mz] = at(G.rOut - 0.3, a + 0.12);
        return (
          <group key={i}>
            <group position={[x, 0.765, z]} rotation-y={a + Math.PI / 2}>
              <mesh position={[0, 0.05, 0]} rotation-x={-0.35}>
                <boxGeometry args={[0.32, 0.1, 0.004]} />
                <meshStandardMaterial color="#f7f7f5" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.05, 0.018]} rotation-x={-0.35}>
                <planeGeometry args={[0.3, 0.0375]} />
                <meshStandardMaterial
                  map={signTexture(COUNTRIES[i % COUNTRIES.length]!, "#1f2d4d", "#f7f7f5")}
                  roughness={0.6}
                />
              </mesh>
              <mesh position={[0, 0.05, -0.03]} rotation-x={0.35}>
                <boxGeometry args={[0.32, 0.1, 0.004]} />
                <meshStandardMaterial color="#f7f7f5" roughness={0.6} />
              </mesh>
            </group>
            <group position={[mx, 0.765, mz]} rotation-y={a + Math.PI / 2}>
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
          </group>
        );
      })}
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
      <Instances limit={drumLights.length + 5 + 6}>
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
        {[-28.4, -25.1, -21.8].flatMap((z) =>
          [T.x0 + 0.6, T.x0 + 2.4].map((x) => (
            <Instance key={`t${x}:${z}`} position={[x, H - 0.012, z]} />
          )),
        )}
      </Instances>
      {/* Downlight di depan dinding layar dan di area pintu masuk */}
      <Instances limit={8 + OUTER_LIGHTS.length}>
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
        {[R.x0 + 1.2, G.x, R.x0 + 7.2].flatMap((x) =>
          [-20.3].map((z) => <Instance key={`s${x}`} position={[x, H - 0.012, z]} />),
        )}
        {[R.x0 + 0.9, R.x0 + 0.9].map((x, i) => (
          <Instance key={`w${i}`} position={[x, H - 0.012, i ? -22.6 : -27.8]} />
        ))}
        {OUTER_LIGHTS.map(([x, z]) => (
          <Instance key={`o${x}:${z}`} position={[x, H - 0.012, z]} />
        ))}
      </Instances>
      {/* Kisi AC persegi */}
      {[
        [T.x0 + 1.5, -27],
        [T.x0 + 1.5, -23.4],
        [R.x0 + 1, -20.4],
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

      {/* Dinding oranye di belakang tribun dengan panel lampu putih */}
      <mesh position={[IN_E - 0.012, H / 2, CZ]}>
        <boxGeometry args={[0.024, H, D - WALL_T]} />
        <meshStandardMaterial color="#e8731a" roughness={0.6} />
      </mesh>
      {[-27.6, -24.8, -22].map((z) => (
        <mesh key={z} position={[IN_E - 0.03, H / 2, z]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[0.012, H]} />
          <meshStandardMaterial color="#9a9ea4" roughness={0.5} />
        </mesh>
      ))}
      {LIGHT_PANELS.map(([z, y, w, h]) => (
        <mesh key={`${z}:${y}`} position={[IN_E - 0.032, y, z]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#fff6e6"
            emissiveIntensity={1.3}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Tribun: undakan karpet gelap dengan lis terang di tepi depan */}
      {Array.from({ length: T.rows - 1 }, (_, i) => i + 1).map((k) => {
        const x0 = T.x0 + k * T.step;
        const w = IN_E - 0.024 - x0;
        return (
          <group key={k}>
            <mesh position={[x0 + w / 2, (k * T.rise) / 2, (T.z0 + T.z1) / 2]}>
              <boxGeometry args={[w, k * T.rise, T.z1 - T.z0 + 0.8]} />
              <meshStandardMaterial {...maps.tier} color="#b5aea4" roughness={0.95} />
            </mesh>
            <mesh position={[x0 + 0.02, k * T.rise + 0.008, (T.z0 + T.z1) / 2]}>
              <boxGeometry args={[0.04, 0.016, T.z1 - T.z0 + 0.8]} />
              <meshStandardMaterial color="#b0b5bb" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        );
      })}
      {/* Kursi teater berlengan, menghadap barat */}
      <Instances limit={TIER_SEATS.length}>
        <boxGeometry args={[0.46, 0.08, 0.5]} />
        <meshStandardMaterial color="#2a3140" roughness={0.85} />
        {TIER_SEATS.map((s, i) => (
          <Instance key={i} position={[s.x - 0.04, s.y + 0.44, s.z]} />
        ))}
      </Instances>
      <Instances limit={TIER_SEATS.length}>
        <boxGeometry args={[0.08, 0.62, 0.52]} />
        <meshStandardMaterial color="#2a3140" roughness={0.85} />
        {TIER_SEATS.map((s, i) => (
          <Instance
            key={i}
            position={[s.x + 0.24, s.y + 0.78, s.z]}
            rotation={new Euler(0, 0, -0.12)}
          />
        ))}
      </Instances>
      <Instances limit={TIER_ARMS.length * 2}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1d1f22" roughness={0.5} />
        {TIER_ARMS.flatMap((s, i) => [
          <Instance key={`a${i}`} position={[s.x, s.y + 0.64, s.z]} scale={[0.46, 0.05, 0.06]} />,
          <Instance
            key={`p${i}`}
            position={[s.x + 0.12, s.y + 0.31, s.z]}
            scale={[0.08, 0.62, 0.06]}
          />,
        ])}
      </Instances>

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
      {/* Bantal kecil di pinggir tribun: penanda tangga naik */}
      <RoundedBox
        args={[0.5, 0.3, 0.9]}
        radius={0.05}
        position={[T.x0 + T.step + 0.25, 0.15, T.z1 + 0.55]}
      >
        <meshStandardMaterial color="#565b63" roughness={0.95} />
      </RoundedBox>
    </group>
  );
}
