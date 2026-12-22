import { BOXES, CIRCLES, WALKABLE, type Circle } from "@/scene/campus/layout";

/**
 * Jarak aman tambahan dari tepi area jalan. Tepi area berimpit dengan sumbu
 * dinding (tebal ~15 cm), jadi tanpa ini badan dan kamera masuk ~7 cm ke dalam
 * dinding. Tumpang tindih area di pintu harus >= 2 x (r + WALL_GAP).
 */
const WALL_GAP = 0.08;

/** Titik (dengan jari-jari badan r) berada di dalam salah satu area yang boleh diinjak. */
function walkable(x: number, z: number, r: number) {
  const m = r + WALL_GAP;
  return WALKABLE.some(
    ({ rect }) => x >= rect.x0 + m && x <= rect.x1 - m && z >= rect.z0 + m && z <= rect.z1 - m,
  );
}

/** Rintangan yang datang dan pergi (karakter Ariya), di luar denah tetap. */
let moving: readonly Circle[] = [];
export function setMovingObstacle(circle: Circle | null) {
  moving = circle ? [circle] : [];
}

/** Dorong keluar dari furnitur (kotak dan lingkaran). */
function pushOut(x: number, z: number, r: number) {
  for (const b of BOXES) {
    const hx = b.w / 2 + r;
    const hz = b.d / 2 + r;
    const dx = x - b.x;
    const dz = z - b.z;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) x = b.x + Math.sign(dx || 1) * hx;
      else z = b.z + Math.sign(dz || 1) * hz;
    }
  }
  for (const c of moving.length ? [...CIRCLES, ...moving] : CIRCLES) {
    const px = x - c.x;
    const pz = z - c.z;
    const min = c.r + r;
    const dist = Math.hypot(px, pz);
    if (dist < min) {
      const k = dist === 0 ? 1 : dist;
      x = c.x + (px / k) * min;
      z = c.z + (pz / k) * min;
    }
  }
  return { x, z };
}

/**
 * Tabrakan sederhana: pemain hanya bisa berdiri di area denah (ruangan, koridor,
 * pintu) dan didorong keluar dari furnitur. Bila langkah menabrak dinding,
 * coba geser sepanjang dinding (sumbu X saja atau Z saja).
 */
export function resolveCollision(
  fromX: number,
  fromZ: number,
  x: number,
  z: number,
  r: number,
): { x: number; z: number } {
  const candidates = [
    { x, z },
    { x, z: fromZ },
    { x: fromX, z },
  ];
  for (const c of candidates) {
    const p = pushOut(c.x, c.z, r);
    if (walkable(p.x, p.z, r)) return p;
  }
  return { x: fromX, z: fromZ };
}
