import type { TeleportSpotId } from "@/scene/campus/layout";

/**
 * Teks dan data contoh HP di dalam game. Aplikasinya tiruan (mock) yang tata
 * letaknya mengikuti aplikasi portal mahasiswa BinusMaya (label bahasa Inggris
 * seperti aslinya), untuk tur BinusVerse. Nama mata kuliah dibuat realistis,
 * tetapi semua nama orang, ID, foto, dan email fiktif (dianonimkan, ari
 * 2026-12-14). Tidak terhubung ke BinusMaya resmi; logo dan ikon asli tidak
 * dipakai.
 */
export const PHONE = {
  button: "HP",
  open: "buka HP di dalam game",
  close: "Tutup HP",
  shortcut: "P",
  dialogLabel: "HP kamu",
  closeHint: "Tekan P atau Esc untuk menutup",
  carrier: "BinusVerse",
  homeLabel: "Kembali ke layar utama",
  onlyApp: "HP simulasi · berisi 1 aplikasi",
  app: {
    name: "BinusMaya",
    badge: "Simulasi",
    openLabel: "Buka aplikasi BinusMaya (simulasi)",
    disclaimer:
      "Aplikasi tiruan untuk tur virtual BinusVerse. Semua nama dan data hanya contoh dan tidak terhubung ke BinusMaya resmi. WiFi kampus tidak diperiksa sungguhan.",
  },
} as const;

/** Mahasiswa contoh (fiktif). */
export const STUDENT = {
  name: "Calon Binusian",
  initials: "CB",
  binusianId: "BV-000-2026",
  studentId: "BV00000001",
  role: "Student Undergraduate",
  org: "BinusVerse · Simulasi",
  program: "Computer Science",
  semester: "2026, Odd Semester",
} as const;

/**
 * Tempat kuliah. Kalau ruangannya ada di kampus 3D, isi `area` (nama di AREAS,
 * absen hanya bisa di sana), `spot` (tujuan tombol teleport), dan `where`. Tanpa
 * `area`, absen bisa dicoba dari mana saja di kampus 3D: model kampus yang
 * sekarang baru bagian luar gedung, jadi belum ada ruang kelas untuk didatangi.
 */
export type Place = "r0512" | "r0510" | "library" | "online";

export const PLACES: Record<
  Place,
  { room: string; location: string; area?: string; spot?: TeleportSpotId; where?: string }
> = {
  r0512: {
    room: "R. 0512",
    location: "Alam Sutera Main Campus - R. 0512",
  },
  r0510: {
    room: "R. 0510",
    location: "Alam Sutera Main Campus - R. 0510",
  },
  library: {
    room: "Library",
    location: "Alam Sutera Main Campus - Library",
  },
  online: { room: "Zoom", location: "Online - Zoom Meeting" },
};

export type ClassKind = "onsite" | "online" | "virtual";

export const CLASS_KIND_LABEL: Record<ClassKind, string> = {
  onsite: "Onsite Class",
  online: "Online Class",
  virtual: "Virtual Class",
};

export type Course = {
  code: string;
  name: string;
  classCode: string;
  component: "LEC" | "LAB";
  credits: number;
  lecturers: string[];
  color: string;
  /** Topik per sesi, diulang bila sesinya lebih banyak. */
  topics: string[];
  /** Kehadiran sejauh ini (persen), untuk ringkasan kehadiran. */
  attendance: number;
};

export const COURSES: Course[] = [
  {
    code: "COMP6049001",
    name: "Algorithm Design and Analysis",
    classCode: "LM01",
    component: "LEC",
    credits: 4,
    lecturers: ["Budi Santoso", "Rina Kartika"],
    color: "#2563eb",
    topics: [
      "Asymptotic Analysis",
      "Divide and Conquer",
      "Greedy Algorithms",
      "Dynamic Programming",
      "Graph Search",
      "Shortest Paths",
      "Network Flow",
      "NP-Completeness",
    ],
    attendance: 96,
  },
  {
    code: "COMP6799001",
    name: "Database Technology",
    classCode: "LM01",
    component: "LEC",
    credits: 4,
    lecturers: ["Andi Wijaya", "Sari Puspita", "Dewi Lestari"],
    color: "#0891b2",
    topics: [
      "Database Environment",
      "Relational Algebra",
      "Advanced SQL",
      "Query Processing",
      "Indexing",
      "Transactions",
      "Concurency Control",
      "Recovery",
      "NoSQL Databases",
    ],
    attendance: 88,
  },
  {
    code: "SCIE6063001",
    name: "Computational Physics",
    classCode: "LM01",
    component: "LEC",
    credits: 4,
    lecturers: ["Hendra Gunawan"],
    color: "#7c3aed",
    topics: [
      "Numerical Errors",
      "Root Finding",
      "Numerical Differentiation",
      "Numerical Integration",
      "Ordinary Differential Equations",
      "Monte Carlo Methods",
      "Simulation Project",
    ],
    attendance: 92,
  },
  {
    code: "CHAR6015001",
    name: "Character Building: Agama",
    classCode: "LM01",
    component: "LEC",
    credits: 2,
    lecturers: ["Sri Wahyuni"],
    color: "#dc2626",
    topics: [
      "Agama dan Kemanusiaan",
      "Etika Digital",
      "Toleransi di Kampus",
      "Studi Kasus Kelompok",
    ],
    attendance: 83,
  },
];

export type ScheduleItem = {
  /** 1 = Senin sampai 6 = Sabtu. */
  day: number;
  start: string;
  end: string;
  code: string;
  kind: ClassKind;
  place: Place;
};

/**
 * Jadwal mingguan contoh (nama mata kuliah realistis, nama orang fiktif).
 * Sebagian besar di R. 0512 supaya di jam kuliah sering ada kelas yang bisa
 * diabsen di kampus 3D.
 */
export const SCHEDULE: ScheduleItem[] = [
  { day: 1, start: "11:20", end: "13:00", code: "COMP6799001", kind: "onsite", place: "r0512" },
  { day: 1, start: "13:20", end: "15:00", code: "COMP6049001", kind: "onsite", place: "r0512" },
  { day: 1, start: "15:20", end: "17:00", code: "COMP6049001", kind: "onsite", place: "r0512" },
  { day: 2, start: "07:20", end: "09:00", code: "SCIE6063001", kind: "onsite", place: "r0512" },
  { day: 2, start: "09:20", end: "11:00", code: "CHAR6015001", kind: "onsite", place: "r0510" },
  { day: 2, start: "19:20", end: "21:00", code: "COMP6799001", kind: "virtual", place: "online" },
  { day: 3, start: "09:20", end: "11:00", code: "COMP6799001", kind: "onsite", place: "library" },
  { day: 3, start: "13:20", end: "15:00", code: "SCIE6063001", kind: "onsite", place: "r0512" },
  { day: 4, start: "13:20", end: "15:00", code: "COMP6049001", kind: "onsite", place: "r0512" },
  { day: 4, start: "15:20", end: "17:00", code: "SCIE6063001", kind: "onsite", place: "r0512" },
  { day: 5, start: "07:20", end: "09:00", code: "SCIE6063001", kind: "online", place: "online" },
  { day: 5, start: "13:20", end: "15:00", code: "COMP6049001", kind: "onsite", place: "r0512" },
];

/** Semester dimulai sekian pekan sebelum pekan ini, jadi selalu tampak tengah semester. */
export const SEMESTER_WEEKS_BEFORE = 8;
export const SEMESTER_WEEKS = 14;

/** Tugas dan kuis; tenggat dihitung dari hari ini (dueInDays). */
export const ASSESSMENTS = [
  { code: "SCIE6063001", kind: "Quiz", title: "Numerical Integration", dueInDays: 2 },
  { code: "COMP6049001", kind: "Case Study", title: "Greedy vs DP", dueInDays: 6 },
  { code: "CHAR6015001", kind: "Assignment", title: "Refleksi Kelompok", dueInDays: 9 },
  { code: "COMP6799001", kind: "Project", title: "AOL", dueInDays: 31 },
  { code: "COMP6049001", kind: "Project", title: "AOL", dueInDays: 31 },
] as const;

export const MAILS = [
  {
    from: "Student Advisory (contoh)",
    subject: "Jadwal ujian akhir semester sudah terbit",
    when: "Mon 13:04",
  },
  { from: "Library (contoh)", subject: "Perpanjangan jam buka selama ujian", when: "Sat 17:53" },
] as const;

/** Unggahan forum contoh per mata kuliah. */
export const FORUM_POSTS: Record<string, { title: string; when: string }[]> = {
  COMP6049001: [
    { title: "(Optional) Exercise: Greedy vs Dynamic Programming", when: "1h" },
    { title: "Pembahasan Kuis 2", when: "3d" },
  ],
  COMP6799001: [{ title: "Contoh Soal Concurrency Control", when: "2d" }],
  SCIE6063001: [{ title: "Template Laporan Simulasi", when: "5d" }],
  CHAR6015001: [{ title: "Pembagian Kelompok Studi Kasus", when: "1w" }],
};

/** Teks antarmuka aplikasi (label seperti aplikasi aslinya, pesan simulasi berbahasa Indonesia). */
export const MAYA = {
  greeting: { morning: "Good morning,", afternoon: "Good afternoon,", evening: "Good evening," },
  apps: [
    { id: "neksus", label: "Neksus" },
    { id: "lms", label: "LMS" },
    { id: "academic", label: "Academic Services", isNew: true },
    { id: "beelingua", label: "Beelingua" },
    { id: "library", label: "Library" },
    { id: "activity", label: "Student Activity" },
    { id: "support", label: "Support" },
    { id: "more", label: "More" },
  ],
  ongoing: "Ongoing",
  upcoming: "Upcoming",
  takeAttendance: "Take Attendance",
  attended: "Attendance Recorded",
  assessment: "Assessment",
  upcomingCount: "upcoming",
  moreAssessments: (n: number) => `+${n} more assessments`,
  support: { title: "NEED A HAND?", body: "Contact us below!", button: "Get Support" },
  examPass: "Exam Pass",
  outlook: "Outlook Mail",
  attendanceSummary: "Attendance Summary",
  attendanceStatus: "Attendance Status",
  examEligibility: "Exam Eligibility",
  good: "Good",
  attention: "Attention",
  exceeded: "Exceeded",
  eligible: "Eligible",
  notEligible: "Not Eligible",
  schedule: "Schedule",
  today: "Today",
  noClass: "Tidak ada kelas di hari ini.",
  session: "Session",
  notifications: "Notifications",
  markAllRead: "Mark All Read",
  notifSource: "LMS - Undergraduate - BinusVerse",
  settings: "Settings",
  tagline: "Learn. Explore. Connect.",
  viewProfile: "View Profile",
  roleLabel: "Role",
  menu: [
    { id: "appearance", label: "Appearance" },
    { id: "password", label: "Change Password" },
    { id: "privacy", label: "Privacy Policy" },
    { id: "terms", label: "Terms & Conditions" },
    { id: "help", label: "Help and support" },
  ],
  about: "Tentang simulasi ini",
  logout: "Log out",
  classroom: "Classroom",
  facilitators: "Facilitators",
  classActions: {
    forum: "Forum",
    attendance: "Attendance",
    assessment: "Assessment",
    more: "More",
  },
  classMore: ["Syllabus", "People", "Gradebook"],
  start: "START",
  end: "END",
  deliveryMode: "DELIVERY MODE",
  thingsToDo: "Things to do in this session",
  wifiAttendance: "Wifi Attendance",
  vcAttendance: "Video Conference",
  material: "Learning Material",
  filter: {
    title: "Filter",
    learning: "Learning",
    program: "Undergraduate - BinusVerse",
    lms: "LMS",
    apply: "APPLY",
  },
  notInSim: "Fitur ini tidak tersedia di simulasi.",
  scanNotInSim: "Kamera pemindai tidak tersedia di simulasi.",
  roleNotInSim: "Simulasi ini hanya punya satu peran.",
  attendanceSheet: {
    successTitle: "Kehadiran tercatat",
    successBody: (room: string, time: string) =>
      `Kamu absen di ${room} pukul ${time}. Ini simulasi, bukan absensi resmi. Ruang kelasnya belum ada di kampus 3D, jadi kamu dianggap tersambung ke WiFi di mana saja di area kampus.`,
    failTitle: "Kamu belum di ruang kelas",
    failBody: (where: string) =>
      `Di simulasi ini, "tersambung ke WiFi kampus" berarti berdiri di dalam ruangannya. Pergi ke ${where} di kampus 3D, lalu buka HP dan coba lagi.`,
    teleport: (room: string) => `Teleport ke ${room}`,
    online: "Kelas online: kehadiran tercatat lewat video conference.",
    /** Absen dicoba sebelum kelasnya dimulai: tetap boleh, tetapi diberi tahu dengan jujur. */
    earlyTitle: "Latihan absen berhasil",
    earlyBody: (start: string) =>
      `Kelas ini baru mulai ${start}. Di aplikasi aslinya, absen baru dibuka saat kelas berlangsung. Ini simulasi, bukan absensi resmi.`,
    ok: "OK",
  },
  examPassBody: "Kartu ujian contoh. Di aplikasi aslinya, kartu ini ditunjukkan ke pengawas ujian.",
  examPassNote: "SIMULASI · bukan kartu ujian resmi",
  supportBody: "Di aplikasi aslinya, menu ini menghubungkan kamu ke layanan bantuan mahasiswa.",
  libraryBody:
    "Perpustakaan belum ada di kampus 3D ini. Fotonya bisa dilihat di halaman utama, bagian Student Life.",
  lmsTitle: "Pilih kelas",
} as const;
