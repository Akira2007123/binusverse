import type { TeleportSpotId } from "@/scene/campus/layout";

/**
 * Tur 5 titik bersama Ariya di /explore (F-06). Tiap titik memakai tempat yang
 * sama dengan menu Teleport, jadi `id` harus ada di TELEPORT_SPOTS.
 *
 * Aturan isi: narasi 2 sampai 4 kalimat dan hanya menyebut yang memang terlihat
 * di kampus 3D. Info kampus lain harus dari sumber yang sudah diperiksa.
 */
export type TourStop = { id: TeleportSpotId; name: string; text: string };

export const TOUR_STOPS: readonly TourStop[] = [
  {
    id: "plazaDepan",
    name: "Plaza depan",
    text: "Kita mulai dari plaza depan. Di depanmu ada menara 21 lantai, gedung tertinggi di kampus 3D ini. Setelah ini kita jalan ke kakinya, melewati huruf BINUS yang besar.",
  },
  {
    id: "terasLobi",
    name: "Teras lobi menara",
    text: "Di depanmu ada teras beratap di kaki menara. Coba lihat ke atas, menaranya terasa jauh lebih tinggi dari sini. Ruangan di dalamnya belum dipasang, jadi untuk sekarang kita lihat dari luar.",
  },
  {
    id: "dropoff",
    name: "Kanopi drop-off",
    text: "Yang bertiang tinggi itu kanopi drop-off, tempat kendaraan menurunkan penumpang. Letaknya di depan gedung selatan taman. Titik berikutnya ada di balik gedung ini.",
  },
  {
    id: "taman",
    name: "Taman BINUS",
    text: "Ini Taman BINUS, area terbuka di antara gedung utara dan gedung selatan. Dari sini kelihatan huruf BINUS yang kedua dan teras-teras bertingkat di sisi gedung.",
  },
  {
    id: "admission",
    name: "Gedung ADMISSION",
    text: "Titik terakhir kita gedung utara taman, enam lantai, dengan tulisan ADMISSION di lantai dasarnya. Admission artinya penerimaan mahasiswa baru.",
  },
];

const total = TOUR_STOPS.length;

/** Teks antarmuka tur. */
export const TOUR_UI = {
  label: "Tur bersama Ariya",
  start: "Mulai tur",
  /** Tur yang ditinggalkan di tengah jalan, dan tur yang sudah selesai. */
  resume: "Lanjutkan tur",
  restart: "Ulangi tur",
  total: `${total} titik`,
  progress: (n: number) => `Titik ${n} dari ${total}`,
  exit: "Keluar dari tur",
  jump: "Langsung ke sana",
  next: (name: string) => `Lanjut ke ${name}`,
  nextShort: "Lanjut",
  finish: "Selesaikan tur",
  doneTitle: "Tur selesai",
  doneBody: `Kamu sudah mengunjungi ${total} titik. Sekarang kamu bebas berjalan ke mana saja, atau coba simulasi absen di HP.`,
  tryPhone: "Coba simulasi absen",
  close: "Jelajahi bebas",
  /** Tombol keyboard: aksi utama, dan aksi kedua di kartu Ariya. */
  keyMain: "E",
  keySecond: "Q",
} as const;
