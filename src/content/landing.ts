/** Teks landing page (F-01). Semua teks UI dikumpulkan di src/content/. */
export const LANDING = {
  nav: [
    { href: "#tur", label: "Campus Tour" },
    { href: "#simulasi", label: "Simulasi" },
    { href: "#student-life", label: "Student Life" },
    { href: "#jurusan", label: "Jurusan" },
    { href: "#cara", label: "Cara Pakai" },
  ],
  logoAlt: "Logo BINUS University",
  eyebrow: "BINUS @Alam Sutera · Tur kampus 3D",
  title: "Rasakan kampus masa depanmu,",
  titleAccent: "sebelum hari pertama kuliah.",
  subtitle:
    "Jelajahi BINUS @Alam Sutera dalam 3D langsung dari browser. Tanpa install, tanpa login.",
  cta: "Masuk Kampus",
  ctaSecondary: "Lihat cara kerjanya",
  duration: "Sekitar 10 menit",
  stats: [
    { value: "5", label: "zona kampus" },
    { value: "±10", label: "menit tur" },
    { value: "0", label: "akun atau install" },
  ],
  zonesLabel: "Zona yang bisa dijelajahi",
  heroImageAlt: "Gedung tinggi kampus BINUS @Alam Sutera dengan pohon palem di depannya",
  heroImageCaption: "Kampus Alam Sutera, Tangerang",
  preview: {
    zone: "Entrance & Lobby",
    zoneLabel: "Kamu di",
    checkpoint: "Checkpoint 1/5",
    wifi: "WiFi Kampus",
    wifiStatus: "Hadir · 08.00",
  },

  tour: {
    eyebrow: "Virtual Campus Tour",
    title: "Jalan-jalan keliling kampus, seperti datang langsung",
    body: "Ikuti tur berpemandu lima checkpoint atau jalan bebas ke mana saja.",
    cta: "Mulai tur",
  },

  simulation: {
    eyebrow: "Learning Simulation",
    title: "Coba absen kuliah lewat WiFi kampus",
    body: "Begini cara kehadiran dicatat di kelas BINUS. Cuma tiga ketukan.",
    steps: [
      { title: "Masuk kelas", body: "Notifikasi WiFi kampus muncul." },
      { title: "Connect", body: "Sambungkan ke jaringan simulasi." },
      { title: "Check-in", body: "Status Hadir tercatat." },
    ],
    mock: {
      network: "BINUS-Campus (simulasi)",
      connect: "Connect",
      course: "Algoritma & Pemrograman",
      status: "Hadir",
    },
    note: "Demonstrasi, bukan sistem absensi resmi BINUS. Tidak meminta login atau data akun.",
  },

  studentLife: {
    eyebrow: "Student Life",
    title: "Kenali tempat yang akan jadi keseharianmu",
    items: [
      { icon: "door", title: "Entrance & Lobby", body: "Kesan pertama saat tiba di kampus." },
      { icon: "book", title: "Perpustakaan", body: "Belajar mandiri dan kerja kelompok." },
      {
        icon: "class",
        title: "Ruang Kelas",
        body: "Tempat kuliah, lengkap dengan simulasi absen.",
      },
      { icon: "tree", title: "Area Outdoor", body: "Istirahat dan nongkrong di sela kuliah." },
    ],
  },

  majors: {
    eyebrow: "Explore Majors",
    title: "Jurusan di BINUS @Alam Sutera",
    body: "21 program studi di kampus Alam Sutera. Pilih fakultas untuk melihat jurusannya.",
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
        name: "Faculty of Humanities",
        majors: ["International Relations – Global Class", "Global Business Chinese"],
      },
      {
        name: "Faculty of Digital Communication and Hotel & Tourism",
        majors: ["Communication – Marketing Communication", "Digital Media Communication"],
      },
      {
        name: "Faculty of Engineering",
        majors: ["Food Technology", "Biotechnology"],
      },
    ],
    sourceLabel: "Lihat daftar lengkap di situs resmi BINUS",
    sourceHref: "https://binus.ac.id/program/",
  },

  howItWorks: {
    eyebrow: "How It Works",
    title: "Mulai dalam tiga langkah",
    steps: [
      { title: "Klik Masuk Kampus", body: "Langsung dari browser HP atau laptop." },
      { title: "Jelajahi kampus", body: "Ikuti tur atau jalan bebas." },
      { title: "Coba aktivitasnya", body: "Absen di kelas, lihat fasilitas." },
    ],
  },

  finalCta: {
    eyebrow: "Siap?",
    title: "Perjalanan kampusmu dimulai di sini.",
    body: "Sekitar 10 menit, gratis, dan tanpa daftar akun.",
  },

  footer: {
    tagline: "Tur kampus 3D BINUS @Alam Sutera untuk calon mahasiswa.",
    madeBy: "Dibuat oleh mahasiswa BINUS Computer Science",
    linksTitle: "Jelajahi",
    year: "2026",
  },

  unsupported:
    "Browser ini belum mendukung WebGL2, jadi kampus 3D tidak bisa dibuka. Coba Chrome, Edge, atau Safari versi terbaru.",
  disclaimer:
    "Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D bersifat konseptual, bukan denah resmi.",
} as const;
