"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { ATRIUM, type Rect } from "./layout";
import { type CurtainLine, type Vine, VineCurtain, Vines, vineLine } from "./vines";
import { surfaceMaps } from "./textures";
import { AtriumCourt } from "./AtriumCourt";

/**
 * Atrium (foto 56): selasar berlantai keramik abu terang 60 x 30 cm
 * mengelilingi void, plafon putih polos dengan difuser garis. Pagar bilah
 * putih, tanaman gantung dari tepi tiap lantai, dan lantai bawah seperti
 * foto 40 (AtriumCourt) yang terlihat dari pagar.
 */

const { rect: R, void: V, height: H, lowerY, floors } = ATRIUM;
const TOP = H * floors;

/** Selasar = atrium dikurangi void, sebagai 4 persegi. */
const RING: Rect[] = [
  { x0: R.x0, x1: R.x1, z0: V.z1, z1: R.z1 },
  { x0: R.x0, x1: R.x1, z0: R.z0, z1: V.z0 },
  { x0: R.x0, x1: V.x0, z0: V.z0, z1: V.z1 },
  { x0: V.x1, x1: R.x1, z0: V.z0, z1: V.z1 },
];

/** Titik-titik bilah pagar di sekeliling void. */
function slatPoints(step: number): { x: number; z: number; alongX: boolean }[] {
  const out: { x: number; z: number; alongX: boolean }[] = [];
  for (let x = V.x0; x <= V.x1; x += step) {
    out.push({ x, z: V.z0, alongX: true }, { x, z: V.z1, alongX: true });
  }
  for (let z = V.z0 + step; z < V.z1; z += step) {
    out.push({ x: V.x0, z, alongX: false }, { x: V.x1, z, alongX: false });
  }
  return out;
}
const SLATS = slatPoints(0.16);

const VINES: Vine[] = [0, 1, 2].flatMap((f) => {
  const y = (f + 1) * H - (f === 2 ? 0 : 0.3);
  const s = 50 + f * 4;
  const min = f === 0 ? 0.4 : 0.8;
  const max = f === 0 ? 1.3 : 2.2;
  return [
    ...vineLine(s, V.x0, V.z0 + 0.1, V.x1, V.z0 + 0.1, y, 0.2, min, max),
    ...vineLine(s + 1, V.x0, V.z1 - 0.1, V.x1, V.z1 - 0.1, y, 0.2, min, max),
    ...vineLine(s + 2, V.x0 + 0.1, V.z0, V.x0 + 0.1, V.z1, y, 0.2, min, max),
    ...vineLine(s + 3, V.x1 - 0.1, V.z0, V.x1 - 0.1, V.z1, y, 0.2, min, max),
  ];
});

/** Tirai daun di tepi void tiap lantai, muka depan menghadap ke dalam void. */
const CURTAINS: CurtainLine[] = [0, 1, 2].flatMap((f) => {
  const y = (f + 1) * H - (f === 2 ? 0 : 0.3) - 0.05;
  const s = 70 + f * 4;
  const min = f === 0 ? 0.3 : 0.6;
  const max = f === 0 ? 1.0 : 1.7;
  const o = 0.16;
  return [
    { seed: s, x0: V.x0, z0: V.z0 + o, x1: V.x1, z1: V.z0 + o, y, min, max },
    { seed: s + 1, x0: V.x0, z0: V.z1 - o, x1: V.x1, z1: V.z1 - o, y, min, max, flip: true },
    { seed: s + 2, x0: V.x0 + o, z0: V.z0, x1: V.x0 + o, z1: V.z1, y, min, max, flip: true },
    { seed: s + 3, x0: V.x1 - o, z0: V.z0, x1: V.x1 - o, z1: V.z1, y, min, max },
  ];
});

/** Meja-bangku kayu di lantai bawah (sisanya kursi acara, lihat AtriumCourt). */
const LOWER_BENCHES = [{ x: -21.5, z: 2.5 }];

function BenchTable({ x, y, z, rot = 0 }: { x: number; y: number; z: number; rot?: number }) {
  return (
    <group position={[x, y, z]} rotation-y={rot}>
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[1.8, 0.06, 0.75]} />
        <meshStandardMaterial color="#5a2f22" roughness={0.45} />
      </mesh>
      {[-0.65, 0.65].map((bz) => (
        <mesh key={bz} position={[0, 0.45, bz]}>
          <boxGeometry args={[1.8, 0.05, 0.3]} />
          <meshStandardMaterial color="#5a2f22" roughness={0.45} />
        </mesh>
      ))}
      {[-0.75, 0.75].map((lx) => (
        <mesh key={lx} position={[lx, 0.37, 0]}>
          <boxGeometry args={[0.05, 0.74, 1.5]} />
          <meshStandardMaterial color="#23262b" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** Plat lantai berbentuk cincin di sekeliling void pada ketinggian y. */
function Slab({ y }: { y: number }) {
  return (
    <group>
      {RING.map((r, i) => (
        <mesh key={i} position={[(r.x0 + r.x1) / 2, y + 0.15, (r.z0 + r.z1) / 2]}>
          <boxGeometry args={[r.x1 - r.x0, 0.3, r.z1 - r.z0]} />
          <meshStandardMaterial color="#f2f2ef" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Railings({ y }: { y: number }) {
  return (
    <group>
      <Instances limit={SLATS.length}>
        <boxGeometry args={[0.06, 1.1, 0.06]} />
        <meshStandardMaterial color="#f4f1ea" roughness={0.6} />
        {SLATS.map((s, i) => (
          <Instance key={i} position={[s.x, y + 0.55, s.z]} />
        ))}
      </Instances>
      {/* Pegangan atas */}
      {(
        [
          [(V.x0 + V.x1) / 2, V.z0, V.x1 - V.x0, 0.1],
          [(V.x0 + V.x1) / 2, V.z1, V.x1 - V.x0, 0.1],
          [V.x0, (V.z0 + V.z1) / 2, 0.1, V.z1 - V.z0],
          [V.x1, (V.z0 + V.z1) / 2, 0.1, V.z1 - V.z0],
        ] as const
      ).map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, y + 1.12, z]}>
          <boxGeometry args={[w, 0.05, d]} />
          <meshStandardMaterial color="#f4f1ea" />
        </mesh>
      ))}
    </group>
  );
}

export function Atrium({ shadows }: { shadows: boolean }) {
  // Ubin memanjang 60 x 30 cm abu terang (foto 56)
  const ringTex = useMemo(
    () => RING.map((r) => surfaceMaps("tile", (r.x1 - r.x0) / 2, r.z1 - r.z0, 0.6)),
    [],
  );
  const lights = useMemo(() => {
    const out: [number, number][] = [];
    for (const r of RING)
      for (let x = r.x0 + 1.5; x < r.x1; x += 3.5)
        for (let z = r.z0 + 1.5; z < r.z1; z += 3.5) out.push([x, z]);
    return out;
  }, []);

  return (
    <group>
      {/* Lantai selasar dan plafon */}
      {RING.map((r, i) => (
        <group key={i}>
          <mesh
            rotation-x={-Math.PI / 2}
            position={[(r.x0 + r.x1) / 2, 0.001, (r.z0 + r.z1) / 2]}
            receiveShadow={shadows}
          >
            <planeGeometry args={[r.x1 - r.x0, r.z1 - r.z0]} />
            <meshStandardMaterial
              {...ringTex[i]}
              color="#dcdddb"
              roughness={0.28}
              envMapIntensity={0.6}
            />
          </mesh>
          <mesh
            rotation-x={Math.PI / 2}
            position={[(r.x0 + r.x1) / 2, H - 0.01, (r.z0 + r.z1) / 2]}
          >
            <planeGeometry args={[r.x1 - r.x0, r.z1 - r.z0]} />
            <meshStandardMaterial color="#f1f1ee" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Instances limit={lights.length}>
        <boxGeometry args={[1.2, 0.03, 0.25]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#fff8e6"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
        {lights.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, H - 0.03, z]} />
        ))}
      </Instances>
      {/* Difuser AC garis di plafon polos (foto 56) */}
      <Instances limit={lights.length}>
        <boxGeometry args={[1.4, 0.012, 0.07]} />
        <meshStandardMaterial color="#3a3d42" roughness={0.8} />
        {lights.map(([x, z]) => (
          <Instance key={`${x}:${z}`} position={[x, H - 0.012, z + 0.75]} />
        ))}
      </Instances>
      {/* Plat lantai atas dan atap kaca di atas void */}
      {Array.from({ length: floors }, (_, f) => (
        <Slab key={f} y={(f + 1) * H} />
      ))}
      {Array.from({ length: floors - 1 }, (_, f) => (
        <Railings key={f} y={(f + 1) * H + 0.3} />
      ))}
      <Railings y={0} />
      <mesh position={[(V.x0 + V.x1) / 2, TOP + 0.35, (V.z0 + V.z1) / 2]}>
        <boxGeometry args={[V.x1 - V.x0, 0.05, V.z1 - V.z0]} />
        <meshStandardMaterial color="#eaf6ff" emissive="#eaf6ff" emissiveIntensity={0.9} />
      </mesh>
      {/* Dinding luar atrium setinggi semua lantai */}
      {(
        [
          [R.x0, (R.z0 + R.z1) / 2, 0.2, R.z1 - R.z0],
          [(R.x0 + R.x1) / 2, R.z0, R.x1 - R.x0, 0.2],
          [(R.x0 + R.x1) / 2, R.z1, R.x1 - R.x0, 0.2],
        ] as const
      ).map(([x, z, w, d], i) => (
        <group key={i}>
          <mesh position={[x, TOP / 2, z]} receiveShadow={shadows}>
            <boxGeometry args={[w, TOP, d]} />
            <meshStandardMaterial color="#d9d9d5" roughness={0.9} />
          </mesh>
          <mesh position={[x, 0.06, z]}>
            <boxGeometry args={[w + 0.02, 0.12, d + 0.02]} />
            <meshStandardMaterial color="#6b6f75" />
          </mesh>
        </group>
      ))}
      {/* Pilar abu di sudut void */}
      {ATRIUM.pillars.map((p) => (
        <mesh key={`${p.x}:${p.z}`} position={[p.x, TOP / 2, p.z]} castShadow={shadows}>
          <boxGeometry args={[0.8, TOP, 0.8]} />
          <meshStandardMaterial color="#b9bbbd" roughness={0.8} />
        </mesh>
      ))}
      {ATRIUM.benches.map((b) => (
        <BenchTable key={`${b.x}:${b.z}`} x={b.x} y={0} z={b.z} rot={b.x < -26 ? Math.PI / 2 : 0} />
      ))}
      {/* Lantai bawah yang terlihat dari pagar (foto 40) */}
      <AtriumCourt />
      {(
        [
          [(V.x0 + V.x1) / 2, V.z0, V.x1 - V.x0, 0.1],
          [(V.x0 + V.x1) / 2, V.z1, V.x1 - V.x0, 0.1],
          [V.x0, (V.z0 + V.z1) / 2, 0.1, V.z1 - V.z0],
          [V.x1, (V.z0 + V.z1) / 2, 0.1, V.z1 - V.z0],
        ] as const
      ).map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, lowerY / 2, z]}>
          <boxGeometry args={[w, -lowerY, d]} />
          <meshStandardMaterial color="#cfcfcb" roughness={0.9} />
        </mesh>
      ))}
      {LOWER_BENCHES.map((b) => (
        <BenchTable key={`${b.x}:${b.z}`} x={b.x} y={lowerY} z={b.z} />
      ))}
      {/* Tangga lantai bawah (foto 56, latar belakang) */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-15.2, lowerY + 0.16 + i * 0.3, 9.4 - i * 0.32]}>
          <boxGeometry args={[1.4, 0.32, 0.32]} />
          <meshStandardMaterial color="#e2e2de" />
        </mesh>
      ))}
      <VineCurtain lines={CURTAINS} />
      <Vines items={VINES} />
    </group>
  );
}
