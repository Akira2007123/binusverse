/** Teks chat menu Support di HP dalam game. Halaman admin memakai ADMIN.messages. */

/** Sama dengan MESSAGE_LENGTH di auth_service/settings.py. */
export const MESSAGE_LENGTH = 1000;

export const SUPPORT = {
  title: "Support",
  subtitle: "Chat dengan pengelola BINUSVERSE",
  other: "Pengelola",
  back: "Kembali",
  notice:
    "Bagian ini sungguhan, bukan simulasi. Pesanmu dibaca pengelola BINUSVERSE, seorang mahasiswa, bukan layanan resmi BINUS. Balasannya muncul di sini dan bisa butuh waktu. Jangan kirim kata sandi atau kode.",
  privacy: "Pemberitahuan privasi",
  loading: "Memuat pesan…",
  empty: "Belum ada pesan. Tulis pertanyaan atau masalahmu di bawah.",
  signIn: "Login lagi di tab baru",
  off: "Chat ini perlu akun, dan akun sedang dimatikan di situs ini.",
  unread: (n: number) => `${n} balasan baru`,
  /** Tombol P tidak menutup HP selama chatnya terbuka. */
  closeHint: "Tekan Esc untuk menutup",
} as const;

/** Dipakai di HP dan di halaman admin. */
export const CHAT = {
  label: "Isi percakapan",
  you: "Kamu",
  older: "Pesan yang lebih lama tidak ditampilkan.",
  input: "Tulis pesan",
  send: "Kirim",
  sending: "Mengirim…",
  length: (n: number, max: number) => `${n}/${max}`,
} as const;
