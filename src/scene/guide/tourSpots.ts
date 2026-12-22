import { ARIYA } from "@/config/experience";
import { TOUR_STOPS } from "@/content/tour";
import { TELEPORT_SPOTS, type Circle, type TeleportSpotId } from "@/scene/campus/layout";

type Point = { x: number; z: number };

/** Lebih ke kiri di titik ini, supaya Ariya tidak menutupi tulisan ADMISSION. */
const FURTHER_LEFT: Partial<Record<TeleportSpotId, number>> = { admission: 1.7 };

/**
 * Tempat tiap titik tur: `spot` = tempat pengunjung berdiri (sama dengan titik
 * Teleport), `ariya` = tempat Ariya, di depan pengunjung dan sedikit ke kiri. Di
 * kanan ia akan tertutup panel panduan yang terbuka dari sisi kanan layar.
 */
export const TOUR_SPOTS: readonly { spot: Point; ariya: Point }[] = TOUR_STOPS.map(({ id }) => {
  const { x, z, deg } = TELEPORT_SPOTS[id];
  const left = FURTHER_LEFT[id] ?? ARIYA.standLeft;
  const sin = Math.sin((deg * Math.PI) / 180);
  const cos = Math.cos((deg * Math.PI) / 180);
  return {
    spot: { x, z },
    ariya: {
      x: x - sin * ARIYA.standAhead - cos * left,
      z: z - cos * ARIYA.standAhead + sin * left,
    },
  };
});

/** Badan Ariya untuk tabrakan pemain (dipasang hanya selama modelnya tampil). */
export const ariyaBody = (index: number): Circle => ({ ...TOUR_SPOTS[index]!.ariya, r: 0.28 });
