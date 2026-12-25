/**
 * Lima zona MVP, diurutkan sesuai urutan guided tour (asumsi A-03).
 * `id` dipakai di WALKABLE (scene/campus/layout.ts), API, dan database.
 */
export const ZONES = [
  { id: "lobby", name: "Entrance & Lobby" },
  { id: "koridor", name: "Koridor & Lift Lobby" },
  { id: "perpustakaan", name: "Learning Space / Perpustakaan" },
  { id: "outdoor", name: "Area Outdoor" },
  { id: "kelas", name: "Ruang Kelas" },
] as const;

export type ZoneId = (typeof ZONES)[number]["id"];
