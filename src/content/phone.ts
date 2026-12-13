/**
 * Teks dan data contoh HP di dalam game. Aplikasinya tiruan (mock) bergaya
 * portal mahasiswa untuk tur BinusVerse: semua data di sini fiktif dan tidak
 * terhubung ke BinusMaya resmi milik BINUS.
 */
export const PHONE = {
  button: "HP",
  open: "Buka HP",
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
      "Aplikasi tiruan untuk tur virtual BinusVerse. Semua data hanya contoh dan tidak terhubung ke BinusMaya resmi.",
  },
} as const;

export const MAYA_TABS = [
  { id: "beranda", label: "Beranda" },
  { id: "jadwal", label: "Jadwal" },
  { id: "kuliah", label: "Kuliah" },
  { id: "profil", label: "Profil" },
] as const;

/** Profil mahasiswa contoh (fiktif). */
export const STUDENT = {
  name: "Calon Binusian",
  shortName: "Binusian",
  id: "BV-2026-0001",
  major: "Computer Science",
  faculty: "School of Computer Science",
  campus: "Alam Sutera",
  semester: "Semester 1 · 2026/2027 Ganjil",
  advisor: "Dr. Rina Kartika (contoh)",
  stats: [
    { label: "SKS diambil", value: "18" },
    { label: "Kehadiran", value: "96%" },
    { label: "IPK", value: "3,72" },
  ],
} as const;

export type Course = {
  code: string;
  name: string;
  credits: number;
  lecturer: string;
  /** Sesi yang sudah lewat dari total sesi. */
  session: number;
  totalSessions: number;
  attendance: number;
  nextTopic: string;
  task?: { title: string; due: string };
  color: string;
};

export const COURSES: Course[] = [
  {
    code: "CS-101",
    name: "Algoritma dan Pemrograman",
    credits: 4,
    lecturer: "Budi Santoso, M.Kom.",
    session: 9,
    totalSessions: 13,
    attendance: 100,
    nextTopic: "Array dua dimensi dan pencarian biner",
    task: { title: "Tugas 4: program antrean kantin", due: "Jumat, 23.59" },
    color: "#2563eb",
  },
  {
    code: "CS-103",
    name: "Matematika Diskrit",
    credits: 4,
    lecturer: "Dewi Lestari, Ph.D.",
    session: 8,
    totalSessions: 13,
    attendance: 92,
    nextTopic: "Relasi rekurensi",
    task: { title: "Kuis 3 (online)", due: "Rabu, 20.00" },
    color: "#7c3aed",
  },
  {
    code: "CS-105",
    name: "Pengantar Sistem Komputer",
    credits: 4,
    lecturer: "Andi Wijaya, M.T.",
    session: 9,
    totalSessions: 13,
    attendance: 100,
    nextTopic: "Memori cache dan virtual memory",
    color: "#0891b2",
  },
  {
    code: "GE-110",
    name: "Pendidikan Karakter: Pancasila",
    credits: 2,
    lecturer: "Sri Wahyuni, M.Pd.",
    session: 7,
    totalSessions: 13,
    attendance: 86,
    nextTopic: "Pancasila sebagai etika di dunia digital",
    task: { title: "Refleksi kelompok", due: "Senin, 12.00" },
    color: "#dc2626",
  },
  {
    code: "EN-120",
    name: "English for Academic Purposes",
    credits: 2,
    lecturer: "Michael Tan, M.A.",
    session: 9,
    totalSessions: 13,
    attendance: 100,
    nextTopic: "Writing a short research summary",
    color: "#059669",
  },
  {
    code: "GS-150",
    name: "Kuliah Umum: Teknologi & Diplomasi Digital",
    credits: 2,
    lecturer: "Tim Dosen Hubungan Internasional",
    session: 5,
    totalSessions: 7,
    attendance: 100,
    nextTopic: "Simulasi sidang: tata kelola data lintas negara",
    color: "#ea580c",
  },
];

export type ScheduleItem = {
  /** Indeks hari: 1 = Senin sampai 6 = Sabtu. */
  day: number;
  start: string;
  end: string;
  code: string;
  classCode: string;
  room: string;
  mode: "Onsite" | "Online";
  kind: "Teori" | "Praktikum" | "Seminar";
};

export const SCHEDULE: ScheduleItem[] = [
  {
    day: 1,
    start: "07.20",
    end: "09.00",
    code: "CS-101",
    classCode: "LA01",
    room: "R. 0512",
    mode: "Onsite",
    kind: "Teori",
  },
  {
    day: 1,
    start: "09.20",
    end: "11.00",
    code: "GE-110",
    classCode: "LB03",
    room: "R. 0512",
    mode: "Onsite",
    kind: "Teori",
  },
  {
    day: 1,
    start: "13.20",
    end: "15.00",
    code: "EN-120",
    classCode: "LC02",
    room: "Zoom",
    mode: "Online",
    kind: "Teori",
  },
  {
    day: 2,
    start: "09.20",
    end: "11.00",
    code: "CS-103",
    classCode: "LA01",
    room: "R. 0512",
    mode: "Onsite",
    kind: "Teori",
  },
  {
    day: 2,
    start: "11.20",
    end: "13.00",
    code: "CS-105",
    classCode: "LA01",
    room: "R. 0512",
    mode: "Onsite",
    kind: "Teori",
  },
  {
    day: 3,
    start: "07.20",
    end: "09.00",
    code: "CS-101",
    classCode: "LA01",
    room: "Lab Komputer",
    mode: "Onsite",
    kind: "Praktikum",
  },
  {
    day: 3,
    start: "15.20",
    end: "17.00",
    code: "GS-150",
    classCode: "GS01",
    room: "R. 0510 (IR Room)",
    mode: "Onsite",
    kind: "Seminar",
  },
  {
    day: 4,
    start: "09.20",
    end: "11.00",
    code: "CS-103",
    classCode: "LA01",
    room: "Zoom",
    mode: "Online",
    kind: "Teori",
  },
  {
    day: 4,
    start: "13.20",
    end: "15.00",
    code: "CS-105",
    classCode: "LA01",
    room: "R. 0512",
    mode: "Onsite",
    kind: "Teori",
  },
  {
    day: 5,
    start: "07.20",
    end: "09.00",
    code: "EN-120",
    classCode: "LC02",
    room: "Library · Ruang Diskusi",
    mode: "Onsite",
    kind: "Teori",
  },
  {
    day: 5,
    start: "10.20",
    end: "12.00",
    code: "GE-110",
    classCode: "LB03",
    room: "Zoom",
    mode: "Online",
    kind: "Teori",
  },
  {
    day: 6,
    start: "09.20",
    end: "11.00",
    code: "GS-150",
    classCode: "GS01",
    room: "R. 0510 (IR Room)",
    mode: "Onsite",
    kind: "Seminar",
  },
];

export const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
export const DAYS_LONG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export const ANNOUNCEMENTS = [
  {
    tag: "Akademik",
    title: "Ujian tengah semester mulai pekan depan",
    body: "Cek ruang dan jam ujian di menu Jadwal. Bawa kartu mahasiswa.",
    when: "2 jam lalu",
  },
  {
    tag: "Library",
    title: "Library buka sampai 21.00 selama masa ujian",
    body: "Ruang diskusi bisa dipesan di meja sirkulasi lantai dasar.",
    when: "Kemarin",
  },
  {
    tag: "Kegiatan",
    title: "Pendaftaran UKM dibuka",
    body: "Ada 40+ UKM, dari robotik sampai paduan suara. Datang ke atrium hari Sabtu.",
    when: "3 hari lalu",
  },
] as const;

export const MAYA_TEXT = {
  greeting: {
    pagi: "Selamat pagi",
    siang: "Selamat siang",
    sore: "Selamat sore",
    malam: "Selamat malam",
  },
  location: "Lokasi kamu di kampus",
  nextClass: "Kelas berikutnya",
  noClassToday: "Tidak ada kelas lagi hari ini",
  tomorrow: "Besok",
  quick: "Menu cepat",
  announcements: "Pengumuman",
  scheduleTitle: "Jadwal kuliah",
  scheduleEmpty: "Libur, tidak ada kelas.",
  coursesTitle: "Mata kuliah semester ini",
  session: "Sesi",
  attendance: "Kehadiran",
  nextTopic: "Topik sesi berikutnya",
  task: "Tugas",
  lecturer: "Dosen",
  credits: "SKS",
  profileTitle: "Profil mahasiswa",
  studentId: "ID contoh",
  advisor: "Dosen pembimbing",
  about: "Tentang aplikasi ini",
} as const;
