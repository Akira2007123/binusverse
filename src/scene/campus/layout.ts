import type { ZoneId } from "@/content/zones";

/**
 * Denah kampus 3D sementara, disusun dari foto referensi di
 * docs/referensi-ruangan. Satuan meter, sumbu Y ke atas, utara = -Z.
 * Dipakai bersama oleh tampilan 3D, tabrakan, dan deteksi zona.
 *
 *            [Kelas]                     [Perpustakaan]
 *               |                              |
 *   ==========  Koridor poster  =========================
 *                       |
 *                  Lift lobby
 *                       |
 *                 Lobi utama  ||kaca|| (taman, menyusul)
 *                       |
 *                 (drop-off, menyusul)
 */

export type Rect = { x0: number; x1: number; z0: number; z1: number };

/** Area yang boleh diinjak, beserta zonanya. Persegi saling tumpang tindih di pintu. */
export const WALKABLE: { rect: Rect; zone: ZoneId }[] = [
  { rect: { x0: -10, x1: 10, z0: -4, z1: 12 }, zone: "lobby" },
  { rect: { x0: -2, x1: 2, z0: -16.8, z1: -3.2 }, zone: "koridor" },
  { rect: { x0: -16, x1: 18, z0: -19, z1: -16 }, zone: "koridor" },
  // Pintu kelas dan perpustakaan
  { rect: { x0: -12, x1: -10, z0: -20, z1: -18 }, zone: "koridor" },
  { rect: { x0: 10, x1: 12, z0: -20, z1: -18 }, zone: "koridor" },
  { rect: { x0: -16, x1: -6, z0: -29, z1: -19.2 }, zone: "kelas" },
  { rect: { x0: 6, x1: 18, z0: -31, z1: -19.2 }, zone: "perpustakaan" },
];

/** Posisi awal pemain: dekat pintu masuk lobi, menghadap utara. */
export const SPAWN = { x: 0, z: 9.5 };

export type Box = { x: number; z: number; w: number; d: number };
export type Circle = { x: number; z: number; r: number };

/** Lobi utama (foto 18, 21, 22): pilar putih, granit bergaris, sofa hitam. */
export const LOBBY = {
  rect: { x0: -10, x1: 10, z0: -4, z1: 12 },
  height: 6,
  pillars: [
    { x: -5, z: 0 },
    { x: 5, z: 0 },
    { x: -5, z: 6 },
    { x: 5, z: 6 },
  ],
  pillarSize: 1.1,
  sofas: [
    { x: -7.6, z: 2.5, w: 2.2, d: 0.9, rot: Math.PI / 2 },
    { x: -7.6, z: 5.5, w: 2.2, d: 0.9, rot: Math.PI / 2 },
    { x: 7.4, z: 3, w: 2.2, d: 0.9, rot: -Math.PI / 2 },
    { x: 2.7, z: 3, w: 2.2, d: 0.9, rot: 0 },
    { x: -2.7, z: 3, w: 2.2, d: 0.9, rot: 0 },
  ],
  banners: [
    { x: -3, z: -2.6 },
    { x: 3.4, z: 8.6 },
  ],
} as const;

/** Lift lobby (foto 16, 24): dinding marmer, pintu lift baja, layar info. */
export const LIFT = {
  rect: { x0: -2, x1: 2, z0: -16, z1: -4 },
  height: 3.4,
  doorsZ: [-7, -10, -13],
} as const;

/** Koridor poster (foto 20, 19, 15): dinding putih, poster, lantai keramik krem. */
export const CORRIDOR = {
  rect: { x0: -16, x1: 18, z0: -19, z1: -16 },
  height: 3.2,
  lockers: [-5, -3.8, 2.6, 3.8],
} as const;

/** Ruang kelas kolaboratif (foto 03, 14, 05): meja putih, kursi warna-warni. */
export const CLASSROOM = {
  rect: { x0: -16, x1: -6, z0: -29, z1: -19 },
  height: 3.2,
  door: { from: -12, to: -10 },
  tables: [
    { x: -13.2, z: -22.6 },
    { x: -8.8, z: -22.6 },
    { x: -13.2, z: -26.2 },
    { x: -8.8, z: -26.2 },
  ],
} as const;

/** Perpustakaan & learning space (foto 08, 13, 09, 10). */
export const LIBRARY = {
  rect: { x0: 6, x1: 18, z0: -31, z1: -19 },
  height: 3.4,
  door: { from: 10, to: 12 },
  shelves: [
    { x: 8.2, z: -26, len: 5 },
    { x: 10.2, z: -26, len: 5 },
  ],
  desks: [{ x: 14, z: -22.2, w: 5, d: 1 }],
  booths: { x: 17.2, z0: -30, count: 5, pitch: 1.2 },
  round: { x: 13.2, z: -27.2, r: 1.1 },
} as const;

const shelfDepth = 0.5;

/** Rintangan kotak (dihitung dari data ruangan di atas). */
export const BOXES: Box[] = [
  ...LOBBY.pillars.map((p) => ({ x: p.x, z: p.z, w: LOBBY.pillarSize, d: LOBBY.pillarSize })),
  ...LOBBY.sofas.map((s) =>
    Math.abs(Math.sin(s.rot)) > 0.5
      ? { x: s.x, z: s.z, w: s.d, d: s.w }
      : { x: s.x, z: s.z, w: s.w, d: s.d },
  ),
  ...LOBBY.banners.map((b) => ({ x: b.x, z: b.z, w: 0.7, d: 0.4 })),
  ...CORRIDOR.lockers.map((x) => ({ x, z: CORRIDOR.rect.z0 + 0.3, w: 1.1, d: 0.45 })),
  ...CLASSROOM.tables.map((t) => ({ x: t.x, z: t.z, w: 2.6, d: 1.9 })),
  ...LIBRARY.shelves.map((s) => ({ x: s.x, z: s.z, w: shelfDepth, d: s.len })),
  ...LIBRARY.desks.map((d) => ({ x: d.x, z: d.z, w: d.w, d: d.d + 0.9 })),
  {
    x: LIBRARY.booths.x,
    z: LIBRARY.booths.z0 + ((LIBRARY.booths.count - 1) * LIBRARY.booths.pitch) / 2,
    w: 1.2,
    d: LIBRARY.booths.count * LIBRARY.booths.pitch,
  },
];

export const CIRCLES: Circle[] = [{ ...LIBRARY.round, r: LIBRARY.round.r + 0.5 }];

export function zoneAt(x: number, z: number): ZoneId | null {
  // Ruangan dulu (lebih spesifik), lalu koridor dan pintu.
  for (const zone of ["kelas", "perpustakaan", "lobby", "koridor"] as const) {
    for (const w of WALKABLE) {
      if (w.zone !== zone) continue;
      const r = w.rect;
      if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return zone;
    }
  }
  return null;
}
