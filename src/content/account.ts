/** Teks halaman akun pengunjung (/daftar, /masuk, /lupa-sandi, /akun). */

import type { Translated } from "@/lib/locale";

/** Dipakai juga oleh halaman admin. */
export const AUTH_UI = {
  show: "Tampilkan",
  hide: "Sembunyikan",
  back: "Kembali ke BINUSVERSE",
  offline: "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
  /** Jawaban yang bukan dari layanan akun, misalnya dari firewall Vercel. */
  crowded: "Terlalu banyak permintaan dari jaringan ini. Tunggu satu menit, lalu coba lagi.",
  unavailable: "Layanan akun sedang tidak tersedia. Coba lagi nanti.",
  password: "Kata sandi",
} as const;

export const ACCOUNT = {
  metaTitle: "Akun · BINUSVERSE",
  metaDescription: "Akun BINUSVERSE, proyek independen mahasiswa. Bukan akun resmi BINUS.",
  /** Landing: tombol di navbar, hero, dan menu. */
  nav: {
    register: "Daftar",
    signIn: "Login",
    account: "Akun saya",
    required: "Kampus 3D perlu akun, gratis.",
    closed: "Pendaftaran ditutup. Kampus 3D untuk yang sudah punya akun.",
    ready: "Kamu sudah login.",
  },
  independent: "BINUSVERSE proyek independen mahasiswa. Ini bukan akun atau pendaftaran BINUS.",
  register: {
    title: "Daftar akun",
    name: "Nama lengkap",
    email: "Email Gmail",
    emailHint: "Harus @gmail.com. Kode pendaftaran dikirim ke sini.",
    phone: "Nomor telepon",
    school: "Asal sekolah",
    passwordHint:
      "Minimal 8 karakter, dengan huruf besar, huruf kecil, angka, dan karakter spesial seperti ! atau @.",
    consent: "Aku setuju data ini disimpan sesuai",
    privacy: "pemberitahuan privasi",
    newTab: "(buka di tab baru)",
    honeypot: "Kosongkan kolom ini",
    submit: "Kirim kode ke emailku",
    sending: "Mengirim…",
    haveAccount: "Sudah punya akun?",
    signIn: "Login",
    closed: "Pendaftaran sedang ditutup. Akun yang sudah ada tetap bisa dipakai.",
  },
  code: {
    title: "Masukkan kode",
    sentTo: "Kode 8 angka dikirim ke",
    hint: "Berlaku 15 menit. Kalau belum ada, cek folder Spam.",
    code: "Kode",
    codeFormat: "8 angka dari email",
    submit: "Buat akun",
    sending: "Memeriksa…",
    resend: "Kirim kode baru",
    resent: "Kode baru sudah dikirim. Pakai kode dari email terbaru.",
    edit: "Ubah data",
    refill: "Isi ulang data",
  },
  signIn: {
    title: "Login",
    /** Tampil saat dialihkan dari /explore. */
    forCampus: "Login dulu untuk membuka kampus 3D.",
    forCampusNew: "Login dulu untuk membuka kampus 3D. Belum punya akun? Daftar dulu, gratis.",
    email: "Email Gmail",
    submit: "Login",
    sending: "Memeriksa…",
    forgot: "Lupa kata sandi",
    noAccount: "Belum punya akun?",
    register: "Daftar",
  },
  reset: {
    title: "Lupa kata sandi",
    note: "Tulis email akunmu. Kode untuk membuat kata sandi baru dikirim ke sana.",
    email: "Email Gmail",
    send: "Kirim kode",
    sending: "Mengirim…",
    newPassword: "Kata sandi baru",
    submit: "Ganti kata sandi",
    saving: "Menyimpan…",
    edit: "Ubah email",
  },
  home: {
    title: "Akun saya",
    loading: "Memuat akun…",
    name: "Nama",
    email: "Email",
    phone: "Nomor telepon",
    school: "Asal sekolah",
    since: "Terdaftar",
    agreed: "Setuju privasi",
    enterCampus: "Masuk Kampus",
    logout: "Logout",
    loggingOut: "Mengeluarkan…",
    retry: "Coba lagi",
  },
} as const;

/** ACCOUNT.nav di landing berbahasa Inggris. Halaman tujuannya masih berbahasa Indonesia. */
export const ACCOUNT_NAV_EN: Translated<typeof ACCOUNT.nav> = {
  register: "Sign up",
  signIn: "Log in",
  account: "My account",
  required:
    "The 3D campus needs a free account. The account pages and the 3D campus are in Indonesian.",
  closed:
    "Sign-up is closed. The 3D campus is for people who already have an account. The login page and the 3D campus are in Indonesian.",
  ready: "You are logged in. Your account page and the 3D campus are in Indonesian.",
};
