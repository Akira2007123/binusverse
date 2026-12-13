"use client";

import { Instance, Instances } from "@react-three/drei";
import { DoubleSide, Shape, ShapeGeometry } from "three";
import { ATRIUM, CLASSROOM, CORRIDOR, LIBRARY, LIFT, LOBBY, WALKWAY } from "./layout";
import { posterTexture, screenTexture, signTexture } from "./textures";

/**
 * Detail tambahan tiap ruangan (putaran "jauh lebih detail"): papan petunjuk
 * arah gantung, banner gulung, rak brosur, keset, tempat sampah, pintu kelas,
 * papan pengumuman, alarm kebakaran, jam dinding, laptop dan buku di meja,
 * tulisan BINUS LIBRARY, tanaman pot, kotak pengembalian buku.
 */

const STEEL = { color: "#c9cdd2", metalness: 0.6, roughness: 0.3 } as const;
const DARK = "#2a2d31";

type V3 = [number, number, number];

/** Deret panel teks berbingkai (rasio panel 8:1 sesuai signTexture). */
function SignRow({ items, w, fg, bg }: { items: string[]; w: number; fg: string; bg: string }) {
  const pw = w / items.length;
  return (
    <>
      {items.map((t, i) => (
        <mesh key={t} position={[-w / 2 + pw * (i + 0.5), 0, 0]}>
          <planeGeometry args={[pw, pw / 8]} />
          <meshStandardMaterial map={signTexture(t, fg, bg)} roughness={0.5} />
        </mesh>
      ))}
    </>
  );
}

/** Papan petunjuk arah gantung dua muka, digantung dua batang ke plafon. */
function HangingSign({
  p,
  ry = 0,
  front,
  back,
  w,
  top,
}: {
  p: V3;
  ry?: number;
  front: string[];
  back: string[];
  w: number;
  top: number;
}) {
  const h = w / Math.max(front.length, back.length) / 8;
  const rod = top - p[1] - h / 2 - 0.03;
  return (
    <group position={p} rotation-y={ry}>
      <mesh>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.05]} />
        <meshStandardMaterial color="#3a3f46" roughness={0.4} metalness={0.3} />
      </mesh>
      <group position={[0, 0, 0.026]}>
        <SignRow items={front} w={w} fg="#ffffff" bg="#2c3138" />
      </group>
      <group position={[0, 0, -0.026]} rotation-y={Math.PI}>
        <SignRow items={back} w={w} fg="#ffffff" bg="#2c3138" />
      </group>
      {[-w / 2 + 0.12, w / 2 - 0.12].map((x) => (
        <mesh key={x} position={[x, h / 2 + 0.04 + rod / 2, 0]}>
          <cylinderGeometry args={[0.006, 0.006, rod, 6]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      ))}
    </group>
  );
}

/** Banner gulung (roll-up): kaset aluminium, tiang, cetakan poster (foto 19, 22). */
function RollUpBanner({
  x,
  z,
  ry,
  title,
  bg,
}: {
  x: number;
  z: number;
  ry: number;
  title: string;
  bg: string;
}) {
  const W = 0.8;
  const posterH = (W * 4) / 3;
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[W + 0.06, 0.1, 0.2]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.05), 0.012, 0]}>
          <boxGeometry args={[0.04, 0.024, 0.42]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      ))}
      <mesh position={[0, 1.05, -0.03]}>
        <cylinderGeometry args={[0.008, 0.008, 2.0, 6]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 2.06, 0]}>
        <boxGeometry args={[W + 0.02, 0.025, 0.025]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* Badan banner: warna dasar, poster di atas, dua baris teks di bawah */}
      <mesh position={[0, 1.075, 0]}>
        <boxGeometry args={[W, 1.95, 0.004]} />
        <meshStandardMaterial color={bg} roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.04 - posterH / 2, 0.004]}>
        <planeGeometry args={[W, posterH]} />
        <meshStandardMaterial map={posterTexture(title, "#ffffff", bg)} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.72, 0.004]}>
        <planeGeometry args={[W * 0.9, (W * 0.9) / 8]} />
        <meshStandardMaterial map={signTexture("DAFTAR SEKARANG", "#ffffff", bg)} />
      </mesh>
      <mesh position={[0, 0.58, 0.004]}>
        <planeGeometry args={[W * 0.7, (W * 0.7) / 8]} />
        <meshStandardMaterial map={signTexture("binus.ac.id", "#f7c948", bg)} />
      </mesh>
    </group>
  );
}

const BROCHURES: [string, string][] = [
  ["Beasiswa BINUS", "#c0392b"],
  ["Global Class", "#0b4f9c"],
  ["Jalur Prestasi", "#0e7490"],
  ["Student Exchange", "#7c3aed"],
  ["Career Center", "#d97706"],
  ["Open House", "#0b4f9c"],
  ["BINUS Festival", "#be123c"],
  ["Riset Mahasiswa", "#15803d"],
  ["Kampus Hijau", "#166534"],
];

/** Rak brosur jaring putih dengan kaki merah dan kantong brosur (foto 18, 21). */
function BrochureRack({ x, z, rot }: { x: number; z: number; rot: number }) {
  const bars: { p: V3; s: V3 }[] = [];
  for (let k = 0; k < 9; k++) bars.push({ p: [-0.36 + k * 0.09, 1.0, 0], s: [0.006, 1.3, 0.006] });
  for (let k = 0; k < 12; k++) bars.push({ p: [0, 0.38 + k * 0.11, 0], s: [0.78, 0.006, 0.006] });
  return (
    <group position={[x, 0, z]} rotation-y={rot}>
      {[-0.42, 0.42].map((dx) => (
        <group key={dx}>
          <mesh position={[dx, 0.85, 0]}>
            <boxGeometry args={[0.03, 1.7, 0.03]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.4} />
          </mesh>
          <mesh position={[dx, 0.02, 0.02]}>
            <boxGeometry args={[0.05, 0.04, 0.5]} />
            <meshStandardMaterial color="#d62f2f" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <Instances limit={bars.length}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#eef0f2" roughness={0.4} metalness={0.3} />
        {bars.map((b, i) => (
          <Instance key={i} position={b.p} scale={b.s} />
        ))}
      </Instances>
      {/* Brosur dalam kantong, tiga baris tiga kolom */}
      {BROCHURES.map(([t, c], i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <group key={t} position={[-0.26 + col * 0.26, 1.42 - row * 0.4, 0.03]} rotation-x={-0.12}>
            <mesh>
              <planeGeometry args={[0.2, 0.27]} />
              <meshStandardMaterial map={posterTexture(t, "#ffffff", c)} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.09, 0.012]}>
              <boxGeometry args={[0.23, 0.1, 0.006]} />
              <meshStandardMaterial color="#e9ecef" roughness={0.3} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Tempat sampah baja bundar dengan tutup gelap. */
function RoundBin({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.18, 0.16, 0.6, 24]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.185, 0.185, 0.04, 24]} />
        <meshStandardMaterial color={DARK} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Keset karet gelap di depan pintu (foto 17). */
function FloorMat({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  return (
    <mesh position={[x, 0.012, z]}>
      <boxGeometry args={[w, 0.012, d]} />
      <meshStandardMaterial color="#34373b" roughness={0.95} />
    </mesh>
  );
}

/** Jam dinding bundar: menghadap +z lokal. */
function WallClock({ p, ry, r = 0.17 }: { p: V3; ry: number; r?: number }) {
  return (
    <group position={p} rotation-y={ry}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[r, r, 0.045, 32]} />
        <meshStandardMaterial color="#1f2124" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.024]}>
        <circleGeometry args={[r * 0.88, 32]} />
        <meshStandardMaterial color="#f6f6f4" roughness={0.6} />
      </mesh>
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return (
          <mesh
            key={k}
            position={[Math.sin(a) * r * 0.76, Math.cos(a) * r * 0.76, 0.028]}
            rotation-z={-a}
          >
            <planeGeometry args={[0.008, k % 3 ? 0.02 : 0.035]} />
            <meshStandardMaterial color="#222" />
          </mesh>
        );
      })}
      <mesh position={[0.025, 0.035, 0.032]} rotation-z={-0.62}>
        <planeGeometry args={[0.012, r * 0.55]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[-0.05, -0.012, 0.034]} rotation-z={1.32}>
        <planeGeometry args={[0.009, r * 0.75]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    </group>
  );
}

const LEAF_SHAPE = (() => {
  const s = new Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.09, 0.18, 0, 0.42);
  s.quadraticCurveTo(-0.09, 0.18, 0, 0);
  return new ShapeGeometry(s, 6);
})();

/** Tanaman pot dalam ruangan: pot putih, daun lonjong mengarah ke luar (foto 47). */
export function PottedPlant({ x, z, h = 0.45 }: { x: number; z: number; h?: number }) {
  const leaves = Array.from({ length: 14 }, (_, k) => ({
    a: (k / 14) * Math.PI * 2 + (k % 2) * 0.2,
    tilt: 0.35 + (k % 3) * 0.25,
    s: 0.85 + (k % 4) * 0.12,
    y: h + 0.02 + (k % 3) * 0.06,
  }));
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.2, 0.15, h, 24]} />
        <meshStandardMaterial color="#eeeeea" roughness={0.35} />
      </mesh>
      <mesh position={[0, h - 0.02, 0]}>
        <cylinderGeometry args={[0.185, 0.185, 0.02, 24]} />
        <meshStandardMaterial color="#3b2a1e" roughness={0.95} />
      </mesh>
      {leaves.map((l, i) => (
        <group key={i} position={[0, l.y, 0]} rotation-y={l.a}>
          <mesh geometry={LEAF_SHAPE} rotation-x={-l.tilt} scale={l.s}>
            <meshStandardMaterial color="#3f7d3a" roughness={0.6} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Laptop terbuka; pemakai duduk di +z lokal. */
function Laptop({ p, ry, text }: { p: V3; ry: number; text: string }) {
  const tex = screenTexture(text, "#ffffff", "#0b4f9c");
  return (
    <group position={p} rotation-y={ry}>
      <mesh position={[0, 0.008, 0]}>
        <boxGeometry args={[0.32, 0.016, 0.22]} />
        <meshStandardMaterial color="#b9bdc3" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.0165, 0.02]}>
        <planeGeometry args={[0.28, 0.1]} />
        <meshStandardMaterial color="#2b2d31" roughness={0.6} />
      </mesh>
      <group position={[0, 0.016, -0.11]} rotation-x={-0.28}>
        <mesh position={[0, 0.105, -0.004]}>
          <boxGeometry args={[0.32, 0.21, 0.008]} />
          <meshStandardMaterial color="#b9bdc3" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.108, 0.0005]}>
          <planeGeometry args={[0.29, 0.165]} />
          <meshStandardMaterial
            map={tex}
            emissiveMap={tex}
            color="#111111"
            emissive="#ffffff"
            emissiveIntensity={0.7}
          />
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ lobi
export function LobbyExtras() {
  const r = LOBBY.rect;
  return (
    <group>
      <HangingSign
        p={[0, 3.7, -1.6]}
        w={3.3}
        top={6}
        front={["LIFT ↑", "KELAS ↑", "PERPUSTAKAAN ↑"]}
        back={["LOBI UTAMA ↑", "DROP-OFF ↑"]}
      />
      <HangingSign
        p={[r.x1 - 2.2, 3.4, (LOBBY.doors.east[0] + LOBBY.doors.east[1]) / 2]}
        ry={-Math.PI / 2}
        w={2.4}
        top={5.2}
        front={["TAMAN →", "KORIDOR BERATAP →"]}
        back={["← LOBI UTAMA"]}
      />
      <HangingSign
        p={[r.x0 + 2.2, 3.4, (LOBBY.doors.west[0] + LOBBY.doors.west[1]) / 2]}
        ry={Math.PI / 2}
        w={1.4}
        top={5.2}
        front={["← ATRIUM"]}
        back={["LOBI UTAMA →"]}
      />
      {LOBBY.banners.map((b, i) => (
        <RollUpBanner
          key={`${b.x}:${b.z}`}
          x={b.x}
          z={b.z}
          ry={i === 0 ? 0.25 : -0.5}
          title={i === 0 ? "Pendaftaran Mahasiswa Baru 2027" : "BINUS Global Class"}
          bg={i === 0 ? "#0b4f9c" : "#d9662a"}
        />
      ))}
      {LOBBY.racks.map((b) => (
        <BrochureRack key={`${b.x}:${b.z}`} x={b.x} z={b.z} rot={b.rot} />
      ))}
      {LOBBY.bins.map((b) => (
        <RoundBin key={`${b.x}:${b.z}`} x={b.x} z={b.z} />
      ))}
      <FloorMat x={0} z={r.z1 - 0.8} w={3.2} d={1.2} />
      <FloorMat x={r.x1 - 0.75} z={8} w={1.2} d={1.8} />
      <FloorMat x={r.x0 + 0.75} z={9.5} w={1.2} d={1.8} />
    </group>
  );
}

// ------------------------------------------------------------------ lift lobby
const LIFT_WRAPS: { side: -1 | 1; z: number; title: string; bg: string }[] = [
  { side: 1, z: LIFT.doorsZ[0], title: "Go Global with BINUS", bg: "#0b4f9c" },
  { side: -1, z: LIFT.doorsZ[1], title: "Kampus Berkelanjutan", bg: "#127a5a" },
  { side: 1, z: LIFT.doorsZ[2], title: "Tech Week 2027", bg: "#d9662a" },
];

/** Stiker poster di pintu lift (foto 16), dengan garis belah pintu. */
export function LiftExtras() {
  return (
    <group>
      {LIFT_WRAPS.map((w) => {
        const x = w.side * (LIFT.rect.x1 - 0.075 - 0.04 - 0.008);
        return (
          <group
            key={`${w.side}:${w.z}`}
            position={[x, 1.3, w.z]}
            rotation-y={-w.side * (Math.PI / 2)}
          >
            <mesh>
              <planeGeometry args={[1.26, 1.68]} />
              <meshStandardMaterial
                map={posterTexture(w.title, "#ffffff", w.bg)}
                roughness={0.45}
              />
            </mesh>
            <mesh position={[0, 0, 0.004]}>
              <planeGeometry args={[0.006, 1.68]} />
              <meshStandardMaterial color="#1b1d20" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ------------------------------------------------------------------ koridor
export function CorridorExtras() {
  const r = CORRIDOR.rect;
  const H = CORRIDOR.height;
  const cz = (r.z0 + r.z1) / 2;
  const north = r.z0 + 0.075; // muka dinding utara di sisi koridor
  const south = r.z1 - 0.075;
  const papers: [number, number, string, string][] = [
    [-0.38, 0.18, "Jadwal Ujian", "#ffffff"],
    [-0.05, 0.2, "Lomba Esai", "#fef3c7"],
    [0.32, 0.14, "UKM Fotografi", "#e0f2fe"],
    [-0.25, -0.2, "Lowongan Asisten", "#ffffff"],
    [0.15, -0.18, "Seminar AI", "#fce7f3"],
  ];
  const grilles = [-9, -3, 3, 9, 15];
  return (
    <group>
      <HangingSign
        p={[0, 2.62, cz]}
        w={3.6}
        top={H}
        front={["← KELAS", "INTL RELATIONS ↑", "PERPUSTAKAAN →"]}
        back={["← PERPUSTAKAAN", "LIFT ↑", "KELAS →"]}
      />
      {/* Kusen pintu kelas gelap dan daun pintu kayu terbuka ke dalam kelas */}
      {[CLASSROOM.door.from - 0.04, CLASSROOM.door.to + 0.04].map((x) => (
        <mesh key={x} position={[x, 1.27, r.z0]}>
          <boxGeometry args={[0.08, 2.54, 0.26]} />
          <meshStandardMaterial color={DARK} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[(CLASSROOM.door.from + CLASSROOM.door.to) / 2, 2.55, r.z0]}>
        <boxGeometry args={[2.16, 0.1, 0.26]} />
        <meshStandardMaterial color={DARK} roughness={0.4} />
      </mesh>
      {CORRIDOR.classDoorLeaves.map((x) => (
        <group key={`leaf${x}`} position={[x, 0, -19.6]}>
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[0.045, 2.4, 0.95]} />
            <meshStandardMaterial color="#b98a55" roughness={0.5} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.024, 1.55, 0]} rotation-y={(s * Math.PI) / 2}>
                <planeGeometry args={[0.14, 0.8]} />
                <meshStandardMaterial color="#20262c" roughness={0.08} metalness={0.4} />
              </mesh>
              <mesh position={[s * 0.05, 1.05, -0.38]}>
                <boxGeometry args={[0.02, 0.025, 0.14]} />
                <meshStandardMaterial {...STEEL} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* Papan nama ruangan di samping pintu */}
      <group position={[CLASSROOM.door.to + 0.45, 1.6, north + 0.012]}>
        <mesh>
          <boxGeometry args={[0.46, 0.17, 0.02]} />
          <meshStandardMaterial color="#0b4f9c" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.035, 0.011]}>
          <planeGeometry args={[0.42, 0.0525]} />
          <meshStandardMaterial map={signTexture("R. 0512", "#ffffff", "#0b4f9c")} />
        </mesh>
        <mesh position={[0, -0.035, 0.011]}>
          <planeGeometry args={[0.42, 0.0525]} />
          <meshStandardMaterial map={signTexture("Ruang Kelas", "#cfe0f5", "#0b4f9c")} />
        </mesh>
      </group>
      {/* Papan gabus dengan pengumuman (foto 20) */}
      <group position={[-14.2, 1.5, north + 0.012]}>
        <mesh>
          <boxGeometry args={[1.25, 0.92, 0.024]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh position={[0, 0, 0.0125]}>
          <planeGeometry args={[1.19, 0.86]} />
          <meshStandardMaterial color="#b58a5a" roughness={0.95} />
        </mesh>
        {papers.map(([x, y, t, bg]) => (
          <group key={t} position={[x, y, 0.017]} rotation-z={(x * 0.2) % 0.06}>
            <mesh>
              <planeGeometry args={[0.24, 0.32]} />
              <meshStandardMaterial map={posterTexture(t, "#1f2d4d", bg)} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.14, 0.004]}>
              <sphereGeometry args={[0.009, 8, 6]} />
              <meshStandardMaterial color="#d62f2f" roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Alarm kebakaran: titik panggil manual dan bel merah di dinding selatan */}
      <group position={[9.4, 0, south]} rotation-y={Math.PI}>
        <mesh position={[0, 1.4, 0.02]}>
          <boxGeometry args={[0.12, 0.12, 0.04]} />
          <meshStandardMaterial color="#c62828" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.4, 0.041]}>
          <planeGeometry args={[0.07, 0.07]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.35, 0.035]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.08, 0.08, 0.07, 24]} />
          <meshStandardMaterial color="#d32f2f" roughness={0.35} metalness={0.2} />
        </mesh>
      </group>
      <WallClock p={[r.x0 + 0.1, 2.45, cz]} ry={Math.PI / 2} />
      {/* Kisi AC persegi dan kamera CCTV di plafon */}
      <Instances limit={grilles.length}>
        <boxGeometry args={[0.55, 0.012, 0.55]} />
        <meshStandardMaterial color="#d9dbde" roughness={0.6} />
        {grilles.map((x) => (
          <Instance key={x} position={[x, H - 0.006, cz - 0.75]} />
        ))}
      </Instances>
      <Instances limit={grilles.length}>
        <boxGeometry args={[0.42, 0.006, 0.42]} />
        <meshStandardMaterial color="#5d636b" roughness={0.7} />
        {grilles.map((x) => (
          <Instance key={x} position={[x, H - 0.015, cz - 0.75]} />
        ))}
      </Instances>
      {[r.x0 + 0.7, r.x1 - 0.7].map((x) => (
        <mesh key={x} position={[x, H, cz + 0.75]} rotation-x={Math.PI}>
          <sphereGeometry args={[0.075, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#25282c" roughness={0.15} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ kelas
const LAPTOPS: { t: number; dx: number; dz: number; ry: number; text: string }[] = [
  { t: 0, dx: -0.6, dz: 0.38, ry: 0, text: "Presentasi Kelompok" },
  { t: 0, dx: 0.55, dz: -0.36, ry: Math.PI, text: "Algoritma" },
  { t: 1, dx: 0.1, dz: 0.4, ry: 0.1, text: "Desain UI" },
  { t: 2, dx: -0.2, dz: -0.38, ry: Math.PI, text: "Basis Data" },
  { t: 3, dx: 0.6, dz: 0.36, ry: -0.08, text: "Laporan Proyek" },
];
const NOTEBOOKS: { t: number; dx: number; dz: number; c: string }[] = [
  { t: 0, dx: 0.1, dz: 0.3, c: "#1e3a8a" },
  { t: 1, dx: -0.6, dz: -0.3, c: "#be123c" },
  { t: 1, dx: 0.7, dz: 0.28, c: "#f59e0b" },
  { t: 2, dx: 0.55, dz: 0.32, c: "#15803d" },
  { t: 3, dx: -0.5, dz: -0.3, c: "#7c3aed" },
  { t: 3, dx: -0.1, dz: 0.34, c: "#0e7490" },
];
const BOTTLES: { t: number; dx: number; dz: number; c: string }[] = [
  { t: 0, dx: -0.2, dz: -0.2, c: "#0ea5e9" },
  { t: 1, dx: 0.45, dz: -0.15, c: "#f1f5f9" },
  { t: 2, dx: -0.75, dz: 0.15, c: "#22c55e" },
  { t: 3, dx: 0.2, dz: -0.25, c: "#ef4444" },
];
const TABLE_TOP = 0.774;

export function ClassroomExtras() {
  const r = CLASSROOM.rect;
  const T = CLASSROOM.tables;
  return (
    <group>
      {LAPTOPS.map((l, i) => (
        <Laptop
          key={`lp${i}`}
          p={[T[l.t]!.x + l.dx, TABLE_TOP, T[l.t]!.z + l.dz]}
          ry={l.ry}
          text={l.text}
        />
      ))}
      {NOTEBOOKS.map((n, i) => (
        <group
          key={`nb${i}`}
          position={[T[n.t]!.x + n.dx, TABLE_TOP, T[n.t]!.z + n.dz]}
          rotation-y={i * 0.7}
        >
          <mesh position={[0, 0.006, 0]}>
            <boxGeometry args={[0.21, 0.012, 0.28]} />
            <meshStandardMaterial color={n.c} roughness={0.7} />
          </mesh>
          <mesh position={[0.06, 0.016, 0]} rotation-z={Math.PI / 2} rotation-y={0.4}>
            <cylinderGeometry args={[0.005, 0.005, 0.14, 6]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {BOTTLES.map((b, i) => (
        <group key={`bt${i}`} position={[T[b.t]!.x + b.dx, TABLE_TOP, T[b.t]!.z + b.dz]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.2, 16]} />
            <meshStandardMaterial color={b.c} roughness={0.3} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.215, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.03, 12]} />
            <meshStandardMaterial color="#1f2124" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Jam dinding di dinding belakang dan tempat sampah di dekat pintu */}
      <WallClock p={[-7.6, 2.0, r.z1 - 0.1]} ry={Math.PI} />
      <group position={[-9.4, 0, -19.55]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.16, 0.14, 0.6, 20]} />
          <meshStandardMaterial color="#e9ecef" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <torusGeometry args={[0.155, 0.012, 6, 20]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.4} />
        </mesh>
      </group>
      {/* Saklar lampu di samping pintu */}
      {[0, 0.13].map((dx) => (
        <mesh key={dx} position={[-9.75 + dx, 1.3, r.z1 - 0.085]}>
          <boxGeometry args={[0.085, 0.12, 0.012]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ perpustakaan
export function LibraryExtras() {
  const r = LIBRARY.rect;
  const bd = LIBRARY.bookDrop;
  return (
    <group>
      {/* Tulisan BINUS LIBRARY di dinding timur di atas meja sirkulasi (foto 47) */}
      <group position={[r.x1 - 0.09, 0, LIBRARY.circulation.z]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 2.72, 0]}>
          <planeGeometry args={[3.4, 0.425]} />
          <meshStandardMaterial map={signTexture("BINUS", "#1f2d4d")} transparent roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.34, 0]}>
          <planeGeometry args={[3.4, 0.425]} />
          <meshStandardMaterial
            map={signTexture("LIBRARY", "#e08a1e")}
            transparent
            roughness={0.4}
          />
        </mesh>
      </group>
      <HangingSign
        p={[13.2, 2.75, -25.6]}
        ry={Math.PI / 2}
        w={1.8}
        top={LIBRARY.height}
        front={["AREA BACA TENANG"]}
        back={["AREA BACA TENANG"]}
      />
      {LIBRARY.plants.map((p) => (
        <PottedPlant key={`${p.x}:${p.z}`} x={p.x} z={p.z} />
      ))}
      {/* Kotak pengembalian buku */}
      <group position={[bd.x, 0, bd.z]} rotation-y={Math.PI}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.5, 1.0, 0.4]} />
          <meshStandardMaterial color="#2b4c7e" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.86, 0.202]}>
          <boxGeometry args={[0.36, 0.035, 0.01]} />
          <meshStandardMaterial color="#111317" />
        </mesh>
        <mesh position={[0, 0.66, 0.201]}>
          <planeGeometry args={[0.42, 0.0525]} />
          <meshStandardMaterial map={signTexture("BOOK DROP", "#ffffff", "#2b4c7e")} />
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ luar
/** Papan berkaki tiga "No Smoking No Vaping" (foto 17, 35). */
export function OutdoorExtras() {
  return (
    <group>
      {WALKWAY.signs.map((s, i) => (
        <group
          key={`${s.x}:${s.z}`}
          position={[s.x, 0, s.z]}
          rotation-y={i ? 0.3 : -Math.PI / 2 + 0.3}
        >
          {[0, 1, 2].map((k) => {
            const a = (k / 3) * Math.PI * 2;
            return (
              <mesh
                key={k}
                position={[Math.sin(a) * 0.15, 0.32, Math.cos(a) * 0.15 - 0.03]}
                rotation-x={Math.cos(a) * 0.42}
                rotation-z={-Math.sin(a) * 0.42}
              >
                <cylinderGeometry args={[0.008, 0.008, 0.7, 6]} />
                <meshStandardMaterial color="#1f2124" metalness={0.4} roughness={0.4} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.95, -0.03]}>
            <cylinderGeometry args={[0.01, 0.01, 1.3, 6]} />
            <meshStandardMaterial color="#1f2124" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.3, 0]}>
            <boxGeometry args={[0.5, 0.67, 0.012]} />
            <meshStandardMaterial color="#1aa3a3" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.3, 0.0065]}>
            <planeGeometry args={[0.48, 0.64]} />
            <meshStandardMaterial
              map={posterTexture("No Smoking No Vaping", "#ffffff", "#1aa3a3")}
              roughness={0.5}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ atrium
/** Atrium (foto 56): tempat sampah di pilar, kotak APAR, kisi AC, petunjuk arah ke lobi. */
export function AtriumExtras() {
  const H = ATRIUM.height;
  const grilles: [number, number][] = [
    [-19, -1.9],
    [-19, 11.9],
    [-25.9, 5],
    [-12.2, 3],
  ];
  return (
    <group>
      <RoundBin x={-25.2} z={-1.3} />
      <RoundBin x={-12.85} z={11.15} />
      <group position={[ATRIUM.rect.x0 + 0.19, 0, 3]} rotation-y={Math.PI / 2}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.75, 0.95, 0.18]} />
          <meshStandardMaterial color="#c62828" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.52, 0.098]}>
          <planeGeometry args={[0.6, 0.075]} />
          <meshStandardMaterial
            map={signTexture("HYDRANT", "#ffffff", "#c62828")}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0, 1.15, 0.098]}>
          <planeGeometry args={[0.6, 0.5]} />
          <meshStandardMaterial color="#9bb5c4" roughness={0.1} metalness={0.2} />
        </mesh>
      </group>
      {grilles.map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, H - 0.01, z]}>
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
      <HangingSign
        p={[-12.1, 2.75, 9.5]}
        ry={-Math.PI / 2}
        w={1.6}
        top={H}
        front={["LOBI UTAMA ↑"]}
        back={["ATRIUM ↑"]}
      />
    </group>
  );
}
