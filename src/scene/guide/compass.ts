/**
 * Arah dan jarak ke titik tur berikutnya, ditulis scene 3D tiap frame dan
 * dibaca panah di HUD (TourBar). Objek biasa, bukan store, supaya HUD tidak
 * dirender ulang React puluhan kali per detik.
 */
export const compass = {
  /** Putaran panah searah jarum jam, dalam radian. 0 = lurus ke depan. */
  angle: 0,
  meters: 0,
};
