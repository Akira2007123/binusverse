import { ARIYA } from "@/config/experience";
import { TOUR_STOPS } from "@/content/tour";
import { TELEPORT_SPOTS, type Circle, type TeleportSpotId } from "@/scene/campus/layout";

type Point = { x: number; z: number };

/** Lebih ke kiri di titik ini, supaya Ariya tidak menutupi tulisan ADMISSION. */
const FURTHER_LEFT: Partial<Record<TeleportSpotId, number>> = { admission: 1.7 };

/** Lantai yang sedikit lebih tinggi dari halaman (m), diukur dari model gedung. */
const FLOOR_Y: Partial<Record<TeleportSpotId, number>> = { taman: 0.05, admission: 0.05 };

const DEG = Math.PI / 180;

/**
 * Tempat tiap titik tur: `spot` = tempat pengunjung berdiri (sama dengan titik
 * Teleport), `ariya` = tempat Ariya, di depan pengunjung dan sedikit ke kiri. Di
 * kanan ia akan tertutup panel panduan yang terbuka dari sisi kanan layar.
 * `y` = tinggi lantai di sana.
 */
export const TOUR_SPOTS: readonly { spot: Point; ariya: Point; y: number }[] = TOUR_STOPS.map(
  ({ id }) => {
    const { x, z, deg } = TELEPORT_SPOTS[id];
    const left = FURTHER_LEFT[id] ?? ARIYA.standLeft;
    const sin = Math.sin(deg * DEG);
    const cos = Math.cos(deg * DEG);
    return {
      y: FLOOR_Y[id] ?? 0,
      spot: { x, z },
      ariya: {
        x: x - sin * ARIYA.standAhead - cos * left,
        z: z - cos * ARIYA.standAhead + sin * left,
      },
    };
  },
);

/** Badan Ariya untuk tabrakan pemain (dipasang hanya selama modelnya tampil). */
export const ariyaBody = (index: number): Circle => ({ ...TOUR_SPOTS[index]!.ariya, r: 0.28 });

/**
 * Arah pandang (radian) dari `from` di titik tur: Ariya tampak sedikit di kiri
 * tengah layar dengan gedungnya di belakang, sama seperti setelah Teleport,
 * juga bila pengunjung berhenti di pinggir lingkaran.
 */
export function tourView(index: number, from: Point) {
  const { spot, ariya } = TOUR_SPOTS[index]!;
  const { deg, tilt } = TELEPORT_SPOTS[TOUR_STOPS[index]!.id];
  const toAriya = (p: Point) => Math.atan2(p.x - ariya.x, p.z - ariya.z);
  return { yaw: deg * DEG + toAriya(from) - toAriya(spot), pitch: tilt * DEG };
}
