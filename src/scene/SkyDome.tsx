"use client";

import { useMemo } from "react";
import { BackSide, Color, Float32BufferAttribute, SphereGeometry } from "three";

/** Warna langit di cakrawala, sama dengan kabut supaya batas tanah tidak terlihat. */
export const HORIZON = "#d6e2ec";
const ZENITH = "#3f7fc4";
const RADIUS = 500;

/** Kubah langit siang: biru di atas, memudar ke warna kabut di cakrawala. */
export function SkyDome({ position }: { position: readonly [number, number, number] }) {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(RADIUS, 32, 48);
    const pos = g.getAttribute("position");
    const horizon = new Color(HORIZON);
    const zenith = new Color(ZENITH);
    const c = new Color();
    const colors: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const up = Math.max(0, pos.getY(i) / RADIUS);
      c.lerpColors(horizon, zenith, Math.pow(up, 0.6));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return g;
  }, []);
  return (
    <mesh geometry={geometry} position={[position[0], position[1], position[2]]} renderOrder={-1}>
      <meshBasicMaterial vertexColors side={BackSide} fog={false} depthWrite={false} />
    </mesh>
  );
}
