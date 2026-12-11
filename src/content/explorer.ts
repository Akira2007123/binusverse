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
    tips: [
      "Ikuti tur berpemandu: 5 checkpoint, sekitar 10 menit.",
      "Coba simulasi absen lewat WiFi kampus di dalam kelas.",
      "Ketuk ikon info di sekitar ruangan untuk penjelasan singkat.",
    ],
  },
  zoneLabel: "Zona",
  quality: { high: "Kualitas High", low: "Kualitas Low" },
  placeholderNote: "Tampilan sementara. Model gedung menyusul.",
  canvasLabel: "Tampilan 3D kampus BINUS Alam Sutera",
} as const;
