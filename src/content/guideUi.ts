import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import type { Translated } from "@/lib/locale";
import { ASSISTANT, ASSISTANT_EN } from "./assistant";

/**
 * Teks antarmuka panel Ariya. Terpisah dari isi menu (content/guide.ts) karena
 * isi menu baru dimuat saat panel dibuka, sedangkan teks ini harus ada sejak
 * awal (tombol, status memuat, pesan gagal).
 */
export const GUIDE_UI = {
  name: "Ariya",
  /** Disambung ke nama di tombol, hanya untuk pembaca layar. */
  buttonHint: "panduan kampus",
  role: "Panduan BINUSVERSE",
  intro: ACCOUNTS_ENABLED
    ? "Pilih topik, lalu pilih pertanyaan. Kalau tidak ada yang cocok, tulis pertanyaanmu di bawah, dalam bahasa Indonesia atau Inggris."
    : "Pilih topik, lalu pilih pertanyaan. Ariya menampilkan jawaban yang sudah disiapkan dari isi BINUSVERSE.",
  home: "Menu utama",
  back: "Kembali",
  close: "Tutup",
  breadcrumb: "Posisi di menu Ariya",
  questions: (n: number) => `${n} pertanyaan`,
  more: (category: string) => `Pertanyaan lain tentang ${category}`,
  source: "Sumber",
  draft: "Draf, belum ditinjau",
  external: "(buka di tab baru)",
  loading: "Memuat menu Ariya…",
  failed: "Menu Ariya gagal dimuat. Periksa koneksi internet, lalu coba lagi.",
  failedAgain: "Masih gagal. Muat ulang halaman untuk mencoba sekali lagi.",
  retry: "Coba lagi",
  reload: "Muat ulang halaman",
  /** Bertanya lewat ketikan perlu akun, jadi tanpa akun yang ada hanya menunya. */
  footer: ACCOUNTS_ENABLED
    ? ASSISTANT.footer
    : "Jawaban disiapkan dari isi situs ini. Ariya bukan layanan resmi BINUS.",
} as const;

/** Panel yang sama di landing berbahasa Inggris (/en). */
export const GUIDE_UI_EN: Translated<typeof GUIDE_UI> = {
  name: "Ariya",
  buttonHint: "campus guide",
  role: "BINUSVERSE guide",
  intro: ACCOUNTS_ENABLED
    ? "Pick a topic, then pick a question. If nothing fits, write your own question below, in English or Indonesian."
    : "Pick a topic, then pick a question. Ariya shows answers prepared from the content of BINUSVERSE.",
  home: "Main menu",
  back: "Back",
  close: "Close",
  breadcrumb: "Position in the Ariya menu",
  questions: (n) => `${n} ${n === 1 ? "question" : "questions"}`,
  more: (category) => `More questions: ${category}`,
  source: "Source",
  draft: "Draft, not reviewed yet",
  external: "(opens in a new tab)",
  loading: "Loading the Ariya menu…",
  failed: "The Ariya menu could not be loaded. Check your internet connection, then try again.",
  failedAgain: "It still failed. Reload the page to try one more time.",
  retry: "Try again",
  reload: "Reload the page",
  footer: ACCOUNTS_ENABLED
    ? ASSISTANT_EN.footer
    : "Answers are prepared from the content of this site. Ariya is not an official BINUS service.",
};
