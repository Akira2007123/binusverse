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
  /** Jari-jari badan pemain untuk tabrakan, dalam meter. */
  bodyRadius: 0.3,
  /** Kepekaan lihat sekeliling, radian per piksel. */
  mouseSensitivity: 0.0022,
  touchSensitivity: 0.005,
  /** Batas menunduk/mendongak, radian. */
  maxPitch: 1.35,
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

/** Loading screen Campus Explorer (F-01). */
export const LOADING = {
  /** Bagian progress bar untuk unduhan mesin 3D; sisanya untuk aset dan frame pertama. */
  engineShare: 0.3,
  assetShare: 0.6,
  /** Waktu minimal loading screen tampil, supaya tidak berkedip, dalam milidetik. */
  minVisibleMs: 700,
  /** Lama animasi memudar sebelum loading screen hilang, dalam milidetik. */
  fadeMs: 450,
  /** Setelah selama ini tampilkan pesan koneksi lambat, dalam milidetik. */
  slowAfterMs: 15000,
  /** Ganti tips setiap selang ini, dalam milidetik. */
  tipEveryMs: 4000,
} as const;
