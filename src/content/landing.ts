import { EXPLORER } from "@/content/explorer";
import { TELEPORT } from "@/content/teleport";
import { ACCOUNTS_ENABLED, REGISTRATION_OPEN } from "@/lib/authApi";
import type { Translated } from "@/lib/locale";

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

/** Jumlah tempat di menu Teleport /explore, supaya angka di landing selalu sesuai isi kampus 3D. */
export const SPOT_COUNT = TELEPORT.groups.reduce((n, g) => n + g.spots.length, 0);

/** Fakultas dan program studi S1 di kampus Alam Sutera, untuk Explore Majors. */
const SCHOOLS = [
  {
    name: "School of Computer Science",
    short: "Computer Science",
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
] as const;

/** Jumlah program studi, supaya angkanya di semua kalimat selalu sesuai daftar di atas. */
export const PROGRAM_COUNT = SCHOOLS.reduce((n, school) => n + school.majors.length, 0);

/** Cara masuk kampus 3D di langkah pertama How It Works, sesuai keadaan akun. */
const ENTRY_STEP = REGISTRATION_OPEN
  ? "lalu login. Belum punya akun? Daftar dulu, gratis."
  : ACCOUNTS_ENABLED
    ? "lalu login dengan akunmu."
    : "tanpa daftar akun.";

/**
 * Teks landing page (F-01). Semua teks UI dikumpulkan di src/content/.
 * Yang diubah di sini diubah juga di landing.en.ts, versi bahasa Inggrisnya.
 */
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
  /** Nama tautan logo di header, untuk pembaca layar. */
  toTop: "BINUSVERSE, ke atas halaman",
  /** Nama kelompok tombol bendera, untuk pembaca layar. */
  languages: "Pilih bahasa",
  eyebrow: "Untuk calon mahasiswa BINUS",
  title: "Rasakan kampus masa depanmu,",
  titleAccent: "sebelum hari pertama kuliah.",
  /** Kalimat pertama menjawab "ini apa?", kalimat kedua "aku bisa apa?". */
  subtitle:
    "BINUSVERSE membantu kamu mengenal BINUS @Alam Sutera langsung dari browser: lihat foto asli fasilitas kampus, cari jurusan, dan coba simulasi absen kuliah, tanpa harus datang ke kampus.",
  /**
   * Status kampus 3D di hero. Lingkup proyek (ari, 15 Des 2026): kampus 3D masih
   * dikembangkan dan tidak boleh terkesan selesai; fitur web lainnya sudah jadi.
   */
  heroStatus: "Kampus 3D masih versi awal dan terus dikembangkan.",
  cta: "Masuk Kampus",
  /**
   * Notif saat tombol Masuk Kampus diklik (teks dari ari, 15 Des 2026). Selama akun
   * aktif (NEXT_PUBLIC_ACCOUNTS), tombolnya membuka /explore setelah login.
   */
  ctaNotice: "Sedang dalam tahap pengembangan dan optimizing 3D",
  ctaNoticeClose: "Tutup notifikasi",
  /** Tombol kedua: menuju langkah-langkah memakai BINUSVERSE (#cara). */
  ctaSecondary: "Lihat cara kerjanya",
  skipLink: "Langsung ke isi halaman",
  zonesLabel: "Zona yang bisa dijelajahi",
  /**
   * Foto gedung di hero. Sementara foto asli, bukan tangkapan layar kampus 3D:
   * rancangan 3D belum selesai (ari, 15 Des 2026). Visual 3D dipasang lagi
   * setelah zona 3D Week 2 selesai (checklist Week 3); tangkapan layarnya
   * tersimpan di commit ae7480b (public/images/landing/3d-*.jpg).
   */
  heroPhoto: {
    src: "/images/landing/gedung-alam-sutera.jpg",
    alt: "Gedung tinggi kampus BINUS @Alam Sutera dengan pohon palem di depannya",
    caption: "Kampus BINUS @Alam Sutera, Tangerang",
  },
  /** Foto gedung untuk latar ajakan terakhir (dekoratif). */
  ctaPhoto: "/images/landing/gedung-alam-sutera.jpg",

  tour: {
    eyebrow: SECTION.tour,
    title: "Lima zona kampus yang sedang dibangun dalam 3D",
    body: `Kenali dulu lima zona ini lewat foto kampus asli. Versi awal kampus 3D-nya baru gedung dari luar: jalan bebas, atau buka menu Teleport untuk pindah ke ${SPOT_COUNT} tempat.`,
    /** Zona n (bukan "checkpoint": tur berpemandu belum ada di /explore). */
    stopLabel: "Zona",
    totalLabel: "Total sekitar 10 menit",
    minuteLabel: "menit",
    /** Status pengembangan: kampus 3D masih dikerjakan (ari, 14-15 Des 2026), jadi landing tidak boleh terkesan sudah selesai. */
    devNote:
      "Status: kampus 3D masih dalam pengembangan. Foto di atas adalah kampus asli; bentuk gedung di versi 3D belum sama persis, dan ruangan di dalamnya belum dipasang.",
    /** Ringkasan tiap zona, urut sesuai ZONES. Menit = perkiraan waktu melihat-lihat. */
    stops: {
      lobby: {
        minutes: 2,
        body: "Pintu masuk, lobi berpilar, dan atrium.",
        photo: "/images/landing/zona-lobi-pintu-kaca.jpg",
        photoAlt:
          "Pintu masuk gedung BINUS @Alam Sutera berdinding kaca dengan tanaman pot di kiri kanan pintu",
      },
      koridor: {
        minutes: 1,
        body: "Koridor berloker dan lift lobby menuju ruang-ruang lain.",
        photo: "/images/landing/zona-lift-lobby.jpg",
        photoAlt:
          "Lift lobby kampus dengan dinding marmer, deretan pintu lift, dan layar informasi di ujung lorong",
      },
      perpustakaan: {
        minutes: 2,
        body: "Rak buku, meja belajar, dan sudut baca yang tenang.",
        photo: "/images/landing/zona-perpustakaan.jpg",
        photoAlt: "Perpustakaan kampus dengan rak buku dan meja belajar",
      },
      outdoor: {
        minutes: 2,
        body: "Selasar beratap, taman BINUS, dan area drop-off.",
        photo: "/images/landing/zona-outdoor.jpg",
        photoAlt:
          "Taman kampus dengan jalan setapak batu, huruf BINUS warna-warni, dan gedung bertanaman rambat",
      },
      kelas: {
        minutes: 3,
        body: "Ruang kuliah dengan papan tulis dan kursi kuliah.",
        photo: "/images/landing/zona-kelas.jpg",
        photoAlt: "Ruang kelas dengan kursi kuliah warna-warni dan papan tulis",
      },
    },
  },

  simulation: {
    eyebrow: SECTION.simulation,
    /** Kalimat dari brief ari (20 Des 2026): "Experience a demonstration of a student attendance flow." UI MVP berbahasa Indonesia. */
    title: "Coba demonstrasi alur absensi mahasiswa",
    body: "Di kelas BINUS, kehadiran dicatat lewat aplikasi saat kamu tersambung ke WiFi kampus. Di BINUSVERSE kamu bisa mencoba alurnya dengan HP di dalam game.",
    stepLabel: "Langkah",
    /** Urutan sesuai alur asli di /explore (HP di HUD, aplikasi BinusMaya tiruan). */
    steps: [
      {
        icon: "door",
        title: "Masuk ke kampus 3D",
        body: "Ruang kelasnya belum dipasang di kampus 3D, jadi absen bisa dicoba dari mana saja di area kampus.",
      },
      {
        icon: "phone",
        title: "Buka HP, pilih kelasnya",
        body: "Ketuk tombol HP (atau tekan P), buka BinusMaya, lalu pilih kelas yang sedang berlangsung.",
      },
      {
        icon: "check",
        title: "Ambil absen",
        body: "Ketuk Take Attendance, lalu kehadiran contohmu langsung tercatat di aplikasi tiruan itu.",
      },
    ],
    /** Label badge di mockup, sama dengan badge aplikasi di dalam game. */
    mockBadge: "SIMULASI",
    /** Data contoh untuk mockup layar kelas (bukan data asli). Label mengikuti aplikasi di /explore. */
    mock: {
      clock: "07.25",
      classCode: "XX01 - LEC",
      course: "Contoh Mata Kuliah",
      sessionTitle: "Pertemuan 1: Pengenalan",
      start: "1 Sep 2026 · 07.20",
      end: "1 Sep 2026 · 09.00",
      mode: "Onsite · Ruang Kelas",
      wifiStatus: "Attendance Recorded · 07.25",
      task: "Tugas contoh",
      taskDue: "Tenggat 2 minggu lagi",
      footnote: "Demonstrasi, data contoh",
    },
    /** Keterangan di bawah mockup: gambar ini hanya pratinjau, bukan aplikasi yang bisa dipakai di landing. */
    mockCaption:
      "Gambar ini hanya contoh tampilan aplikasi BinusMaya tiruan di dalam game. Untuk mencoba absennya, buka HP di kampus 3D.",
    /** Batasan simulasi, ditampilkan sebagai daftar supaya tiap poin jelas (brief ari 20 Des 2026). */
    limits: {
      title: "Penting: ini hanya demonstrasi",
      items: [
        "Bukan absensi resmi BINUS. Tidak ada kehadiran yang benar-benar tercatat.",
        "Tidak terhubung ke BinusMaya. Aplikasi di dalam game adalah tiruan dengan data contoh.",
        "Tidak memeriksa WiFi kampus sungguhan. Di simulasi, kamu dianggap tersambung selama berada di kampus 3D.",
        ACCOUNTS_ENABLED
          ? "Tidak meminta NIM, akun BINUS, atau kata sandi BINUS."
          : "Tidak meminta login, nama, atau data akun apa pun.",
      ],
    },
  },

  studentLife: {
    eyebrow: SECTION.studentLife,
    title: "Kenali tempat yang akan jadi keseharianmu",
    body: "Foto asli fasilitas kampus Alam Sutera. Pilih tempat, lalu geser foto atau klik foto kecil untuk melihat sudut lainnya.",
    photoUnavailable: "Foto belum bisa dimuat",
    placesLabel: "Pilih tempat",
    photosLabel: "foto",
    items: [
      {
        id: "entrance-lobby",
        icon: "door",
        title: "Entrance & Lobby",
        body: "Ini tempat yang bakal kamu lewati tiap pagi. Sambil nunggu teman, kamu bisa duduk di sofa lobi, lalu jalan bareng sebelum masuk kelas.",
        tags: ["Lobi & atrium", "Taman & selasar"],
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
        id: "perpustakaan",
        icon: "book",
        title: "Perpustakaan",
        body: "Butuh tempat sepi buat belajar sendiri? Ada ruang baca yang tenang. Mau kerja kelompok? Pakai learning space. Kalau mau pinjam buku, tinggal ke meja peminjaman.",
        tags: ["Ruang baca", "Learning space"],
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
        id: "ruang-kelas",
        icon: "class",
        title: "Ruang Kelas",
        body: "Di sinilah kamu bakal paling sering duduk. Dari kelas biasa buat belajar, ruang diskusi buat kerja kelompok, sampai auditorium. Absennya lewat aplikasi, cukup saat HP-mu tersambung ke WiFi kampus.",
        tags: ["Auditorium", "Absen WiFi"],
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
            src: "/images/landing/zona-kelas-auditorium.jpg",
            caption: "Auditorium",
            alt: "Auditorium dengan deretan kursi teater biru, panggung, dan layar besar",
          },
          {
            src: "/images/landing/zona-kelas-lab-mun.jpg",
            caption: "Ruang MUN",
            alt: "Ruang Model United Nations dengan meja cincin, kursi hitam, plafon lingkaran hitam, dan tribun kursi",
          },
        ],
      },
      {
        id: "lab-ruang-khusus",
        icon: "lab",
        title: "Lab & Ruang Khusus",
        body: "Tempat praktik sesuai jurusanmu. Kamu bisa ngoding di lab komputer atau lab Mac, sampai lab dapur dan kimia untuk melakukan penelitian.",
        tags: ["Lab praktikum", "Penelitian"],
        /** Foto asli kiriman ari (referensi-ruangan), dipotong 4:3; dipisah dari Ruang Kelas (ari 2026-12-14). Bilik belajar pindah ke sini, auditorium dan ruang MUN ke Ruang Kelas (ari 2026-12-15). */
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
            src: "/images/landing/zona-kelas-carrel.jpg",
            caption: "Bilik belajar",
            alt: "Deretan bilik belajar berdinding kayu abu dengan kursi hitam",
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
    body: `${PROGRAM_COUNT} program studi di kampus Alam Sutera. Cari nama jurusan atau fakultas, atau pilih fakultas di bawah.`,
    searchLabel: "Cari program studi",
    searchPlaceholder: "Cari jurusan atau fakultas, misalnya Design",
    filterLabel: "Filter fakultas",
    all: "Semua",
    empty: "Tidak ada program studi yang ditemukan untuk",
    /** Disambung ke `empty` saat filter fakultas aktif: "... untuk "x" di fakultas Design." */
    emptyInFilter: "di fakultas",
    emptyHint: "Coba kata kunci lainnya, misalnya:",
    emptySuggestions: ["Computer Science", "Business", "Design"],
    reset: "Tampilkan semua jurusan",
    /** Tombol kecil di samping jumlah hasil saat ada kata kunci atau filter. */
    clear: "Hapus pencarian & filter",
    /** Untuk satu, dan untuk lebih dari satu. */
    perSchool: ["prodi", "prodi"],
    /** Jenjang semua program di daftar ini (daftar S1 kampus Alam Sutera). */
    degree: "S1",
    newTab: "(buka di tab baru)",
    count: ["program studi", "program studi"],
    schools: SCHOOLS,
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
    /** Sesuai pengalaman asli di /explore saat ini (lihat juga content/explorer.ts). */
    steps: [
      {
        icon: "click",
        title: "Klik Masuk Kampus",
        body: `Buka dari browser HP atau laptop, ${ENTRY_STEP} Tunggu kampus selesai dimuat; di HP, putar layar ke posisi miring.`,
        hint: "Lama memuat tergantung koneksi",
      },
      {
        icon: "walk",
        title: "Jelajahi kampus",
        body: `Jalan bebas ke mana saja, atau buka menu Teleport untuk langsung pindah ke ${SPOT_COUNT} tempat.`,
        hint: "Kampus 3D masih versi awal",
        /** Tombol di laptop (sama dengan panel Kontrol di /explore); HP memakai teks `touch`. */
        keys: [
          { keys: ["W", "A", "S", "D"], label: "jalan" },
          { keys: ["T"], label: "teleport" },
        ],
        touch: "HP: joystick di layar, tombol Teleport di atas",
      },
      {
        icon: "phone",
        title: "Coba simulasi absen",
        body: "Buka HP di dalam game dan ambil absen lewat aplikasi BinusMaya tiruan.",
        keys: [{ keys: ["P"], label: "buka HP" }],
        touch: "HP: ketuk tombol HP di atas layar",
        hint: "Simulasi, bukan absensi resmi",
      },
    ],
  },

  /** Penutup: ajakan + hal praktis sebelum masuk (bukan mengulang isi hero). */
  finalCta: {
    eyebrow: "Siap?",
    title: "Masuk sekarang, mulai dari plaza depan.",
    body: "Coba kampus 3D versi awal: setelah dimuat, kamu langsung berdiri di plaza depan menara. Pakai menu Teleport kalau ingin langsung ke tempat tertentu.",
    perks: [
      "Laptop: WASD + mouse",
      "HP: joystick, layar miring",
      `Teleport ke ${SPOT_COUNT} tempat`,
    ],
  },

  theme: {
    toLight: "Ganti ke mode terang",
    toDark: "Ganti ke mode gelap",
  },

  footer: {
    tagline:
      "Kenalan dengan kampus BINUS @Alam Sutera sebelum kuliah. Kampus 3D-nya masih dikembangkan.",
    madeBy: "Dibuat oleh mahasiswa BINUS Computer Science",
    linksTitle: "Jelajahi",
    backToTop: "Kembali ke atas",
    menu: "Menu",
    closeMenu: "Tutup menu",
    /** Nama daftar tautan di dalam panel menu. */
    menuNav: "Bagian halaman",
    /** Titik-titik di tepi kanan, untuk pembaca layar. */
    sidebarNav: "Navigasi samping",
    year: "2026",
    /** Versi dari package.json, ditambah status pengembangan. */
    status: "tahap pengembangan, kampus 3D versi awal",
    versionLabel: "Versi",
  },

  /** Sama dengan yang tampil di /explore. */
  unsupported: EXPLORER.fallback.unsupportedBody,
  disclaimer:
    "Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D masih dalam pengembangan dan bersifat konseptual, bukan denah resmi.",
} as const;

export type LandingText = Translated<typeof LANDING>;

/** Isi terakhir di hero, dipakai juga oleh jawaban Ariya tentang biaya. */
export const FREE = {
  value: "Gratis",
  label: ACCOUNTS_ENABLED ? "tanpa instalasi" : "tanpa akun & instalasi",
};

/**
 * Angka di hero, dihitung dari isi halaman: hanya fitur yang sudah selesai
 * (Explore Majors, Student Life), bukan kampus 3D yang masih dikembangkan.
 */
export const HERO_STATS = [
  { value: String(PROGRAM_COUNT), label: "program studi" },
  {
    value: String(LANDING.studentLife.items.reduce((n, item) => n + item.photos.length, 0)),
    label: "foto kampus asli",
  },
  FREE,
];
