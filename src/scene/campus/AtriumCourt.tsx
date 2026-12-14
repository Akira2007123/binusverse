"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { ATRIUM, VLIGHT } from "./layout";
import { posterTexture, screenTexture, surfaceMaps } from "./textures";
import { rng } from "./vines";

/**
 * Lantai bawah atrium (foto 40): granit hitam mengilap dengan petak abu
 * terang, deretan kursi acara menghadap layar berdiri, kipas berdiri, gerobak
 * kios, kolom miring abu raksasa, dan banner bergambar yang digantung
 * berderet di void. Dilihat dari pagar selasar di lantai dasar.
 */

const V = ATRIUM.void;
const Y = ATRIUM.lowerY;
const C = ATRIUM.court;
const TOP = ATRIUM.height * ATRIUM.floors;

/** Petak granit abu terang dan pita panjang di lantai hitam (foto 40). */
const PATCHES = (() => {
  const r = rng(4040);
  const out: { x: number; z: number; w: number; d: number; mid: boolean }[] = [];
  for (let z = V.z0 + 0.3; z < V.z1 - 0.3; z += 0.6) {
    let x = V.x0 + 0.2;
    while (x < V.x1 - 0.6) {
      const run = 0.6 + Math.floor(r() * 4) * 0.6;
      if (r() < 0.2 && x + run < V.x1 - 0.2) {
        out.push({ x: x + run / 2, z: z + 0.3, w: run - 0.02, d: 0.58, mid: r() < 0.35 });
      }
      x += run + 0.6;
    }
  }
  return out;
})();

/** Kursi acara hitam berbaris, menghadap layar di utara barisan (-z). */
const CHAIRS = C.chairRows.flatMap((z) => C.chairCols.map((x) => ({ x, z })));

/** Banner bergambar sempit di dua baris void, warna bergantian (foto 40). */
const BANNER_COLORS = ["#0b4f9c", "#1d8fb3", "#d9662a", "#0b4f9c", "#127a7a", "#d9662a"];
const BANNERS = C.bannerRows.flatMap((row, ri) =>
  row.xs.map((x, i) => ({
    x,
    z: row.z,
    y: TOP - row.drop,
    color: BANNER_COLORS[(i + ri * 2) % BANNER_COLORS.length]!,
  })),
);

/** Kolom miring: dari lantai bawah naik ke plat lantai 2 di sisi selatan void. */
const STRUT = (() => {
  const s = C.strut;
  const dx = s.x1 - s.x0;
  const dy = s.y1 - Y;
  const len = Math.hypot(dx, dy);
  return {
    x: (s.x0 + s.x1) / 2,
    y: (Y + s.y1) / 2,
    z: s.z,
    len,
    angle: Math.atan2(dy, dx),
  };
})();

export function AtriumCourt() {
  const tex = useMemo(
    () => ({
      floor: surfaceMaps("granite", (V.x1 - V.x0) / 2, V.z1 - V.z0, 1.2),
      light: surfaceMaps("graniteLight", 1.2, 0.6, 1.2),
      screen: screenTexture("Sosialisasi Mahasiswa Baru", "#ffffff", "#0b4f9c"),
      banners: BANNER_COLORS.map((c, i) =>
        posterTexture(
          ["Prestasi BINUSIAN", "Alumni Inspiratif", "Juara Nasional"][i % 3]!,
          "#ffffff",
          c,
        ),
      ),
    }),
    [],
  );

  return (
    <group>
      {/* Lantai granit hitam mengilap */}
      <mesh rotation-x={-Math.PI / 2} position={[(V.x0 + V.x1) / 2, Y, (V.z0 + V.z1) / 2]}>
        <planeGeometry args={[V.x1 - V.x0, V.z1 - V.z0]} />
        <meshStandardMaterial
          {...tex.floor}
          color="#55575c"
          roughness={0.12}
          envMapIntensity={0.9}
        />
      </mesh>
      {PATCHES.map((p, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[p.x, Y + 0.004, p.z]}>
          <planeGeometry args={[p.w, p.d]} />
          <meshStandardMaterial
            {...tex.light}
            color={p.mid ? "#a3a8ae" : "#ffffff"}
            roughness={0.2}
            envMapIntensity={0.8}
          />
        </mesh>
      ))}

      {/* Kursi acara hitam berkaki baja */}
      <Instances limit={CHAIRS.length}>
        <boxGeometry args={[0.44, 0.05, 0.44]} />
        <meshStandardMaterial color="#1e2024" roughness={0.6} />
        {CHAIRS.map((c, i) => (
          <Instance key={i} position={[c.x, Y + 0.46, c.z]} />
        ))}
      </Instances>
      <Instances limit={CHAIRS.length}>
        <boxGeometry args={[0.44, 0.42, 0.04]} />
        <meshStandardMaterial color="#1e2024" roughness={0.6} />
        {CHAIRS.map((c, i) => (
          <Instance key={i} position={[c.x, Y + 0.72, c.z + 0.21]} rotation-x={-0.1} />
        ))}
      </Instances>
      <Instances limit={CHAIRS.length * 4}>
        <cylinderGeometry args={[0.011, 0.011, 0.46, 6]} />
        <meshStandardMaterial color="#8d939a" metalness={0.6} roughness={0.35} />
        {CHAIRS.flatMap((c, i) =>
          [-0.19, 0.19].flatMap((dx) =>
            [-0.19, 0.19].map((dz) => (
              <Instance key={`${i}:${dx}:${dz}`} position={[c.x + dx, Y + 0.23, c.z + dz]} />
            )),
          ),
        )}
      </Instances>

      {/* Layar berdiri di depan barisan kursi */}
      <group position={[C.screen.x, Y, C.screen.z]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.8, 0.06, 0.5]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.7, 0]} userData={VLIGHT}>
          <boxGeometry args={[0.08, 1.3, 0.08]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[1.25, 0.74, 0.07]} />
          <meshStandardMaterial color="#111214" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.55, 0.037]}>
          <planeGeometry args={[1.17, 0.66]} />
          <meshStandardMaterial
            map={tex.screen}
            emissiveMap={tex.screen}
            color="#111111"
            emissive="#ffffff"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>

      {/* Kipas berdiri besar */}
      {C.fans.map((f) => (
        <group key={`${f.x}:${f.z}`} position={[f.x, Y, f.z]} rotation-y={f.rot}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.28, 0.3, 0.06, 20]} />
            <meshStandardMaterial color="#1c1d20" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.75, 0]} userData={VLIGHT}>
            <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
            <meshStandardMaterial color="#2a2c30" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.5, 0.05]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.34, 0.34, 0.16, 24, 1, true]} />
            <meshStandardMaterial color="#1c1d20" roughness={0.5} side={2} />
          </mesh>
          <mesh position={[0, 1.5, 0.04]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.09, 0.09, 0.14, 16]} />
            <meshStandardMaterial color="#2a2c30" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Gerobak kios toska beratap oranye */}
      <group position={[C.cart.x, Y, C.cart.z]}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1.1, 0.9, 0.6]} />
          <meshStandardMaterial color="#3fa6a0" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.97, 0]}>
          <boxGeometry args={[1.16, 0.05, 0.66]} />
          <meshStandardMaterial color="#e08a3c" roughness={0.5} />
        </mesh>
        {[-0.5, 0.5].map((x) => (
          <mesh key={x} position={[x, 1.45, -0.25]}>
            <boxGeometry args={[0.04, 0.9, 0.04]} />
            <meshStandardMaterial color="#f2f2ef" roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 1.92, -0.05]}>
          <boxGeometry args={[1.2, 0.06, 0.7]} />
          <meshStandardMaterial color="#e08a3c" roughness={0.5} />
        </mesh>
        {[-0.38, 0.38].map((x) => (
          <mesh key={x} position={[x, 0.06, 0.2]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.06, 0.06, 0.04, 14]} />
            <meshStandardMaterial color="#1c1d20" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Kolom miring abu raksasa (foto 40) */}
      <mesh position={[STRUT.x, STRUT.y, STRUT.z]} rotation-z={STRUT.angle} userData={VLIGHT}>
        <boxGeometry args={[STRUT.len, C.strut.w, C.strut.d]} />
        <meshStandardMaterial color="#8e9399" metalness={0.35} roughness={0.45} />
      </mesh>

      {/* Banner bergambar sempit berderet di void */}
      {BANNERS.map((b, i) => (
        <group key={i} position={[b.x, b.y, b.z]}>
          {/* Tali gantung sampai atap kaca */}
          <mesh position={[0, (TOP - b.y) / 2, 0]}>
            <cylinderGeometry args={[0.004, 0.004, TOP - b.y, 4]} />
            <meshStandardMaterial color="#5a5f66" />
          </mesh>
          <mesh position={[0, -0.8, 0]}>
            <boxGeometry args={[0.62, 1.6, 0.01]} />
            <meshStandardMaterial color={b.color} roughness={0.6} />
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, -0.7, s * 0.0065]} rotation-y={s > 0 ? 0 : Math.PI}>
              <planeGeometry args={[0.56, 0.75]} />
              <meshStandardMaterial
                map={tex.banners[BANNER_COLORS.indexOf(b.color)]}
                roughness={0.6}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
