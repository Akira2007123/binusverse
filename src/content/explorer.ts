/** Teks halaman Campus Explorer (/explore). UI hanya Bahasa Indonesia. */
export const EXPLORER = {
  metaTitle: "Campus Explorer · BINUSVERSE",
  metaDescription: "Jelajahi kampus BINUS Alam Sutera versi 3D langsung dari browser.",
  title: "Campus Explorer",
  back: "Keluar",
  backLabel: "Kembali ke halaman utama",
  loading: {
    label: "Memuat kampus",
    engine: "Menyiapkan mesin 3D…",
    assets: "Memuat gedung dan ruangan…",
    finishing: "Hampir siap…",
    done: "Selamat datang di kampus!",
    slow: "Koneksi agak lambat. Tetap di halaman ini, kampus masih dimuat.",
    /** Tips kontrol sesuai perangkat (F-02), lalu tips umum. */
    tips: {
      desktop: [
        "Klik layar, lalu gerakkan mouse untuk melihat sekeliling. Tekan Esc untuk melepas mouse.",
        "Pakai W A S D atau tombol panah untuk berjalan.",
      ],
      touch: [
        "Geser joystick di kiri bawah untuk berjalan.",
        "Geser jari di separuh layar kanan untuk melihat sekeliling.",
      ],
      general: [
        "Ikuti tur berpemandu: 5 checkpoint, sekitar 10 menit.",
        "Coba simulasi absen lewat WiFi kampus di dalam kelas.",
      ],
    },
    failed: "Kampus gagal dimuat. Periksa koneksi internet, lalu coba lagi.",
    retry: "Coba lagi",
  },
  zoneLabel: "Zona",
  quality: {
    label: "Kualitas grafis",
    auto: "Otomatis",
    high: "High",
    medium: "Medium",
    low: "Low",
    hint: {
      auto: "Dipilih sesuai perangkat",
      high: "Paling tajam, untuk laptop/PC",
      medium: "Seimbang",
      low: "Paling ringan, untuk HP",
    },
  },
  placeholderNote: "Simulasi sementara satu gedung. Detail tiap ruangan menyusul.",
  controls: {
    desktopTitle: "Kontrol",
    hide: "Sembunyikan petunjuk kontrol",
    show: "Tampilkan petunjuk kontrol",
    showShort: "Kontrol",
    desktop: [
      { keys: ["W", "A", "S", "D"], alt: "atau tombol panah", action: "Berjalan" },
      { keys: ["Shift"], alt: "tahan sambil berjalan", action: "Lari" },
      { keys: ["Mouse"], action: "Lihat sekeliling (klik layar dulu)" },
      { keys: ["Klik"], action: "Jalan ke titik di lantai" },
      { keys: ["Esc"], action: "Lepas mouse" },
    ],
    joystickLabel: "Joystick untuk berjalan",
    joystickHint: "Geser untuk berjalan",
    run: "Lari",
    runOn: "Mode lari aktif, ketuk untuk berjalan biasa",
    runOff: "Ketuk untuk lari",
    lookHint: "Geser di sini untuk melihat sekeliling",
    tapHint: "Ketuk lantai untuk berjalan ke sana",
  },
  rotate: {
    title: "Putar HP ke posisi landscape",
    body: "Kampus 3D paling nyaman dijelajahi dengan HP miring. Putar HP kamu, lalu kampus akan langsung tampil.",
    hint: "Kalau layar tidak ikut berputar, matikan kunci rotasi (auto-rotate) di HP.",
  },
  canvasLabel: "Tampilan 3D kampus BINUS Alam Sutera",
} as const;
