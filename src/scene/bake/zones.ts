import type { Box3 } from "three";

/**
 * Zona bake: tiap zona mendapat satu lightmap (atlas) sendiri. Dipakai saat
 * ekspor (kode) dan saat memuat hasil bake (runtime). Satuan meter.
 */
export const BAKE_ZONES = [
  "hi",
  "fashion",
  "kelas",
  "perpus",
  "koridor",
  "lift",
  "lobi",
  "atrium",
  "beratap",
  "taman",
  "dropoff",
  "aula",
  "plaza",
  "luar",
  "tanah",
] as const;
export type BakeZone = (typeof BAKE_ZONES)[number];

type Area = { zone: BakeZone; x0: number; x1: number; z0: number; z1: number; maxY: number };

const AREAS: Area[] = [
  // Ruang International Relations (Hubungan Internasional); dicek pertama
  // supaya dinding barat/timurnya tidak masuk zona kelas atau perpustakaan.
  { zone: "hi", x0: -5.85, x1: 5.85, z0: -30.6, z1: -19.06, maxY: 5 },
  // Studio Fashion dua lantai; sebelum kelas supaya dinding timurnya ikut di sini.
  { zone: "fashion", x0: -28.3, x1: -16.08, z0: -31.3, z1: -19.1, maxY: 7.2 },
  { zone: "kelas", x0: -16.3, x1: -5.7, z0: -29.3, z1: -19.0, maxY: 4.2 },
  { zone: "perpus", x0: 5.7, x1: 18.3, z0: -31.3, z1: -19.0, maxY: 4.2 },
  // Termasuk kanopi di ujung barat yang menjorok ke taman kecil (foto 61).
  { zone: "koridor", x0: -29.9, x1: 18.3, z0: -19.3, z1: -15.9, maxY: 4.2 },
  { zone: "lift", x0: -2.3, x1: 2.3, z0: -16.1, z1: -3.9, maxY: 4.2 },
  { zone: "lobi", x0: -10.3, x1: 10.3, z0: -4.3, z1: 12.3, maxY: 6.6 },
  { zone: "atrium", x0: -28.6, x1: -10.0, z0: -4.6, z1: 14.6, maxY: 15 },
  { zone: "beratap", x0: 10.0, x1: 14.5, z0: -10.5, z1: 18.5, maxY: 6 },
  // Selasar berpilar di kaki gedung utara (z sampai -12,4) ikut taman supaya
  // lightmap-nya cukup rapat; di atlas luar ia gelap dan kasar.
  { zone: "taman", x0: 14.5, x1: 37, z0: -12.6, z1: 12.6, maxY: 6 },
  { zone: "dropoff", x0: -12, x1: 24, z0: 12.3, z1: 34, maxY: 6 },
  // Kaki gedung tertinggi (foto 67-70): aula, lorong, dan fasad dua lantai,
  // lalu plaza beton di sekelilingnya. Fasad menara di atasnya tetap "luar".
  { zone: "aula", x0: 41.4, x1: 56.4, z0: -8.2, z1: 10.4, maxY: 7.6 },
  { zone: "plaza", x0: 24, x1: 80, z0: -20, z1: 32, maxY: 15 },
];

export function bakeZoneAt(box: Box3): BakeZone {
  const sx = box.max.x - box.min.x;
  const sz = box.max.z - box.min.z;
  if (Math.max(sx, sz) > 200) return "tanah";
  if (Math.max(sx, sz) > 40) {
    // Benda panjang yang seluruhnya di dalam satu area tetap ikut area itu:
    // lantai dan plafon koridor utama (46 m) dulu jatuh ke "luar" dan tampak
    // belang di atlas luar yang kasar.
    const inside = AREAS.find(
      (a) =>
        box.min.x >= a.x0 &&
        box.max.x <= a.x1 &&
        box.min.z >= a.z0 &&
        box.max.z <= a.z1 &&
        box.max.y <= a.maxY,
    );
    return inside ? inside.zone : "luar";
  }
  const x = (box.min.x + box.max.x) / 2;
  const y = (box.min.y + box.max.y) / 2;
  const z = (box.min.z + box.max.z) / 2;
  for (const a of AREAS) {
    if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && y <= a.maxY) return a.zone;
  }
  return "luar";
}
