/**
 * Nama tiap bagian landing. Dipakai untuk judul kecil di atas bagian itu DAN
 * untuk navbar, sidebar kanan, menu, dan footer, jadi namanya selalu sama
 * dengan bagian yang dituju (ari, 14 Des 2026).
 */
const SECTION = {
  tour: "Virtual Campus Tour",
  simulation: "Learning Simulation",
  studentLife: "Student Life",
  majors: "Explore Majors",
  howItWorks: "How It Works",
} as const;

/** Teks landing page (F-01). Semua teks UI dikumpulkan di src/content/. */
export const LANDING = {
  /** Urutan sama dengan urutan bagian di halaman. */
  nav: [
    { href: "#tur", label: SECTION.tour },
    { href: "#simulasi", label: SECTION.simulation },
    { href: "#student-life", label: SECTION.studentLife },
    { href: "#jurusan", label: SECTION.majors },
    { href: "#cara", label: SECTION.howItWorks },
  ],
  /** Bagian pertama (hero), untuk sidebar kanan. */
  home: { href: "#beranda", label: "Beranda" },
  logoAlt: "Logo BINUS University",
  eyebrow: "BINUS @Alam Sutera · Tur kampus 3D",
  title: "Rasakan kampus masa depanmu,",
  titleAccent: "sebelum hari pertama kuliah.",
  subtitle:
    "Jelajahi BINUS @Alam Sutera secara virtual. Kenali lingkungan kampus dan rasakan pengalaman perkuliahan sebelum menjadi mahasiswa.",
  /** Tiga hal yang bisa dilakukan, supaya jelas dalam sekejap. */
  highlights: [
    { icon: "walk", label: "Jalan bebas di kampus 3D" },
    { icon: "pin", label: "Tur 5 checkpoint" },
    { icon: "wifi", label: "Simulasi absen WiFi" },
  ],
  cta: "Masuk Kampus",
  ctaSecondary: "Lihat cara kerjanya",
  duration: "Sekitar 10 menit",
  stats: [
    { value: "5", label: "zona kampus" },
    { value: "±10", label: "menit eksplorasi" },
    { value: "Tanpa", label: "akun dan instalasi" },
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
    eyebrow: SECTION.tour,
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
    eyebrow: SECTION.simulation,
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
    eyebrow: SECTION.studentLife,
    title: "Kenali tempat yang akan jadi keseharianmu",
    items: [
      {
        icon: "door",
        title: "Entrance & Lobby",
        body: "Kesan pertama saat tiba di kampus.",
        tags: ["Info kampus", "Titik kumpul"],
        tone: "from-sky-500/50 to-blue-950/60",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3. */
        photo: "/images/landing/zona-lobi.jpg",
        photoAlt:
          "Lobi kampus dengan pilar putih, lantai granit mengilap, sofa hitam, dan dinding kaca yang menghadap taman",
      },
      {
        icon: "book",
        title: "Perpustakaan",
        body: "Belajar mandiri dan kerja kelompok.",
        tags: ["Baca", "Diskusi"],
        tone: "from-amber-400/50 to-orange-950/50",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3. */
        photo: "/images/landing/zona-perpustakaan.jpg",
        photoAlt:
          "Perpustakaan dengan rak buku kayu tinggi dan deretan meja belajar oranye di dekat jendela besar",
      },
      {
        icon: "class",
        title: "Ruang Kelas",
        body: "Tempat kuliah, lengkap dengan simulasi absen.",
        tags: ["Kuliah", "Absen WiFi"],
        tone: "from-indigo-400/50 to-blue-950/60",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3. */
        photo: "/images/landing/zona-kelas.jpg",
        photoAlt:
          "Ruang kelas dengan meja putih, kursi warna-warni, proyektor, dan layar presentasi",
      },
      {
        icon: "tree",
        title: "Area Outdoor",
        body: "Istirahat dan nongkrong di sela kuliah.",
        tags: ["Santai", "Komunitas"],
        tone: "from-emerald-400/50 to-teal-950/60",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3. */
        photo: "/images/landing/zona-outdoor.jpg",
        photoAlt:
          "Taman kampus dengan jalan setapak batu, semak hijau, huruf BINUS warna-warni, dan gedung bertanaman rambat",
      },
    ],
  },

  majors: {
    eyebrow: SECTION.majors,
    title: "Jurusan di BINUS @Alam Sutera",
    body: "23 program studi di kampus Alam Sutera. Cari nama jurusan atau fakultas, atau pilih fakultas di bawah.",
    searchLabel: "Cari program studi",
    searchPlaceholder: "Cari jurusan atau fakultas, misalnya Design",
    all: "Semua",
    empty: "Tidak ada program studi yang ditemukan untuk",
    emptyHint: "Coba kata kunci lainnya, misalnya:",
    emptySuggestions: ["Computer Science", "Business", "Design"],
    reset: "Tampilkan semua jurusan",
    perSchool: "prodi",
    count: "program studi",
    schools: [
      {
        name: "School of Computing and Artificial Intelligence",
        short: "Computing & AI",
        majors: [
          "Computer Science",
          "Computer Science – Global Class",
          "Artificial Intelligence",
          "Cyber Security",
        ],
      },
      {
        name: "School of Information Systems",
        short: "Information Systems",
        majors: ["Information Systems"],
      },
      {
        name: "School of Design",
        short: "Design",
        majors: [
          "Visual Communication Design – Animation",
          "Visual Communication Design – New Media",
          "Film",
          "Fashion",
        ],
      },
      {
        name: "Business School",
        short: "Business",
        majors: [
          "Management",
          "International Business Management",
          "International Business Management – Global Class",
          "Global Business Marketing",
          "Business Creation",
        ],
      },
      { name: "School of Accounting", short: "Accounting", majors: ["Accounting", "Finance"] },
      {
        name: "Faculty of Humanities",
        short: "Humanities",
        majors: ["International Relations – Global Class", "Global Business Chinese"],
      },
      {
        name: "Faculty of Digital Communication and Hotel & Tourism",
        short: "Communication & Tourism",
        majors: [
          "Communication – Marketing Communication",
          "Communication – Mass Communication",
          "Digital Media Communication",
        ],
      },
      {
        name: "Faculty of Engineering",
        short: "Engineering",
        majors: ["Food Technology", "Biotechnology"],
      },
    ],
    sourceLabel: "Lihat daftar lengkap di situs resmi BINUS",
    sourceHref: "https://binus.ac.id/program/",
    /**
     * Halaman resmi tiap prodi, diambil dari daftar S1 BINUS @Alam Sutera di
     * support.binus.ac.id/486-182399 (diperbarui 25 Agu 2026). Prodi yang tidak
     * ada di daftar itu memakai halaman daftarnya (fallbackHref).
     */
    fallbackHref: "https://support.binus.ac.id/486-182399",
    links: {
      "Computer Science": "https://binus.ac.id/program/computer-science-2/",
      "Computer Science – Global Class":
        "https://binus.ac.id/program/computer-science-global-class/",
      "Artificial Intelligence": "https://binus.ac.id/program/artificial-intelligence-program/",
      "Cyber Security": "https://binus.ac.id/program/cyber-security/",
      "Information Systems": "https://binus.ac.id/program/information-system/",
      "Visual Communication Design – New Media": "https://binus.ac.id/program/dkv-new-media/",
      "Visual Communication Design – Animation": "https://binus.ac.id/program/dkv-animation/",
      Film: "https://binus.ac.id/program/film/",
      Fashion: "https://binus.ac.id/program/fashion/",
      Management: "https://binus.ac.id/program/management/",
      "International Business Management":
        "https://binus.ac.id/program/international-business-management/",
      "International Business Management – Global Class":
        "https://binus.ac.id/program/international-business-management-global-class/",
      "Global Business Marketing": "https://binus.ac.id/program/global-business-marketing/",
      "Business Creation": "https://binus.ac.id/program/business-creation/",
      Accounting: "https://binus.ac.id/program/accounting-2/",
      Finance: "https://binus.ac.id/program/finance/",
      "International Relations – Global Class":
        "https://binus.ac.id/program/international-relations-global-class/",
      "Global Business Chinese": "https://binus.ac.id/program/chinese/",
      "Communication – Marketing Communication":
        "https://binus.ac.id/program/marketing-communication-2/",
      "Communication – Mass Communication": "https://binus.ac.id/program/mass-communication/",
      "Digital Media Communication": "https://binus.ac.id/program/digital-media-communication/",
      "Food Technology": "https://binus.ac.id/program/food-technology/",
      Biotechnology: "https://binus.ac.id/program/biotechnology/",
    } as Record<string, string>,
  },

  howItWorks: {
    eyebrow: SECTION.howItWorks,
    title: "Mulai dalam tiga langkah",
    stepLabel: "Langkah",
    steps: [
      {
        icon: "click",
        title: "Klik Masuk Kampus",
        body: "Buka dari browser HP atau laptop. Tidak perlu daftar akun.",
        hint: "Waktu pemuatan bergantung pada perangkat dan koneksi",
      },
      {
        icon: "walk",
        title: "Jelajahi kampus",
        body: "Ikuti panah tur lima checkpoint, atau jalan bebas ke mana saja.",
        hint: "Laptop: WASD + mouse",
        hintTouch: "HP: joystick di layar",
      },
      {
        icon: "check",
        title: "Coba aktivitasnya",
        body: "Absen lewat WiFi di kelas dan lihat info tiap fasilitas.",
        hint: "Selesai ± 10 menit",
      },
    ],
  },

  finalCta: {
    eyebrow: "Siap?",
    title: "Perjalanan kampusmu dimulai di sini.",
    body: "Tinggal satu klik. Lobi, kelas, perpustakaan, dan taman kampus sudah menunggumu.",
    perks: ["Gratis", "Tanpa login", "HP & laptop", "± 10 menit"],
  },

  theme: {
    toLight: "Ganti ke mode terang",
    toDark: "Ganti ke mode gelap",
  },

  footer: {
    tagline: "Tur kampus 3D BINUS @Alam Sutera untuk calon mahasiswa.",
    madeBy: "Dibuat oleh mahasiswa BINUS Computer Science",
    linksTitle: "Jelajahi",
    backToTop: "Kembali ke atas",
    menu: "Menu",
    closeMenu: "Tutup menu",
    year: "2026",
  },

  unsupported:
    "Browser ini belum mendukung WebGL2, jadi kampus 3D tidak bisa dibuka. Coba Chrome, Edge, atau Safari versi terbaru.",
  disclaimer:
    "Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D bersifat konseptual, bukan denah resmi.",
} as const;
