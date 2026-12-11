import { LOBBY } from "@/scene/campus/lobbyLayout";

/**
 * Tabrakan sederhana di lobby placeholder: dinding (batas ruangan), meja
 * (kotak) dan pilar (lingkaran). Mengembalikan posisi yang sudah didorong
 * keluar dari rintangan. Collision detail menyusul di Week 3.
 */
export function resolveCollision(x: number, z: number, r: number): { x: number; z: number } {
  const limit = LOBBY.halfSize - LOBBY.wallThickness / 2 - r;
  x = Math.min(limit, Math.max(-limit, x));
  z = Math.min(limit, Math.max(-limit, z));

  // Meja: dorong keluar ke sisi terdekat.
  const d = LOBBY.desk;
  const hx = d.width / 2 + r;
  const hz = d.depth / 2 + r;
  const dx = x - d.x;
  const dz = z - d.z;
  if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
    if (hx - Math.abs(dx) < hz - Math.abs(dz)) x = d.x + Math.sign(dx || 1) * hx;
    else z = d.z + Math.sign(dz || 1) * hz;
  }

  for (const p of LOBBY.pillars) {
    const px = x - p.x;
    const pz = z - p.z;
    const min = p.radius + r;
    const dist = Math.hypot(px, pz);
    if (dist < min) {
      const k = dist === 0 ? 1 : dist;
      x = p.x + (px / k) * min;
      z = p.z + (pz / k) * min;
    }
  }
  return { x, z };
}
