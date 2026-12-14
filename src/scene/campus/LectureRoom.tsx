"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { CLASSROOM, VLIGHT } from "./layout";
import { WallClock } from "./Extras";
import { signTexture, surfaceMaps } from "./textures";

/**
 * Isi ruang kelas biasa R. 0512 sesuai foto 63-66: jendela bertingkat di
 * dinding luar, dinding depan berpanel kayu (dua papan tulis, layar, jam),
 * pintu cokelat, meja dosen, dan kursi kuliah cangkang kayu bermeja lipat.
 */

const R = CLASSROOM.rect;
const H = CLASSROOM.height;
/** Muka dalam dinding (dinding Room setebal 15 cm di garis tepi rect). */
const FRONT_X = R.x1 - 0.075;
const WALL_N = R.z0 + 0.075;
const CHROME = "#c3c7cc";
const SHELL = "#ead9b8";

// ------------------------------------------------------------ jendela

/** Jendela persegi bertingkat (foto 63, 64): kaca terang, kusen tipis, ambang putih. */
export function ClassWindows() {
  const W = CLASSROOM.windows;
  return (
    <group>
      {/* Ceruk gelap tipis (tebal dinding) di belakang kaca */}
      <Instances limit={W.length}>
        <boxGeometry args={[1, 1, 0.02]} />
        <meshStandardMaterial color="#c9ccd0" roughness={0.6} />
        {W.map((w, i) => (
          <Instance
            key={i}
            position={[w.x, w.y, WALL_N + 0.011]}
            scale={[w.w + 0.08, w.h + 0.08, 1]}
          />
        ))}
      </Instances>
      {/* Kaca berlatar langit terang (bukan lampu, jadi tidak ikut dibake) */}
      <Instances limit={W.length}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#dfe9f2"
          emissive="#eef5fb"
          emissiveIntensity={0.92}
          roughness={0.1}
        />
        {W.map((w, i) => (
          <Instance key={i} position={[w.x, w.y, WALL_N + 0.023]} scale={[w.w, w.h, 1]} />
        ))}
      </Instances>
      {/* Kusen aluminium putih: atas, bawah, kiri, kanan */}
      <Instances limit={W.length * 4}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f2f2ef" roughness={0.5} />
        {W.flatMap((w, i) => [
          <Instance
            key={`t${i}`}
            position={[w.x, w.y + w.h / 2 + 0.02, WALL_N + 0.015]}
            scale={[w.w + 0.08, 0.04, 0.03]}
          />,
          <Instance
            key={`b${i}`}
            position={[w.x, w.y - w.h / 2 - 0.02, WALL_N + 0.025]}
            scale={[w.w + 0.08, 0.04, 0.05]}
          />,
          <Instance
            key={`l${i}`}
            position={[w.x - w.w / 2 - 0.02, w.y, WALL_N + 0.015]}
            scale={[0.04, w.h, 0.03]}
          />,
          <Instance
            key={`r${i}`}
            position={[w.x + w.w / 2 + 0.02, w.y, WALL_N + 0.015]}
            scale={[0.04, w.h, 0.03]}
          />,
        ])}
      </Instances>
      {/* Sambungan panel beton tegak */}
      {CLASSROOM.seams.map((x) => (
        <mesh key={x} position={[x, H / 2, WALL_N + 0.008]}>
          <boxGeometry args={[0.025, H, 0.01]} />
          <meshStandardMaterial color="#a9a8a4" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ dinding depan

function Whiteboard({ z, w }: { z: number; w: number }) {
  return (
    <group position={[FRONT_X - 0.07, 1.82, z]} rotation-y={-Math.PI / 2}>
      <mesh>
        <boxGeometry args={[w + 0.06, 1.22, 0.025]} />
        <meshStandardMaterial color="#b8bcc2" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.014]}>
        <planeGeometry args={[w, 1.16]} />
        <meshStandardMaterial color="#f6f7f6" roughness={0.12} />
      </mesh>
      <mesh position={[0, -0.64, 0.04]} userData={VLIGHT}>
        <boxGeometry args={[w, 0.025, 0.07]} />
        <meshStandardMaterial color="#b8bcc2" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function ClassFront() {
  const F = CLASSROOM.front;
  const D = CLASSROOM.sideDoor;
  const doorWood = useMemo(() => surfaceMaps("wood", 0.9, 2.1, 1.0), []);
  const noFood = useMemo(() => signTexture("DILARANG MAKAN & MINUM", "#c62828", "#ffffff"), []);
  const panelW = F.z1 - F.z0;
  const mid = (F.z0 + F.z1) / 2;
  const screenW = 2.5;
  const boardW = (panelW - screenW - 0.5) / 2;
  return (
    <group>
      {/* Panel kayu terang besar */}
      <mesh position={[FRONT_X - 0.03, (F.y0 + F.y1) / 2, mid]}>
        <boxGeometry args={[0.05, F.y1 - F.y0, panelW]} />
        <meshStandardMaterial color="#e0be90" roughness={0.5} />
      </mesh>
      <Whiteboard z={F.z0 + 0.15 + boardW / 2} w={boardW} />
      <Whiteboard z={F.z1 - 0.15 - boardW / 2} w={boardW} />
      {/* Layar proyektor di tengah, sedikit di depan papan tulis */}
      <mesh position={[FRONT_X - 0.09, 1.88, mid]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[screenW, 1.5]} />
        <meshStandardMaterial color="#f9f9f8" roughness={0.8} />
      </mesh>
      <mesh position={[FRONT_X - 0.1, 2.68, mid]} userData={VLIGHT}>
        <boxGeometry args={[0.07, 0.07, screenW + 0.1]} />
        <meshStandardMaterial color="#2b2d31" roughness={0.4} />
      </mesh>
      <WallClock p={[FRONT_X - 0.08, F.y1 + 0.24, mid]} ry={-Math.PI / 2} r={0.2} />
      {/* Stopkontak di bawah panel */}
      <mesh position={[FRONT_X - 0.01, 0.4, mid - 0.3]}>
        <boxGeometry args={[0.02, 0.1, 0.16]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
      </mesh>

      {/* Pintu cokelat tertutup dengan kaca sempit dan rambu (foto 66) */}
      <group position={[FRONT_X - 0.04, 0, (D.z0 + D.z1) / 2]}>
        <mesh position={[0, 1.07, 0]}>
          <boxGeometry args={[0.06, 2.14, D.z1 - D.z0 + 0.12]} />
          <meshStandardMaterial color="#e9e7e3" roughness={0.6} />
        </mesh>
        <mesh position={[-0.02, 1.04, 0]}>
          <boxGeometry args={[0.05, 2.06, D.z1 - D.z0]} />
          <meshStandardMaterial {...doorWood} color="#8a6a52" roughness={0.6} />
        </mesh>
        <mesh position={[-0.05, 1.35, -0.25]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[0.1, 0.75]} />
          <meshStandardMaterial color="#c9d6df" roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[-0.06, 1.05, 0.3]} userData={VLIGHT}>
          <boxGeometry args={[0.05, 0.03, 0.16]} />
          <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[-0.05, 1.62, 0.1]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[0.48, 0.06]} />
          <meshStandardMaterial map={noFood} roughness={0.5} />
        </mesh>
        <mesh position={[-0.05, 1.98, 0.3]} userData={VLIGHT}>
          <boxGeometry args={[0.05, 0.05, 0.28]} />
          <meshStandardMaterial color="#9aa0a6" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* Speaker kecil di sudut atas dinding depan */}
      {[R.z0 + 0.35, R.z1 - 0.35].map((z) => (
        <mesh key={z} position={[FRONT_X - 0.15, 2.95, z]}>
          <boxGeometry args={[0.22, 0.32, 0.24]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ meja dosen

export function TeacherDesk() {
  const T = CLASSROOM.teacher;
  return (
    <group position={[T.x, 0, T.z]}>
      <mesh position={[0, 0.74, 0]}>
        <boxGeometry args={[0.7, 0.04, 1.5]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.35} />
      </mesh>
      <mesh position={[-0.32, 0.37, 0]}>
        <boxGeometry args={[0.03, 0.72, 1.46]} />
        <meshStandardMaterial color="#d9dbde" roughness={0.5} />
      </mesh>
      {[-0.71, 0.71].map((z) => (
        <mesh key={z} position={[0, 0.37, z]}>
          <boxGeometry args={[0.66, 0.72, 0.04]} />
          <meshStandardMaterial color="#d9dbde" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.05, 1.0, 0.25]}>
        <boxGeometry args={[0.025, 0.32, 0.52]} />
        <meshStandardMaterial color="#141518" roughness={0.3} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------ kursi kuliah

const SEATS = CLASSROOM.seats.rows.flatMap((x) => CLASSROOM.seats.cols.map((z) => ({ x, z })));
/** Kursi dosen polos (tanpa meja lipat) di belakang meja dosen. */
const PLAIN = [{ x: CLASSROOM.teacher.chair.x, z: CLASSROOM.teacher.chair.z, rot: Math.PI }];

type Seat = { x: number; z: number; rot?: number };

function place(s: Seat, dx: number, y: number, dz: number): [number, number, number] {
  // Kursi menghadap +x; rot Math.PI = menghadap -x.
  const c = Math.cos(s.rot ?? 0);
  return [s.x + dx * c, y, s.z + dz * c];
}

/**
 * Kursi kuliah (foto 64-66): cangkang kayu terang (dudukan + sandaran),
 * rangka krom dengan rak kawat di bawah dudukan, dan meja lipat kayu di
 * lengan kanan. Semua bagian satu set Instances supaya ringan.
 */
export function LectureChairs() {
  const all: Seat[] = [...SEATS, ...PLAIN];
  const legs = all.flatMap((s) =>
    [-0.2, 0.2].flatMap((dx) => [-0.2, 0.2].map((dz) => place(s, dx, 0.23, dz))),
  );
  // Rak kawat: dua batang memanjang (x) dan tiga batang melintang (z) di y 0,12
  const rodsX = all.flatMap((s) => [-0.2, 0, 0.2].map((dz) => place(s, 0, 0.12, dz)));
  const rodsZ = all.flatMap((s) => [-0.2, 0.2].map((dx) => place(s, dx, 0.12, 0)));
  return (
    <group>
      <Instances limit={all.length}>
        <boxGeometry args={[0.44, 0.025, 0.44]} />
        <meshStandardMaterial color={SHELL} roughness={0.5} />
        {all.map((s, i) => (
          <Instance key={i} position={place(s, 0, 0.47, 0)} />
        ))}
      </Instances>
      <Instances limit={all.length}>
        <boxGeometry args={[0.022, 0.52, 0.44]} />
        <meshStandardMaterial color={SHELL} roughness={0.5} />
        {all.map((s, i) => (
          <Instance
            key={i}
            position={place(s, -0.24, 0.76, 0)}
            rotation-z={(s.rot ?? 0) === 0 ? -0.12 : 0.12}
          />
        ))}
      </Instances>
      {/* Meja lipat di lengan kanan (sisi +z saat menghadap +x) */}
      <Instances limit={SEATS.length}>
        <boxGeometry args={[0.46, 0.022, 0.27]} />
        <meshStandardMaterial color="#e3cfa8" roughness={0.45} />
        {SEATS.map((s, i) => (
          <Instance key={i} position={[s.x + 0.06, 0.72, s.z + 0.33]} />
        ))}
      </Instances>
      <Instances limit={SEATS.length}>
        <cylinderGeometry args={[0.011, 0.011, 0.26, 6]} />
        <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.25} />
        {SEATS.map((s, i) => (
          <Instance key={i} position={[s.x - 0.05, 0.59, s.z + 0.24]} />
        ))}
      </Instances>
      {/* Kaki krom */}
      <Instances limit={legs.length}>
        <cylinderGeometry args={[0.011, 0.011, 0.46, 6]} />
        <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.25} />
        {legs.map((p, i) => (
          <Instance key={i} position={p} />
        ))}
      </Instances>
      {/* Rak kawat bawah dudukan */}
      <Instances limit={rodsX.length}>
        <boxGeometry args={[0.42, 0.008, 0.008]} />
        <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.25} />
        {rodsX.map((p, i) => (
          <Instance key={i} position={p} />
        ))}
      </Instances>
      <Instances limit={rodsZ.length}>
        <boxGeometry args={[0.008, 0.008, 0.42]} />
        <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.25} />
        {rodsZ.map((p, i) => (
          <Instance key={i} position={p} />
        ))}
      </Instances>
    </group>
  );
}
