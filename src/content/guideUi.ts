import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import { ASSISTANT } from "./assistant";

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
