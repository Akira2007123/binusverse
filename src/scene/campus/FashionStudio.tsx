"use client";

import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import { FASHION } from "./layout";
import { boldSignTexture } from "./textures";

/**
 * Isi Studio Fashion (foto 58-60). Lantai, plafon, dan dinding kacanya dibuat
 * Room di CampusModel; di sini meja mesin jahit industri bersarung, kursi
 * hitam, meja potong berdaun kaca, lemari laci kecil, manekin jahit, kolom
 * putih, lampu downlight, dan tulisan FASHION merah muda di kaca depan.
 */

const R = FASHION.rect;
const TOP = 0.76;
/** Mesin yang tidak bersarung (terlihat badan krem dan rodanya). */
const OPEN = new Set([4, 9, 13]);
const STEEL = { color: "#9ea4ab", metalness: 0.6, roughness: 0.35 } as const;

// 4 x 4 downlight besar dan terang: studio di foto sangat terang, dan bake
// pertama dengan 9 lampu kecil (intensitas 1,6 di plafon 6,6 m) gelap sekali.
const LAMPS = [-26.5, -23.5, -20.6, -17.7].flatMap((x) =>
  [-29.4, -26.5, -23.6, -20.8].map((z) => ({ x, z })),
);

export function FashionStudio() {
  const sign = useMemo(() => boldSignTexture("FASHION", "#e0399b"), []);
  const m = FASHION.machines;
  const covered = m.filter((_, i) => !OPEN.has(i));
  const open = m.filter((_, i) => OPEN.has(i));
  const legs = m.flatMap((t) =>
    [-0.5, 0.5].flatMap((dx) => [-0.22, 0.22].map((dz) => ({ x: t.x + dx, z: t.z + dz }))),
  );
  const chairs = m.map((t) => ({ x: t.x + 0.05, z: t.z + 0.62 }));
  const chairLegs = chairs.flatMap((c) =>
    [-0.18, 0.18].flatMap((dx) => [-0.17, 0.17].map((dz) => ({ x: c.x + dx, z: c.z + dz }))),
  );
  const D = FASHION.drawers;
  const drawerFronts = Array.from({ length: 7 }, (_, row) =>
    Array.from({ length: 8 }, (_, col) => ({
      y: 0.14 + row * 0.165,
      z: D.z - D.len / 2 + 0.15 + col * ((D.len - 0.3) / 7),
    })),
  ).flat();

  return (
    <group>
      {/* Tulisan FASHION merah muda tebal di kaca depan, dibaca dari koridor (foto 59) */}
      <mesh position={[(R.x0 + R.x1) / 2 - 0.8, 1.8, R.z1 + 0.085]}>
        <planeGeometry args={[2.6, 0.65]} />
        <meshStandardMaterial map={sign} transparent roughness={0.4} />
      </mesh>

      {/* Kolom putih di depan kaca utara */}
      <mesh position={[FASHION.column.x, FASHION.height / 2, FASHION.column.z]}>
        <boxGeometry args={[0.55, FASHION.height, 0.55]} />
        <meshStandardMaterial color="#f4f4f2" roughness={0.6} />
      </mesh>

      {/* Downlight di plafon putih tinggi */}
      <Instances limit={LAMPS.length}>
        <cylinderGeometry args={[0.2, 0.2, 0.02, 24]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={16} />
        {LAMPS.map((l) => (
          <Instance key={`${l.x}:${l.z}`} position={[l.x, FASHION.height - 0.012, l.z]} />
        ))}
      </Instances>

      {/* Meja mesin jahit: daun kayu, rangka baja, motor di bawah meja */}
      <Instances limit={m.length}>
        <boxGeometry args={[1.12, 0.04, 0.56]} />
        <meshStandardMaterial color="#a8794b" roughness={0.5} />
        {m.map((t) => (
          <Instance key={`${t.x}:${t.z}`} position={[t.x, TOP - 0.02, t.z]} />
        ))}
      </Instances>
      <Instances limit={legs.length}>
        <boxGeometry args={[0.035, TOP - 0.04, 0.035]} />
        <meshStandardMaterial {...STEEL} />
        {legs.map((l, i) => (
          <Instance key={i} position={[l.x, (TOP - 0.04) / 2, l.z]} />
        ))}
      </Instances>
      <Instances limit={m.length}>
        <cylinderGeometry args={[0.09, 0.09, 0.2, 14]} />
        <meshStandardMaterial color="#c9c3b5" roughness={0.5} />
        {m.map((t) => (
          <Instance
            key={`${t.x}:${t.z}`}
            position={[t.x + 0.28, TOP - 0.17, t.z]}
            rotation-z={Math.PI / 2}
          />
        ))}
      </Instances>
      {/* Tiang benang di belakang mesin */}
      <Instances limit={m.length * 2}>
        <cylinderGeometry args={[0.008, 0.008, 1, 6]} />
        <meshStandardMaterial {...STEEL} />
        {m.flatMap((t) => [
          <Instance key={`v${t.x}:${t.z}`} position={[t.x - 0.42, TOP + 0.5, t.z - 0.2]} />,
          <Instance
            key={`h${t.x}:${t.z}`}
            position={[t.x - 0.42, TOP + 1.0, t.z - 0.2]}
            rotation-z={Math.PI / 2}
            scale={[1, 0.3, 1]}
          />,
        ])}
      </Instances>
      {/* Sarung mesin abu kebiruan */}
      <Instances limit={covered.length}>
        <sphereGeometry args={[1, 16, 10]} />
        <meshStandardMaterial color="#b4bec8" roughness={0.85} />
        {covered.map((t) => (
          <Instance
            key={`${t.x}:${t.z}`}
            position={[t.x - 0.05, TOP + 0.13, t.z - 0.02]}
            scale={[0.3, 0.17, 0.14]}
          />
        ))}
      </Instances>
      {/* Mesin terbuka: alas, tiang lengan, lengan atas krem */}
      {open.map((t) => (
        <group key={`${t.x}:${t.z}`} position={[t.x - 0.05, TOP, t.z - 0.02]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.46, 0.08, 0.2]} />
            <meshStandardMaterial color="#e6dcc3" roughness={0.4} />
          </mesh>
          <mesh position={[0.17, 0.19, 0]}>
            <boxGeometry args={[0.12, 0.24, 0.15]} />
            <meshStandardMaterial color="#e6dcc3" roughness={0.4} />
          </mesh>
          <mesh position={[0.01, 0.27, 0]}>
            <boxGeometry args={[0.44, 0.09, 0.13]} />
            <meshStandardMaterial color="#e6dcc3" roughness={0.4} />
          </mesh>
          <mesh position={[0.24, 0.24, 0]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.06, 0.06, 0.03, 16]} />
            <meshStandardMaterial color="#3a3d42" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* Kursi hitam berkaki krom */}
      <Instances limit={chairs.length}>
        <boxGeometry args={[0.42, 0.04, 0.4]} />
        <meshStandardMaterial color="#26282c" roughness={0.6} />
        {chairs.map((c, i) => (
          <Instance key={i} position={[c.x, 0.46, c.z]} />
        ))}
      </Instances>
      <Instances limit={chairs.length}>
        <boxGeometry args={[0.42, 0.36, 0.03]} />
        <meshStandardMaterial color="#26282c" roughness={0.6} />
        {chairs.map((c, i) => (
          <Instance key={i} position={[c.x, 0.7, c.z + 0.2]} rotation-x={-0.12} />
        ))}
      </Instances>
      <Instances limit={chairLegs.length}>
        <cylinderGeometry args={[0.011, 0.011, 0.46, 6]} />
        <meshStandardMaterial {...STEEL} />
        {chairLegs.map((l, i) => (
          <Instance key={i} position={[l.x, 0.23, l.z]} />
        ))}
      </Instances>

      {/* Meja potong berdaun kaca, satu dengan kain di atasnya */}
      {FASHION.cutting.map((c, i) => (
        <group key={c.x} position={[c.x, 0, c.z]}>
          <mesh position={[0, 0.84, 0]}>
            <boxGeometry args={[c.w, 0.08, c.d]} />
            <meshStandardMaterial color="#8a6a4a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.895, 0]}>
            <boxGeometry args={[c.w - 0.06, 0.025, c.d - 0.06]} />
            <meshStandardMaterial
              color="#bfe3d6"
              roughness={0.05}
              transparent
              opacity={0.55}
              depthWrite={false}
            />
          </mesh>
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}:${sz}`}
                position={[sx * (c.w / 2 - 0.08), 0.4, sz * (c.d / 2 - 0.08)]}
              >
                <boxGeometry args={[0.06, 0.8, 0.06]} />
                <meshStandardMaterial color="#8a6a4a" roughness={0.5} />
              </mesh>
            )),
          )}
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[c.w - 0.2, 0.03, c.d - 0.2]} />
            <meshStandardMaterial color="#8a6a4a" roughness={0.5} />
          </mesh>
          {i === 0 && (
            <mesh position={[0.3, 0.912, 0.1]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[1.8, 1.0]} />
              <meshStandardMaterial color="#f5cfb2" roughness={0.9} />
            </mesh>
          )}
          {i === 1 && (
            <mesh position={[-0.6, 0.912, -0.2]} rotation-x={-Math.PI / 2} rotation-z={0.3}>
              <planeGeometry args={[0.6, 0.45]} />
              <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}

      {/* Lemari laci kecil abu (foto 58 kiri) */}
      <mesh position={[D.x, 0.62, D.z]}>
        <boxGeometry args={[0.45, 1.24, D.len]} />
        <meshStandardMaterial color="#7d858e" roughness={0.6} />
      </mesh>
      <Instances limit={drawerFronts.length}>
        <boxGeometry args={[0.02, 0.13, 0.26]} />
        <meshStandardMaterial color="#c3ccd4" roughness={0.5} />
        {drawerFronts.map((f, i) => (
          <Instance key={i} position={[D.x - 0.235, f.y, f.z]} />
        ))}
      </Instances>

      {/* Manekin jahit: badan, leher, tiang, kaki tiga */}
      {FASHION.forms.map((f) => (
        <group key={`${f.x}:${f.z}`} position={[f.x, 0, f.z]}>
          <mesh position={[0, 1.27, 0]} scale={[0.17, 0.3, 0.12]}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial color={f.dark ? "#2b2b2e" : "#e6d8bd"} roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.045, 0.06, 0.1, 12]} />
            <meshStandardMaterial color={f.dark ? "#2b2b2e" : "#d9c9aa"} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 1.0, 8]} />
            <meshStandardMaterial color="#6b5440" roughness={0.5} />
          </mesh>
          {[0, 1, 2].map((k) => (
            <mesh
              key={k}
              position={[
                Math.cos((k * 2 * Math.PI) / 3) * 0.14,
                0.04,
                Math.sin((k * 2 * Math.PI) / 3) * 0.14,
              ]}
              rotation-y={(-k * 2 * Math.PI) / 3}
              rotation-z={0.25}
            >
              <boxGeometry args={[0.3, 0.025, 0.03]} />
              <meshStandardMaterial color="#6b5440" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
