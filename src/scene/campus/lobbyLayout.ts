/**
 * Ukuran lobby placeholder, dipakai bersama oleh tampilan 3D dan tabrakan
 * sederhana. Satuan meter. Diganti oleh data kampus placeholder 5 zona nanti.
 */
export const LOBBY = {
  /** Setengah lebar ruangan (lantai 20 x 20 m, dinding di +-10). */
  halfSize: 10,
  wallThickness: 0.2,
  desk: { x: 0, z: -6, width: 4, depth: 1 },
  pillars: [
    { x: -5, z: -3, radius: 0.35 },
    { x: 5, z: -3, radius: 0.35 },
  ],
} as const;
