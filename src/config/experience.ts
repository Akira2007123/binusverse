/**
 * Angka pengalaman dari dokumen requirement MVP.
 * Ubah di sini saja supaya semua komponen ikut berubah.
 */

/** Kamera first-person (keputusan desain, F-03). */
export const CAMERA = {
  /** Tinggi mata dalam meter. */
  eyeHeight: 1.6,
  /** Field of view vertikal dalam derajat. */
  fov: 70,
} as const;

/** Gerak pemain (F-03). */
export const MOVEMENT = {
  /** Kecepatan jalan dalam meter per detik (asumsi A-14). */
  walkSpeed: 1.4,
} as const;

/** Guided tour (F-06). */
export const TOUR = {
  /** Jarak dalam meter untuk menganggap checkpoint tercapai (asumsi A-14). */
  checkpointRadius: 2,
} as const;

/** Input sentuh (F-04). */
export const INPUT = {
  /** Sentuhan lebih singkat dari ini tanpa geser dianggap tap, dalam milidetik. */
  tapMaxMs: 200,
} as const;

/** Kualitas grafis otomatis (F-15): desktop High, HP dan tablet Low. */
export const QUALITY = {
  high: { dpr: [1, 2] as [number, number], shadows: true, antialias: true },
  low: { dpr: [1, 1.25] as [number, number], shadows: false, antialias: false },
} as const;
