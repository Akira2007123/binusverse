"use client";

import { Instance, Instances } from "@react-three/drei";
import { BoxGeometry, CylinderGeometry, Euler } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Kursi: posisi, arah (rot 0 = duduk menghadap utara / -z), warna jok. */
export type ChairSpec = { x: number; z: number; rot: number; color: string };

const TASK_SEAT = new RoundedBoxGeometry(0.48, 0.09, 0.46, 3, 0.04);
const TASK_BACK = new RoundedBoxGeometry(0.44, 0.44, 0.07, 3, 0.035);
const TASK_COL = new CylinderGeometry(0.025, 0.025, 0.3, 10);
const TASK_SPOKE = new BoxGeometry(0.3, 0.03, 0.045);
const TASK_WHEEL = new CylinderGeometry(0.028, 0.028, 0.03, 10);

/**
 * Kursi kerja beroda (foto 03, 14): jok dan sandaran berwarna, tiang gas,
 * kaki bintang lima hitam dengan roda. Semua instance, beberapa draw call.
 */
export function TaskChairs({ items }: { items: ChairSpec[] }) {
  const at = (c: ChairSpec, ox: number, oz: number): [number, number] => [
    c.x + ox * Math.cos(c.rot) + oz * Math.sin(c.rot),
    c.z - ox * Math.sin(c.rot) + oz * Math.cos(c.rot),
  ];
  const spokes = items.flatMap((c, i) =>
    [0, 1, 2, 3, 4].map((k) => {
      const a = c.rot + i * 0.4 + (k / 5) * Math.PI * 2;
      return { x: c.x + Math.cos(a) * 0.15, z: c.z - Math.sin(a) * 0.15, a };
    }),
  );
  return (
    <group>
      <Instances limit={items.length} geometry={TASK_SEAT}>
        <meshStandardMaterial roughness={0.75} />
        {items.map((c, i) => (
          <Instance key={i} position={[c.x, 0.47, c.z]} rotation-y={c.rot} color={c.color} />
        ))}
      </Instances>
      <Instances limit={items.length} geometry={TASK_BACK}>
        <meshStandardMaterial roughness={0.75} />
        {items.map((c, i) => {
          const [x, z] = at(c, 0, 0.25);
          return (
            <Instance
              key={i}
              position={[x, 0.84, z]}
              rotation={new Euler(-0.12, c.rot, 0, "YXZ")}
              color={c.color}
            />
          );
        })}
      </Instances>
      {/* Tiang penyangga sandaran dari belakang jok */}
      <Instances limit={items.length}>
        <boxGeometry args={[0.06, 0.34, 0.025]} />
        <meshStandardMaterial color="#1f2124" roughness={0.5} />
        {items.map((c, i) => {
          const [x, z] = at(c, 0, 0.27);
          return (
            <Instance
              key={i}
              position={[x, 0.62, z]}
              rotation={new Euler(-0.12, c.rot, 0, "YXZ")}
            />
          );
        })}
      </Instances>
      <Instances limit={items.length} geometry={TASK_COL}>
        <meshStandardMaterial color="#2b2e33" metalness={0.5} roughness={0.35} />
        {items.map((c, i) => (
          <Instance key={i} position={[c.x, 0.27, c.z]} />
        ))}
      </Instances>
      <Instances limit={spokes.length} geometry={TASK_SPOKE}>
        <meshStandardMaterial color="#1f2124" roughness={0.5} />
        {spokes.map((s, i) => (
          <Instance key={i} position={[s.x, 0.09, s.z]} rotation-y={s.a} />
        ))}
      </Instances>
      <Instances limit={spokes.length} geometry={TASK_WHEEL}>
        <meshStandardMaterial color="#141518" roughness={0.5} />
        {spokes.map((s, i) => (
          <Instance
            key={i}
            position={[s.x + Math.cos(s.a) * 0.15, 0.03, s.z - Math.sin(s.a) * 0.15]}
            rotation-x={Math.PI / 2}
          />
        ))}
      </Instances>
    </group>
  );
}
