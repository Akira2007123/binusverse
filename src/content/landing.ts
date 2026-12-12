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
    wifiStatus: "Hadir · 07.25",
  },

  tour: {
    eyebrow: "Virtual Campus Tour",
    title: "Jalan-jalan keliling kampus, seperti datang langsung",
    body: "Ikuti tur berpemandu lima checkpoint atau jalan bebas ke mana saja.",
    cta: "Mulai tur",
    totalLabel: "Total sekitar 10 menit",
    /** Ringkasan tiap checkpoint, urut sesuai ZONES. Menit = perkiraan. */
    stops: {
      lobby: { minutes: 2, body: "Titik mulai: kenali pintu masuk dan meja informasi." },
      koridor: { minutes: 1, body: "Ikuti koridor menuju lift lobby dan ruang lain." },
      perpustakaan: { minutes: 2, body: "Tempat belajar mandiri dan diskusi kelompok." },
      outdoor: { minutes: 2, body: "Ruang terbuka untuk istirahat di sela kuliah." },
      kelas: { minutes: 3, body: "Akhir tur: coba simulasi absen lewat WiFi." },
    },
  },

  simulation: {
    eyebrow: "Learning Simulation",
    title: "Yuk, coba sendiri absen kuliah lewat WiFi kampus!",
    body: "Begini cara kehadiran dicatat di kelas BINUS. Cuma tiga ketukan.",
    steps: [
      { title: "Masuk kelas", body: "Notifikasi WiFi kampus muncul." },
      { title: "Connect", body: "Sambungkan ke jaringan simulasi." },
      { title: "Check-in", body: "Status Hadir tercatat." },
    ],
    /** Data dummy untuk mockup layar kelas (bukan data asli). */
    mock: {
      back: "Kelas",
      classCode: "XX01 - LEC",
      course: "Contoh Mata Kuliah",
      facilitators: "Fasilitator",
      actions: ["Forum", "Kehadiran", "Penilaian", "Lainnya"],
      session: "Sesi",
      sessionTitle: "Pertemuan 1: Pengenalan",
      startLabel: "MULAI",
      start: "1 Sep 2026 · 07.20",
      endLabel: "SELESAI",
      end: "1 Sep 2026 · 09.00",
      modeLabel: "MODE",
      mode: "Tatap muka (onsite)",
      todo: "Yang perlu dilakukan di sesi ini",
      wifi: "Absen WiFi",
      wifiStatus: "Hadir · tercatat",
      task: "Tugas contoh",
      taskDue: "Tenggat 2 minggu lagi",
    },
    note: "Demonstrasi, bukan sistem absensi resmi BINUS. Tidak meminta login atau data akun.",
  },

  studentLife: {
    eyebrow: "Student Life",
    title: "Kenali tempat yang akan jadi keseharianmu",
    items: [
      {
        icon: "door",
        title: "Entrance & Lobby",
        body: "Kesan pertama saat tiba di kampus.",
        tags: ["Info kampus", "Titik kumpul"],
        tone: "from-sky-500/50 to-blue-950/60",
        /** Isi path foto (mis. /images/landing/lobby.jpg) saat foto dari ari tersedia. */
        photo: "",
      },
      {
        icon: "book",
        title: "Perpustakaan",
        body: "Belajar mandiri dan kerja kelompok.",
        tags: ["Baca", "Diskusi"],
        tone: "from-amber-400/50 to-orange-950/50",
        /** Isi path foto (mis. /images/landing/lobby.jpg) saat foto dari ari tersedia. */
        photo: "",
      },
      {
        icon: "class",
        title: "Ruang Kelas",
        body: "Tempat kuliah, lengkap dengan simulasi absen.",
        tags: ["Kuliah", "Absen WiFi"],
        tone: "from-indigo-400/50 to-blue-950/60",
        /** Isi path foto (mis. /images/landing/lobby.jpg) saat foto dari ari tersedia. */
        photo: "",
      },
      {
        icon: "tree",
        title: "Area Outdoor",
        body: "Istirahat dan nongkrong di sela kuliah.",
        tags: ["Santai", "Komunitas"],
        tone: "from-emerald-400/50 to-teal-950/60",
        /** Isi path foto (mis. /images/landing/lobby.jpg) saat foto dari ari tersedia. */
        photo: "",
      },
    ],
  },

  majors: {
    eyebrow: "Explore Majors",
    title: "Jurusan di BINUS @Alam Sutera",
    body: "21 program studi di kampus Alam Sutera. Cari nama jurusan atau pilih fakultas.",
    searchLabel: "Cari program studi",
    searchPlaceholder: "Cari jurusan, misalnya Computer Science",
    all: "Semua",
    empty: "Tidak ada jurusan yang cocok. Coba kata lain.",
    count: "program studi",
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
