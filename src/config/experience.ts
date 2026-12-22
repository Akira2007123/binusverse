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
  /**
   * Narasi baru hilang setelah pengunjung sejauh ini di luar radius, supaya tidak
   * berkedip dan supaya yang datang sambil berlari sempat berhenti.
   */
  leaveMargin: 3,
  /** Panah dan jarak ke titik berikutnya dihitung ulang tiap sekian detik. */
  compassEvery: 0.2,
  /** Laju memutar pandangan ke Ariya setelah sampai dan berhenti (per detik, makin besar makin cepat). */
  turnRate: 3.5,
} as const;

/** Karakter 3D Ariya, pemandu di /explore. Jarak dalam meter dari pengunjung. */
export const ARIYA = {
  /** Lebih jauh dari ini Ariya tidak digambar dan tidak dianimasikan. */
  drawDistance: 45,
  /** Badan menghadap pengunjung. */
  lookDistance: 9,
  /** Melambai sekali saat pengunjung sampai di sini. */
  greetDistance: 6,
  /** Tunggu sebentar setelah kampus tampil, supaya lambaian tidak tertutup layar loading (detik). */
  greetDelay: 1.4,
  /** Setelah pergi sejauh ini, Ariya menyapa lagi saat didekati. */
  forgetDistance: 14,
  /** Cukup dekat untuk mengobrol: ajakan atau narasi muncul di HUD. */
  talkDistance: 2.6,
  /** Tempat Ariya berdiri dilihat dari titik tur: ke depan dan ke kiri pengunjung. */
  standAhead: 3.2,
  standLeft: 0.95,
  /** Ariya baru pindah ke titik berikutnya bila tidak terlihat, atau sudah sejauh ini. */
  moveDistance: 14,
  /** Lama gerakan menjelaskan di tiap titik, dalam detik. */
  talkSeconds: 14,
  /** Peralihan antar gerakan, dalam detik. */
  fadeSeconds: 0.35,
  /** Lama membesar saat pindah ke tempat yang sedang terlihat, dalam detik. */
  appearSeconds: 0.4,
} as const;

/** Input sentuh (F-04). */
export const INPUT = {
  /** Sentuhan lebih singkat dari ini tanpa geser dianggap tap, dalam milidetik. */
  tapMaxMs: 200,
} as const;

/**
 * Tingkat kualitas grafis (F-15). Default otomatis: HP Low, tablet Medium,
 * laptop/PC menurut GPU (lib/gpu.ts): GPU diskrit High, grafis bawaan
 * prosesor (Intel UHD/Iris, AMD Radeon Graphics) Medium, GPU lama Low.
 * Pengguna bisa memilih sendiri lewat tombol kualitas di HUD.
 */
export const QUALITY = {
  high: {
    // Maksimum 1,5x: di layar 2x (Retina, 4K) bedanya hampir tak terlihat,
    // tetapi jumlah piksel yang digambar turun hampir setengah.
    dpr: [1, 1.5] as [number, number],
    /** Ukuran peta bayangan. Digambar sekali saja (CampusModel), jadi aman untuk HP. */
    shadowMap: 4096,
    antialias: true,
    envResolution: 256,
    /** Efek pasca-proses: ambient occlusion, bloom, SMAA. */
    post: "high" as "high" | "medium" | false,
  },
  medium: {
    dpr: [1, 1.5] as [number, number],
    shadowMap: 2048,
    antialias: true,
    envResolution: 128,
    post: "medium" as "high" | "medium" | false,
  },
  low: {
    // Sedikit lebih tajam di layar HP; turun ke 1 bila FPS tidak kuat
    // (pengatur FPS di CampusScene).
    dpr: [1, 1.5] as [number, number],
    shadowMap: 2048,
    antialias: false,
    envResolution: 64,
    post: false as "high" | "medium" | false,
  },
} as const;

/**
 * Pengatur FPS (/explore): bila FPS rendah terus-menerus, kualitas diturunkan
 * satu langkah tanpa memuat ulang scene, mulai dari yang paling tidak
 * terlihat. Di mode Otomatis semua langkah dipakai dan langkah terakhir
 * diingat untuk kunjungan berikutnya; bila kualitas dipilih sendiri, hanya
 * resolusi yang boleh turun ke 1x.
 */
export const PERFORMANCE = {
  /** Mulai mengukur setelah kampus tampil selama ini (ms), supaya loading tidak terhitung. */
  startAfterMs: 2500,
  /** Batas bawah FPS. Di layar 100 Hz ke atas memakai batas kedua. */
  minFps: 45,
  minFpsHighRefresh: 55,
  /** Langkah penurunan, berurutan. dpr = batas kepadatan piksel. */
  steps: [
    { dpr: 1 },
    { ao: false },
    { bloom: false, smaa: false },
    { dpr: 0.85 },
    { dpr: 0.7 },
  ] as { dpr?: number; ao?: boolean; bloom?: boolean; smaa?: boolean }[],
} as const;

export type QualityLevel = keyof typeof QUALITY;
export const QUALITY_LEVELS: QualityLevel[] = ["high", "medium", "low"];

/** Loading screen Campus Explorer (F-01). */
export const LOADING = {
  /** Bagian lingkaran progres untuk unduhan mesin 3D; sisanya untuk aset dan frame pertama. */
  engineShare: 0.3,
  assetShare: 0.6,
  /** Waktu minimal loading screen tampil, supaya tidak berkedip, dalam milidetik. */
  minVisibleMs: 700,
  /** Lama animasi memudar sebelum loading screen hilang, dalam milidetik. */
  fadeMs: 450,
  /** Jeda antar huruf saat nama BINUSVERSE diketik, dalam milidetik. */
  typeEveryMs: 120,
  /** Jeda dari huruf terakhir sampai deskripsi pertama muncul, dalam milidetik. */
  tipDelayMs: 300,
  /** Lama tiap deskripsi tampil sebelum berganti, dalam milidetik. */
  tipEveryMs: 7000,
  /** Setelah selama ini koneksi dianggap lambat (berlaku di pergantian deskripsi berikutnya). */
  slowAfterMs: 15000,
} as const;
