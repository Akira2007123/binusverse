import type { ZoneId } from "@/content/zones";
import colliders from "./colliders.json";

/**
 * Denah kampus 3D. Bentuk gedungnya dari file Blender (public/models/campus,
 * dibuat oleh scripts/blend). Satuan meter, sumbu Y ke atas, utara = -Z,
 * timur = +X. Titik nol = tengah pintu masuk lobi utama, sama dengan file Blender
 * (Y di Blender = -Z di sini). Dipakai bersama oleh tabrakan, HUD, dan Teleport.
 *
 *        [ Gedung utara, ADMISSION ]
 *          Taman BINUS  (huruf)  [ Lobi kaca ] [ Menara 21 lantai ][ Sayap timur ]
 *        [ Gedung selatan taman ]                Teras lobi menara
 *             Kanopi drop-off                    huruf BINUS besar   [ Gedung  ]
 *                          Plaza depan                               [ samping ]
 *
 * Baru bagian luar gedung: ruangan dalam belum ada di file Blender-nya.
 */

export type Rect = { x0: number; x1: number; z0: number; z1: number };
export type Box = { x: number; z: number; w: number; d: number };
export type Circle = { x: number; z: number; r: number };

/** Lantai plaza di file Blender. Di luar ini hanya tanah kosong. */
export const PLAZA: Rect = { x0: -14, x1: 82, z0: -40, z1: 60 };

/** Area yang boleh diinjak, beserta zonanya. Gedung di atasnya ada di BOXES. */
export const WALKABLE: { rect: Rect; zone: ZoneId }[] = [{ rect: PLAZA, zone: "outdoor" }];

/**
 * Dinding, kolom, dan huruf BINUS yang tidak bisa ditembus. Dibuat otomatis dari
 * file Blender ([x0, x1, z0, z1] per kotak), jadi jangan diubah dengan tangan.
 */
export const BOXES: Box[] = (colliders as number[][]).map(([x0 = 0, x1 = 0, z0 = 0, z1 = 0]) => ({
  x: (x0 + x1) / 2,
  z: (z0 + z1) / 2,
  w: x1 - x0,
  d: z1 - z0,
}));

/** Penghalang bulat (belum ada di model yang sekarang). */
export const CIRCLES: Circle[] = [];

/** Nama area di dalam zona, ditampilkan di HUD (zona · area). Yang lebih dulu menang. */
export const AREAS: { rect: Rect; name: string }[] = [
  { rect: { x0: -8, x1: 30.4, z0: -21.1, z1: -17.7 }, name: "Selasar gedung ADMISSION" },
  { rect: { x0: -8, x1: 27.1, z0: -17.7, z1: -0.5 }, name: "Taman BINUS" },
  { rect: { x0: 38, x1: 66, z0: 0.6, z1: 6 }, name: "Teras lobi menara" },
  { rect: { x0: 15.5, x1: 38, z0: 6, z1: 23.4 }, name: "Kanopi drop-off" },
  { rect: { x0: -14, x1: 82, z0: 6, z1: 60 }, name: "Plaza depan" },
];

export function areaAt(x: number, z: number): string | null {
  for (const a of AREAS) {
    const r = a.rect;
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return a.name;
  }
  return null;
}

/** Posisi awal pemain: plaza depan, menghadap menara (utara) dan sedikit mendongak. */
export const SPAWN = { x: 43.5, z: 56, tilt: 16 };

/**
 * Titik tujuan menu Teleport di HUD: tempat berdiri, arah pandang (derajat,
 * 0 = utara/-z, -90 = timur), dan dongak kepala (derajat) supaya gedungnya
 * terlihat. Nama dan keterangannya ada di src/content/teleport.ts.
 */
export const TELEPORT_SPOTS = {
  plazaDepan: { ...SPAWN, deg: 0 },
  terasLobi: { x: 47, z: 14, deg: 0, tilt: 12 },
  dropoff: { x: 8, z: 36, deg: -35, tilt: 8 },
  // Sudut foto malam taman dari koridor beratap di ujung barat.
  taman: { x: -5.3, z: -16.7, deg: -113, tilt: 14 },
  admission: { x: 8.6, z: -8, deg: 0, tilt: 8 },
  sampingKanan: { x: 40, z: 44, deg: -75, tilt: 4 },
  belakangMenara: { x: 78, z: -38, deg: 130, tilt: 18 },
} as const satisfies Record<string, { x: number; z: number; deg: number; tilt: number }>;

export type TeleportSpotId = keyof typeof TELEPORT_SPOTS;

/** Zona di titik (x, z), null di luar area jalan. */
export function zoneAt(x: number, z: number): ZoneId | null {
  for (const { rect: r, zone } of WALKABLE) {
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return zone;
  }
  return null;
}
