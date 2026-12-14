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
  /** Kecepatan jalan dalam meter per detik (dinaikkan atas permintaan ari, 12 Des 2026). */
  walkSpeed: 2.2,
  /** Kecepatan lari (Shift di keyboard, tombol Lari di layar sentuh), meter per detik. */
  runSpeed: 4.8,
  /** Jari-jari badan pemain untuk tabrakan, dalam meter. */
  bodyRadius: 0.3,
  /**
   * Langkah terpanjang per cek tabrakan, dalam meter. Langkah satu frame dipecah
   * jadi potongan sepanjang ini, jadi saat lari di FPS rendah pemain tidak
   * menembus tiang, kursi, atau perabot tipis.
   */
  collisionStep: 0.1,
  /** Kepekaan lihat sekeliling, radian per piksel. */
  mouseSensitivity: 0.0022,
  touchSensitivity: 0.005,
  /** Batas menunduk/mendongak, radian. */
  maxPitch: 1.35,
  /** Tinggi lompatan (Spasi, tombol Lompat), dalam meter. */
  jumpHeight: 0.6,
  /** Gravitasi saat lompat, meter per detik kuadrat (lebih besar dari 9,8 supaya terasa sigap). */
  gravity: 18,
  /** Tekan lompat sedikit sebelum mendarat tetap dihitung, dalam detik. */
  jumpBuffer: 0.15,
  /** Kamera turun sedikit saat mendarat, dalam meter. */
  landingDip: 0.07,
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

/**
 * Tingkat kualitas grafis (F-15). Default otomatis: desktop High, tablet Medium,
 * HP Low. Pengguna bisa memilih sendiri lewat tombol kualitas di HUD.
 */
export const QUALITY = {
  high: {
    dpr: [1, 2] as [number, number],
    shadows: true,
    shadowMap: 4096,
    antialias: true,
    envResolution: 256,
    /** Kelipatan resolusi tekstur prosedural (512 px x kelipatan). */
    textureScale: 2,
    anisotropy: 16,
    /** Efek pasca-proses: ambient occlusion, bloom, SMAA. */
    post: "high" as "high" | "medium" | false,
  },
  medium: {
    dpr: [1, 1.5] as [number, number],
    shadows: true,
    shadowMap: 2048,
    antialias: true,
    envResolution: 128,
    textureScale: 1,
    anisotropy: 8,
    post: "medium" as "high" | "medium" | false,
  },
  low: {
    // Sedikit lebih tajam di layar HP; turun ke 1 bila FPS tidak kuat
    // (PerformanceMonitor di CampusScene).
    dpr: [1, 1.5] as [number, number],
    shadows: false,
    shadowMap: 512,
    antialias: false,
    envResolution: 64,
    textureScale: 1,
    anisotropy: 2,
    post: false as "high" | "medium" | false,
  },
} as const;

export type QualityLevel = keyof typeof QUALITY;
export const QUALITY_LEVELS: QualityLevel[] = ["high", "medium", "low"];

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
