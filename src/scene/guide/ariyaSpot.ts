import { SPAWN, type Circle } from "@/scene/campus/layout";

/**
 * Tempat Ariya berdiri: di depan titik mulai pengunjung, sedikit ke kiri. Di
 * kanan ia akan tertutup panel panduan yang terbuka dari sisi kanan layar.
 * Dihitung dari SPAWN, jadi ikut pindah bila denah kampus berganti.
 */
export const ARIYA_SPOT = { x: SPAWN.x - 0.95, z: SPAWN.z - 3.2 } as const;

/** Badan Ariya untuk tabrakan pemain (dipasang hanya selama modelnya tampil). */
export const ARIYA_BODY: Circle = { ...ARIYA_SPOT, r: 0.28 };
