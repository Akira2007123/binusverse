/** Teks landing page (F-01). Semua teks UI dikumpulkan di src/content/. */
export const LANDING = {
  nav: [
    { href: "#tur", label: "Campus Tour" },
    { href: "#simulasi", label: "Simulasi Belajar" },
    { href: "#student-life", label: "Student Life" },
    { href: "#jurusan", label: "Jurusan" },
    { href: "#cara", label: "Cara Pakai" },
  ],
  logoAlt: "Logo BINUS University",
  logoNote: "Proyek independen mahasiswa, bukan situs resmi BINUS",
  eyebrow: "BINUS @Alam Sutera · Tur kampus 3D",
  title: "Rasakan sehari kuliah di BINUS, langsung dari browser.",
  subtitle:
    "Jelajahi lima zona kampus Alam Sutera dari sudut pandang orang pertama, ikut tur berpemandu, dan coba absen lewat WiFi kampus. Tanpa install, tanpa login.",
  cta: "Masuk Kampus",
  duration: "Sekitar 10 menit",
  zonesLabel: "Zona yang bisa dijelajahi",
  heroImageAlt:
    "Gedung tinggi kampus BINUS @Alam Sutera dengan pohon palem di depannya",
  heroImageCaption: "Kampus Alam Sutera, Tangerang",

  tour: {
    eyebrow: "Virtual Campus Tour",
    title: "Jelajahi gedung kampus secara virtual",
    body: "Jalan bebas dengan WASD atau joystick, atau klik titik di lantai untuk pindah cepat. Ikuti tur berpemandu lima checkpoint supaya tidak tersesat, dari lobby sampai ruang kelas.",
    points: [
      "Sudut pandang orang pertama, setinggi mata 1,6 m",
      "Minimap dan nama zona selalu terlihat",
      "Ikon info di tiap fasilitas penting",
    ],
  },

  simulation: {
    eyebrow: "Learning Simulation",
    title: "Coba absen kuliah lewat WiFi kampus",
    body: "Masuk ke ruang kelas, sambungkan ke WiFi kampus simulasi, lalu check-in. Begini cara kehadiran dicatat saat kuliah.",
    steps: [
      { title: "Masuk kelas", body: "Notifikasi WiFi kampus muncul otomatis." },
      { title: "Connect", body: "Sambungkan ke jaringan simulasi." },
      { title: "Check-in", body: "Status Hadir dan jam tercatat." },
    ],
    note: "Demonstrasi, bukan sistem absensi resmi BINUS. Tidak meminta login atau data akun.",
  },

  studentLife: {
    eyebrow: "Student Life",
    title: "Kenali fasilitas dan suasana kampus",
    body: "Lihat tempat yang akan kamu pakai sehari-hari sebagai mahasiswa.",
    items: [
      {
        title: "Entrance & lobby",
        body: "Titik awal: suasana pertama saat tiba di kampus.",
      },
      {
        title: "Learning space & perpustakaan",
        body: "Tempat belajar mandiri, kerja kelompok, dan mencari referensi.",
      },
      {
        title: "Ruang kelas",
        body: "Tempat kuliah berlangsung, lengkap dengan simulasi absen.",
      },
      {
        title: "Area outdoor",
        body: "Ruang terbuka untuk istirahat dan berkumpul di sela kuliah.",
      },
    ],
  },

  majors: {
    eyebrow: "Explore Majors",
    title: "Jurusan di BINUS @Alam Sutera",
    body: "21 program studi yang tersedia di kampus Alam Sutera.",
    schools: [
      {
        name: "School of Computing and Artificial Intelligence",
        majors: [
          "Computer Science",
          "Computer Science – Global Class",
          "Artificial Intelligence",
          "Cyber Security",
        ],
      },
      { name: "School of Information Systems", majors: ["Information Systems"] },
      {
        name: "School of Design",
        majors: ["Visual Communication Design – New Media", "Fashion"],
      },
      {
        name: "Business School",
        majors: [
          "Management",
          "International Business Management",
          "International Business Management – Global Class",
          "Global Business Marketing",
          "Digital Business",
          "Business Creation",
        ],
      },
      { name: "School of Accounting", majors: ["Accounting", "Finance"] },
      {
        name: "Komunikasi, Bahasa & Hubungan Internasional",
        majors: [
          "Communication – Marketing Communication",
          "Digital Media Communication",
          "Global Business Chinese",
          "International Relations – Global Class",
        ],
      },
      {
        name: "Faculty of Engineering",
        majors: ["Food Technology", "Biotechnology"],
      },
    ],
    sourceLabel: "Lihat daftar lengkap di situs resmi BINUS",
    sourceHref: "https://binus.ac.id/program/",
    sourceNote: "Daftar diambil dari situs resmi BINUS pada Desember 2026. Cek kembali sebelum mendaftar.",
  },

  howItWorks: {
    eyebrow: "How It Works",
    title: "Mulai dalam tiga langkah",
    steps: [
      { title: "Masuk", body: "Klik Masuk Kampus. Tanpa daftar akun." },
      { title: "Jelajahi", body: "Jalan bebas atau ikuti tur lima checkpoint." },
      { title: "Temukan", body: "Coba absen di kelas dan lihat ringkasan turmu." },
    ],
  },

  finalCta: {
    title: "Siap melihat kampus masa depanmu?",
    body: "Sekitar 10 menit, langsung dari browser di HP atau laptop.",
  },

  device: {
    desktop: "Desktop terdeteksi: kontrol WASD + mouse, kualitas grafis High.",
    tablet: "Tablet terdeteksi: kontrol joystick + geser layar, kualitas grafis Low.",
    mobile: "HP terdeteksi: kontrol joystick + geser layar, kualitas grafis Low.",
  },
  unsupported:
    "Browser ini belum mendukung WebGL2, jadi kampus 3D tidak bisa dibuka. Coba Chrome, Edge, atau Safari versi terbaru.",
  disclaimer:
    "Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D bersifat konseptual, bukan denah resmi.",
} as const;
