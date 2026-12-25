/** Teks halaman Campus Explorer (/explore). UI hanya Bahasa Indonesia. */
export const EXPLORER = {
  metaTitle: "Campus Explorer · BINUSVERSE",
  metaDescription: "Jelajahi kampus BINUS Alam Sutera versi 3D langsung dari browser.",
  title: "Campus Explorer",
  /** Selalu tampil di kampus 3D, supaya tidak dikira situs resmi. */
  independent: "Bukan situs resmi BINUS",
  back: "Keluar",
  /** Disambung ke "Keluar" untuk pembaca layar. */
  backHint: "ke halaman utama",
  loading: {
    label: "Memuat kampus",
    engine: "Menyiapkan mesin 3D…",
    assets: "Memuat gedung kampus…",
    finishing: "Hampir siap…",
    done: "Selamat datang di kampus!",
    slow: "Koneksi agak lambat. Tetap di halaman ini, kampus masih dimuat.",
    /** Tips kontrol sesuai perangkat (F-02), lalu tips umum. */
    tips: {
      desktop: [
        "Klik layar, lalu gerakkan mouse untuk melihat sekeliling. Tekan Esc untuk melepas mouse.",
        "Pakai W A S D atau tombol panah untuk berjalan.",
        "Tekan Spasi untuk lompat, dan P untuk membuka HP.",
        "Tekan T untuk teleport langsung ke tempat lain.",
      ],
      touch: [
        "Geser joystick di kiri bawah untuk berjalan.",
        "Geser jari di separuh layar kanan untuk melihat sekeliling.",
        "Ketuk tombol Lompat untuk melompat, dan tombol HP untuk membuka aplikasi kampus.",
        "Ketuk tombol Teleport di atas untuk langsung pindah ke tempat lain.",
      ],
      general: [
        "Mulai dari plaza depan, lalu jelajahi area kampus dengan urutanmu sendiri.",
        "Buka HP di dalam game, lalu coba simulasi absen lewat aplikasi BinusMaya.",
      ],
    },
    failed: "Kampus gagal dimuat. Periksa koneksi internet, lalu coba lagi.",
    retry: "Coba lagi",
    /** Jalan keluar selama loading (layar loading menutupi tombol Keluar di HUD). */
    exit: "Kembali ke halaman utama",
  },
  /**
   * Versi 2D saat kampus 3D tidak bisa atau tidak layak dijalankan: tanpa
   * WebGL2, renderer tanpa kartu grafis, atau gagal dimuat. Isinya hanya
   * tautan ke bagian landing yang sudah ada dan panduan Ariya.
   */
  fallback: {
    twoDTitle: "Lihat kampus tanpa 3D",
    photos: "Foto fasilitas kampus",
    photosHref: "/#student-life",
    majors: "Daftar jurusan",
    majorsHref: "/#jurusan",
    guide: "Tanya panduan Ariya",
    softwareTitle: "Kampus 3D akan sangat lambat di perangkat ini",
    softwareBody:
      "Browser ini menggambar 3D tanpa kartu grafis, biasanya karena akselerasi grafis dimatikan. Kampus tetap bisa dibuka, tetapi gerakannya akan patah-patah.",
    softwareTip:
      "Di Chrome atau Edge, nyalakan akselerasi grafis di pengaturan Sistem, lalu buka ulang browser.",
    force: "Tetap buka kampus 3D",
    unsupportedTitle: "Kampus 3D tidak bisa dibuka di browser ini",
    unsupportedBody:
      "Browser ini belum mendukung WebGL2, jadi kampus 3D tidak bisa dibuka. Coba Chrome, Edge, atau Safari versi terbaru.",
  },
  /** Selama akun aktif, /explore memeriksa login dulu (src/server/requireVisitor.ts). */
  gate: {
    checking: "Memeriksa login…",
    errorTitle: "Kampus 3D belum bisa dibuka",
    errorBody: "Ada gangguan di server. Tunggu sebentar, lalu coba lagi.",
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
      auto: "Sesuai perangkat, turun sendiri bila patah-patah",
      high: "Paling tajam, untuk laptop/PC dengan kartu grafis",
      medium: "Seimbang, untuk kebanyakan laptop",
      low: "Paling ringan, untuk HP dan laptop lama",
    },
  },
  placeholderNote: "Model kampus baru: gedung dilihat dari luar. Ruangan di dalamnya menyusul.",
  controls: {
    desktopTitle: "Kontrol",
    hide: "Sembunyikan petunjuk kontrol",
    show: "Tampilkan petunjuk kontrol",
    showShort: "Kontrol",
    desktop: [
      { keys: ["W", "A", "S", "D"], alt: "atau tombol panah", action: "Berjalan" },
      { keys: ["Shift"], alt: "tahan sambil berjalan", action: "Lari" },
      { keys: ["Spasi"], action: "Lompat" },
      { keys: ["P"], action: "Buka/tutup HP" },
      { keys: ["T"], action: "Teleport ke tempat lain" },
      { keys: ["Mouse"], action: "Lihat sekeliling (klik layar dulu)" },
      { keys: ["Esc"], action: "Lepas mouse" },
    ],
    joystickLabel: "Joystick untuk berjalan",
    joystickHint: "Geser untuk berjalan",
    run: "Lari",
    jump: "Lompat",
    jumpLabel: "Lompat",
    runOn: "Mode lari aktif, ketuk untuk berjalan biasa",
    runOff: "Ketuk untuk lari",
    lookHint: "Geser di sini untuk melihat sekeliling",
  },
  rotate: {
    title: "Putar HP ke posisi landscape",
    body: "Kampus 3D paling nyaman dijelajahi dengan HP miring. Putar HP kamu, lalu kampus akan langsung tampil.",
    hint: "Kalau layar tidak ikut berputar, matikan kunci rotasi (auto-rotate) di HP.",
  },
  canvasLabel: "Tampilan 3D kampus BINUS Alam Sutera",
} as const;
