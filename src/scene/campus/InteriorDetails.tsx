"use client";

import { useMemo } from "react";
import { PottedPlant } from "./Extras";
import { ATRIUM, CORRIDOR, INTERIOR, LIBRARY } from "./layout";
import { muralTexture, posterTexture, screenTexture, signTexture } from "./textures";

/**
 * Perabot tambahan ruang dalam (permintaan ari 2026-12-13): atrium yang paling
 * kosong (meja bar belajar, mesin minuman, dispenser, tempat sampah pilah,
 * bean bag, sofa, layar info, papan denah, mural), perpustakaan (kios katalog,
 * rak majalah, lampu baca), dan koridor (dispenser, tempat sampah pilah,
 * tanaman, layar info, CCTV). Posisi dan tabrakannya ada di INTERIOR (layout).
 */

const A = INTERIOR.atrium;
const LIB = INTERIOR.library;
const COR = INTERIOR.corridor;
const STEEL = { color: "#c9cdd2", metalness: 0.6, roughness: 0.3 } as const;

/** Layar menyala di dinding (emisif lemah, bukan lampu bake). */
function Screen({
  p,
  ry,
  w,
  h,
  text,
  bg,
}: {
  p: [number, number, number];
  ry: number;
  w: number;
  h: number;
  text: string;
  bg?: string;
}) {
  const tex = useMemo(() => screenTexture(text, "#ffffff", bg), [text, bg]);
  return (
    <group position={p} rotation-y={ry}>
      <mesh position={[0, 0, 0.025]}>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.05]} />
        <meshStandardMaterial color="#141518" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.052]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={tex}
          emissiveMap={tex}
          color="#111111"
          emissive="#ffffff"
          emissiveIntensity={0.85}
        />
      </mesh>
    </group>
  );
}

/** Dispenser galon: badan putih, galon biru di atas. Muka ke +z lokal. */
function Dispenser({ x, z, ry }: { x: number; z: number; ry: number }) {
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.32, 1.0, 0.32]} />
        <meshStandardMaterial color="#eef0f2" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.72, 0.165]}>
        <boxGeometry args={[0.2, 0.16, 0.02]} />
        <meshStandardMaterial color="#2b2e33" roughness={0.5} />
      </mesh>
      {[-0.05, 0.05].map((dx, i) => (
        <mesh key={dx} position={[dx, 0.75, 0.18]}>
          <boxGeometry args={[0.035, 0.05, 0.04]} />
          <meshStandardMaterial color={i ? "#1e88e5" : "#e53935"} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.22, 0]}>
        <cylinderGeometry args={[0.135, 0.135, 0.42, 20]} />
        <meshStandardMaterial
          color="#6fb7e8"
          roughness={0.1}
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** Tiga tempat sampah pilah (organik, anorganik, B3). Muka ke +z lokal. */
function RecycleBins({ x, z, ry }: { x: number; z: number; ry: number }) {
  const bins: [string, string][] = [
    ["#2e7d32", "ORGANIK"],
    ["#f9a825", "ANORGANIK"],
    ["#c62828", "B3"],
  ];
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      {bins.map(([c, t], i) => (
        <group key={t} position={[(i - 1) * 0.38, 0, 0]}>
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[0.34, 0.72, 0.36]} />
            <meshStandardMaterial color={c} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.74, 0]}>
            <boxGeometry args={[0.36, 0.05, 0.38]} />
            <meshStandardMaterial color="#3a3d42" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.5, 0.182]}>
            <planeGeometry args={[0.3, 0.0375]} />
            <meshStandardMaterial map={signTexture(t, "#ffffff", c)} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Mesin minuman: badan berwarna, kaca depan, panel tombol. Muka ke +z lokal. */
function Vending({
  x,
  z,
  ry,
  body,
  label,
}: {
  x: number;
  z: number;
  ry: number;
  body: string;
  label: string;
}) {
  const poster = useMemo(() => posterTexture(label, "#ffffff", body), [label, body]);
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      <mesh position={[0, 0.93, 0]}>
        <boxGeometry args={[0.88, 1.86, 0.74]} />
        <meshStandardMaterial color={body} roughness={0.35} />
      </mesh>
      <mesh position={[-0.1, 1.12, 0.372]}>
        <planeGeometry args={[0.56, 1.1]} />
        <meshStandardMaterial map={poster} roughness={0.15} metalness={0.1} />
      </mesh>
      <mesh position={[0.3, 1.15, 0.375]}>
        <boxGeometry args={[0.16, 0.5, 0.02]} />
        <meshStandardMaterial color="#20232a" roughness={0.3} />
      </mesh>
      <mesh position={[-0.05, 0.32, 0.375]}>
        <boxGeometry args={[0.6, 0.18, 0.03]} />
        <meshStandardMaterial color="#15171a" roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Kursi bar: dudukan bundar, tiang krom, alas lingkaran. */
function Stool({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.76, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.06, 20]} />
        <meshStandardMaterial color="#2b2d31" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.74, 10]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.15, 0.012, 6, 20]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.024, 20]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
    </group>
  );
}

/** Lampu baca meja hijau (gaya banker's lamp). */
function DeskLamp({ x, y, z, ry }: { x: number; y: number; z: number; ry: number }) {
  return (
    <group position={[x, y, z]} rotation-y={ry}>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.22, 0.024, 0.12]} />
        <meshStandardMaterial color="#b08d3c" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.16, -0.03]}>
        <cylinderGeometry args={[0.008, 0.008, 0.28, 8]} />
        <meshStandardMaterial color="#b08d3c" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.06, 0.06, 0.32, 14, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#1f6b45" roughness={0.3} side={2} />
      </mesh>
    </group>
  );
}

export function InteriorDetails() {
  const H = ATRIUM.height;
  const tex = useMemo(
    () => ({
      directory: posterTexture("Denah Gedung", "#ffffff", "#0b4f9c"),
      mural: muralTexture("Ayo Belajar Bersama", "#ffffff", "#0b4f9c"),
      quiet: signTexture("HARAP TENANG", "#ffffff", "#2b4c7e"),
      opac: screenTexture("Katalog Online", "#ffffff", "#0d47a1"),
      counterSign: signTexture("AREA BELAJAR", "#ffffff", "#e08a1e"),
    }),
    [],
  );
  const c = A.counter;
  const mag = LIB.magazines;
  const magColors = ["#c62828", "#1565c0", "#2e7d32", "#f9a825", "#6a1b9a", "#00838f"];
  const north = CORRIDOR.rect.z0 + 0.075;

  return (
    <group>
      {/* ================= Atrium ================= */}
      {/* Meja bar belajar di dinding barat dengan kursi bar */}
      <mesh position={[(c.x0 + c.x1) / 2, 1.03, (c.z0 + c.z1) / 2]}>
        <boxGeometry args={[c.x1 - c.x0, 0.05, c.z1 - c.z0]} />
        <meshStandardMaterial color="#8a5a3b" roughness={0.45} />
      </mesh>
      <mesh position={[c.x1 - 0.05, 0.5, (c.z0 + c.z1) / 2]}>
        <boxGeometry args={[0.04, 1.0, c.z1 - c.z0 - 0.1]} />
        <meshStandardMaterial color="#efefec" roughness={0.6} />
      </mesh>
      <mesh position={[c.x0 + 0.005, 1.75, (c.z0 + c.z1) / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[2.4, 0.3]} />
        <meshStandardMaterial map={tex.counterSign} roughness={0.5} />
      </mesh>
      {A.stools.map((s) => (
        <Stool key={s.z} x={s.x} z={s.z} />
      ))}
      {A.vending.map((v) => (
        <Vending
          key={v.z}
          x={ATRIUM.rect.x0 + 0.48}
          z={v.z}
          ry={Math.PI / 2}
          body={v.body}
          label={v.label}
        />
      ))}
      <Dispenser x={A.dispenser.x} z={A.dispenser.z} ry={0} />
      <RecycleBins x={A.recycle.x} z={A.recycle.z} ry={0} />
      {/* Layar info dan papan denah di dinding utara */}
      <Screen
        p={[-19, 2.2, ATRIUM.rect.z0 + 0.1]}
        ry={0}
        w={1.9}
        h={1.07}
        text="Selamat Datang di BINUS"
      />
      <group position={[-23, 1.55, ATRIUM.rect.z0 + 0.1]}>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[1.0, 1.36, 0.04]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[0.9, 1.2]} />
          <meshStandardMaterial map={tex.directory} roughness={0.5} />
        </mesh>
      </group>
      {/* Mural di dinding selatan */}
      <mesh
        position={[-14.8, 1.9, ATRIUM.rect.z1 - 0.105]}
        rotation-y={Math.PI}
        userData={{ sign: true }}
      >
        <planeGeometry args={[4.4, 1.4]} />
        <meshStandardMaterial map={tex.mural} roughness={0.7} />
      </mesh>
      {/* Bean bag dan meja rendah di sisi selatan */}
      {A.beanbags.map((b) => (
        <mesh key={b.x} position={[b.x, 0.28, b.z]} scale={[0.42, 0.3, 0.42]}>
          <sphereGeometry args={[1, 18, 12]} />
          <meshStandardMaterial color={b.c} roughness={0.85} />
        </mesh>
      ))}
      <group position={[A.lowTable.x, 0, A.lowTable.z]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.04, 24]} />
          <meshStandardMaterial color="#f2f2ef" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.03, 0.12, 0.4, 12]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      </group>
      {/* Sofa dua dudukan di dinding timur */}
      <group position={[A.sofa.x, 0, A.sofa.z]}>
        <mesh position={[0.05, 0.22, 0]}>
          <boxGeometry args={[0.75, 0.36, A.sofa.len]} />
          <meshStandardMaterial color="#2f3640" roughness={0.85} />
        </mesh>
        <mesh position={[0.32, 0.62, 0]}>
          <boxGeometry args={[0.16, 0.5, A.sofa.len]} />
          <meshStandardMaterial color="#2f3640" roughness={0.85} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.05, 0.36, s * (A.sofa.len / 2 - 0.08)]}>
            <boxGeometry args={[0.75, 0.3, 0.16]} />
            <meshStandardMaterial color="#262c34" roughness={0.85} />
          </mesh>
        ))}
        {[-0.4, 0.4].map((dz) => (
          <mesh key={dz} position={[-0.02, 0.44, dz]}>
            <boxGeometry args={[0.58, 0.1, 0.76]} />
            <meshStandardMaterial color="#3b4350" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* Tanaman pot di samping sofa */}
      <PottedPlant x={A.plant.x} z={A.plant.z} h={0.55} />
      {/* Kamera CCTV kubah di plafon selasar */}
      {[
        [-19, 12],
        [-26, 2],
      ].map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x!, H - 0.06, z!]}>
          <sphereGeometry args={[0.07, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.2} />
        </mesh>
      ))}

      {/* ================= Perpustakaan ================= */}
      {LIB.opac.map((o) => (
        <group key={o.x} position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.36, 1.0, 0.3]} />
            <meshStandardMaterial color="#e7e8ea" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.12, 0.04]} rotation-x={-0.5}>
            <boxGeometry args={[0.44, 0.3, 0.03]} />
            <meshStandardMaterial color="#141518" roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.124, 0.056]} rotation-x={-0.5}>
            <planeGeometry args={[0.4, 0.225]} />
            <meshStandardMaterial
              map={tex.opac}
              emissiveMap={tex.opac}
              color="#111111"
              emissive="#ffffff"
              emissiveIntensity={0.85}
            />
          </mesh>
          <mesh position={[0, 1.0, 0.2]} rotation-x={-0.2}>
            <boxGeometry args={[0.36, 0.02, 0.13]} />
            <meshStandardMaterial color="#2b2e33" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Rak majalah miring di depan kaca */}
      <group position={[mag.x, 0, mag.z]} rotation-y={Math.PI}>
        <mesh position={[0, 0.6, -0.12]}>
          <boxGeometry args={[mag.w, 1.2, 0.04]} />
          <meshStandardMaterial color="#6b4f3a" roughness={0.55} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[(s * mag.w) / 2, 0.6, 0]}>
            <boxGeometry args={[0.04, 1.2, 0.3]} />
            <meshStandardMaterial color="#6b4f3a" roughness={0.55} />
          </mesh>
        ))}
        {[0, 1, 2].map((row) => (
          <group key={row} position={[0, 0.28 + row * 0.36, 0.02]} rotation-x={-0.25}>
            <mesh>
              <boxGeometry args={[mag.w - 0.06, 0.02, 0.24]} />
              <meshStandardMaterial color="#7a5c44" roughness={0.55} />
            </mesh>
            {[0, 1, 2, 3].map((k) => (
              <mesh
                key={k}
                position={[-mag.w / 2 + 0.24 + k * 0.38, 0.13, -0.08]}
                rotation-x={0.25 - 0.2}
              >
                <boxGeometry args={[0.24, 0.3, 0.012]} />
                <meshStandardMaterial
                  color={magColors[(row * 4 + k) % magColors.length]}
                  roughness={0.5}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* Lampu baca di meja belajar besar */}
      {LIBRARY.tables.flatMap((t) =>
        [-0.7, 0.7].map((dx) => (
          <DeskLamp key={`${t.z}:${dx}`} x={t.x + dx} y={0.76} z={t.z} ry={0} />
        )),
      )}
      {/* Papan "Harap tenang" di dinding barat */}
      <mesh position={[LIBRARY.rect.x0 + 0.085, 2.3, -25.4]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[1.6, 0.2]} />
        <meshStandardMaterial map={tex.quiet} roughness={0.5} />
      </mesh>

      {/* ================= Koridor ================= */}
      <Dispenser x={COR.dispenser.x} z={COR.dispenser.z} ry={0} />
      <RecycleBins x={COR.recycle.x} z={COR.recycle.z} ry={0} />
      {COR.plants.map((p) => (
        <PottedPlant key={p.x} x={p.x} z={p.z} h={0.55} />
      ))}
      <Screen
        p={[-7.8, 1.95, north]}
        ry={0}
        w={1.3}
        h={0.73}
        text="Info Kegiatan Mahasiswa"
        bg="#0d47a1"
      />
      {[-8, 8].map((x) => (
        <mesh
          key={x}
          position={[x, CORRIDOR.height - 0.06, (CORRIDOR.rect.z0 + CORRIDOR.rect.z1) / 2]}
        >
          <sphereGeometry args={[0.07, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#1c1d20" roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}
