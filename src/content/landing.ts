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
        body: "Lewati taman hijau dan selasar teduh, lalu sambut harimu di lobi yang megah.",
        tags: ["Taman hijau", "Titik kumpul"],
        tone: "from-sky-500/50 to-blue-950/60",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3; foto pertama tampil duluan. */
        photos: [
          {
            src: "/images/landing/zona-lobi.jpg",
            caption: "Lobi utama",
            alt: "Lobi kampus dengan pilar putih, lantai granit mengilap, sofa hitam, dan dinding kaca yang menghadap taman",
          },
          {
            src: "/images/landing/zona-lobi-granit.jpg",
            caption: "Lobi utama",
            alt: "Lobi berlantai granit hitam dan abu bermotif, pilar putih besar, papan informasi, dan deretan sofa hitam",
          },
          {
            src: "/images/landing/zona-lobi-pintu-kaca.jpg",
            caption: "Pintu masuk",
            alt: "Pintu masuk gedung berdinding kaca dengan tanaman pot di kiri kanan pintu",
          },
          {
            src: "/images/landing/zona-lobi-selasar.jpg",
            caption: "Selasar beratap",
            alt: "Selasar beratap berpilar ramping di depan gedung, lantai bermotif abu, bangku besi, dan taman di sampingnya",
          },
          {
            src: "/images/landing/zona-lobi-selasar-kaca.jpg",
            caption: "Selasar beratap",
            alt: "Selasar beratap di sepanjang dinding kaca gedung, menuju taman dengan huruf BINUS warna-warni",
          },
          {
            src: "/images/landing/zona-lobi-atrium.jpg",
            caption: "Atrium",
            alt: "Atrium terbuka dengan tirai tanaman rambat menjuntai, kolom miring besar, dan lantai mengilap",
          },
          {
            src: "/images/landing/zona-lobi-taman-selasar.jpg",
            caption: "Taman depan",
            alt: "Taman berbunga di depan gedung bertirai tanaman rambat, dilihat dari bawah atap selasar",
          },
          {
            src: "/images/landing/zona-lobi-jalan-taman.jpg",
            caption: "Jalan taman",
            alt: "Jalan setapak beton di tengah taman menuju kanopi dan area drop-off",
          },
          {
            src: "/images/landing/zona-lobi-batu-pijakan.jpg",
            caption: "Batu pijakan",
            alt: "Batu pijakan di atas rumput di antara semak warna-warni, menuju gedung kampus",
          },
          {
            src: "/images/landing/zona-outdoor.jpg",
            caption: "Taman BINUS",
            alt: "Taman kampus dengan jalan setapak batu, semak hijau, huruf BINUS warna-warni, dan gedung bertanaman rambat",
          },
          {
            src: "/images/landing/zona-outdoor-teras.jpg",
            caption: "Teras terbuka",
            alt: "Teras terbuka menghadap area parkir, pepohonan, dan gedung-gedung tinggi di kejauhan",
          },
        ],
      },
      {
        icon: "book",
        title: "Perpustakaan",
        body: "Tenggelam di antara rak buku, atau ngerjain tugas bareng di learning space yang lega.",
        tags: ["Sudut fokus", "Learning space"],
        tone: "from-amber-400/50 to-orange-950/50",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3; foto pertama tampil duluan. */
        photos: [
          {
            src: "/images/landing/zona-perpustakaan.jpg",
            caption: "Perpustakaan",
            alt: "Perpustakaan dengan rak buku kayu tinggi dan deretan meja belajar oranye di dekat jendela besar",
          },
          {
            src: "/images/landing/zona-perpus-learning-space.jpg",
            caption: "Learning space",
            alt: "Learning space luas dengan meja bundar putih, kursi kuning, sofa oranye, dan tangga putih ke lantai atas",
          },
          {
            src: "/images/landing/zona-perpus-ruang-kaca.jpg",
            caption: "Learning space",
            alt: "Learning space dengan ruang kaca berbingkai kuning, bangku bulat biru dan oranye, dan tangga putih",
          },
          {
            src: "/images/landing/zona-perpus-pintu.jpg",
            caption: "Pintu perpustakaan",
            alt: "Pintu masuk perpustakaan dengan gerbang keamanan, bangku bulat biru, dan meja sirkulasi hitam",
          },
          {
            src: "/images/landing/zona-perpus-sirkulasi.jpg",
            caption: "Meja sirkulasi",
            alt: "Meja sirkulasi berdaun hitam dan berpanel kayu, dengan rak buku dan komputer di belakangnya",
          },
          {
            src: "/images/landing/zona-perpus-ruang-baca.jpg",
            caption: "Ruang baca",
            alt: "Ruang baca memanjang dengan jendela kaca tinggi dan deretan kursi kayu menghadap ke luar",
          },
        ],
      },
      {
        icon: "class",
        title: "Ruang Kelas",
        body: "Kelas yang bikin betah diskusi, plus absen cukup lewat WiFi kampus.",
        tags: ["Kuliah", "Absen WiFi"],
        tone: "from-indigo-400/50 to-blue-950/60",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3; foto pertama tampil duluan. */
        photos: [
          {
            src: "/images/landing/zona-kelas.jpg",
            caption: "Kelas kolaboratif",
            alt: "Ruang kelas dengan meja putih, kursi warna-warni, proyektor, dan layar presentasi",
          },
          {
            src: "/images/landing/zona-kelas-diskusi.jpg",
            caption: "Ruang diskusi",
            alt: "Ruang diskusi berlantai kayu dengan meja bundar kuning, kursi kantor hitam, dan plafon lingkaran",
          },
          {
            src: "/images/landing/zona-kelas-kolaborasi.jpg",
            caption: "Ruang kolaborasi",
            alt: "Ruang kolaborasi dengan meja bundar putih, kursi jaring, dan layar TV di dinding",
          },
          {
            src: "/images/landing/zona-kelas-studio.jpg",
            caption: "Studio",
            alt: "Studio dengan meja kayu panjang berkaki baja dan lantai keramik putih",
          },
          {
            src: "/images/landing/zona-kelas-loker.jpg",
            caption: "Kelas dan loker",
            alt: "Ruang kelas memanjang dengan kursi kuliah berlengan, loker di dinding, dan TV di depan",
          },
          {
            src: "/images/landing/zona-kelas-carrel.jpg",
            caption: "Bilik belajar",
            alt: "Deretan bilik belajar berdinding kayu abu dengan kursi hitam",
          },
        ],
      },
      {
        icon: "lab",
        title: "Lab & Ruang Khusus",
        body: "Ngoding di lab Mac, debat ala PBB di lab MUN, sampai masak di lab dapur.",
        tags: ["Praktikum", "Auditorium"],
        tone: "from-emerald-400/50 to-teal-950/60",
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3; dipisah dari Ruang Kelas (ari 2026-12-14). */
        photos: [
          {
            src: "/images/landing/zona-kelas-lab-mac.jpg",
            caption: "Lab Mac",
            alt: "Lab komputer dengan meja putih panjang, deretan iMac, dan papan tulis berbingkai kuning",
          },
          {
            src: "/images/landing/zona-kelas-lab-komputer.jpg",
            caption: "Lab komputer",
            alt: "Lab komputer dengan bilik meja kayu berpanel merah dan monitor di tiap meja",
          },
          {
            src: "/images/landing/zona-kelas-lab-komputer-2.jpg",
            caption: "Lab komputer",
            alt: "Lab komputer dengan dinding aksen biru, bilik meja kayu berpanel merah, dan dinding partisi lipat",
          },
          {
            src: "/images/landing/zona-kelas-auditorium.jpg",
            caption: "Auditorium",
            alt: "Auditorium dengan deretan kursi teater biru, panggung, dan layar besar",
          },
          {
            src: "/images/landing/zona-kelas-lab-mun.jpg",
            caption: "Lab MUN",
            alt: "Lab Model United Nations dengan meja cincin, kursi hitam, plafon lingkaran hitam, dan tribun kursi",
          },
          {
            src: "/images/landing/zona-kelas-dapur.jpg",
            caption: "Lab dapur",
            alt: "Lab dapur dengan meja island, tudung asap, kulkas, dan lemari pendingin",
          },
        ],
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
