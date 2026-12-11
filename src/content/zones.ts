/**
 * Lima zona MVP, diurutkan sesuai urutan guided tour (asumsi A-03).
 * `id` sama dengan nama file model di public/models/ (lihat panduan Blender).
 */
export const ZONES = [
  { id: "lobby", name: "Entrance & Lobby" },
  { id: "koridor", name: "Koridor & Lift Lobby" },
  { id: "perpustakaan", name: "Learning Space / Perpustakaan" },
  { id: "outdoor", name: "Area Outdoor" },
  { id: "kelas", name: "Ruang Kelas" },
] as const;

export type ZoneId = (typeof ZONES)[number]["id"];
