/** Angka pengaturan API dan sesi anonim, dikumpulkan di sini supaya mudah ditinjau. */

/**
 * Batas isi permintaan. Endpoint tulis hanya menerima kata kunci pendek; yang terpanjang,
 * /assistant, menerima dua pertanyaan, masing-masing paling banyak 300 karakter.
 */
export const MAX_BODY_BYTES = 2_048;

export const SESSION = {
  /** Umur sesi. Setelah lewat, kejadian baru membuat sesi baru yang tidak terhubung. */
  hours: 24,
  /** Sesi yang sudah berakhir selama ini dihapus beserta semua kejadiannya. */
  retentionDays: 30,
  /** Paling banyak sesi lama yang dihapus setiap kali sesi baru dibuat. */
  purgeBatch: 50,
} as const;

/**
 * Batas permintaan per menit.
 *
 * `perIp` dihitung di memori server: menahan banjir dari satu alamat, tetapi tiap
 * server Vercel punya hitungannya sendiri. Alamat IP tidak pernah disimpan atau
 * ditulis di log. Angkanya cukup untuk satu kelas di WiFi yang sama, yang terlihat
 * sebagai satu alamat. `newSessions` dan `perSession` dihitung dari isi database, jadi
 * berlaku di semua server; permintaan yang datang serentak bisa sedikit melewatinya.
 */
export const LIMITS = {
  windowMs: 60_000,
  perIp: { read: 120, write: 300, session: 60, ask: 60 },
  /** Sesi baru dari semua pengunjung digabung. */
  newSessions: 300,
  /** Kejadian per sesi, untuk tiap jenis (tur, absen, Ariya). */
  perSession: 30,
  /** Kejadian per sesi selama umurnya, untuk tiap jenis. */
  perSessionTotal: 300,
  /**
   * Paket gratis Supabase berisi 500 MB. Di atas ukuran ini kejadian anonim dan pertanyaan ke
   * Ariya tidak dicatat lagi, supaya sisanya tetap cukup untuk pendaftaran dan login.
   */
  databaseBytes: 300_000_000,
} as const;

/** Tanya Ariya (POST /api/v1/assistant). */
export const ASSISTANT_LIMITS = {
  /**
   * Pertanyaan per login (sesi), dihitung di memori server seperti `perIp`. Jatah hariannya
   * dijaga penyedia AI sendiri; kalau habis, Ariya menjawab dari teks yang sudah disiapkan.
   */
  perMinute: 6,
  perHour: 40,
  /** Satu percobaan ke penyedia AI. Setelah dua kali, dipakai teks yang sudah disiapkan. */
  timeoutMs: 8_000,
  /** Setelah ditolak penyedia AI (kuota habis, kunci salah, layanan mati), jeda sebelum mencoba lagi. */
  pauseMs: 60_000,
  /** Termasuk pikiran model sebelum menjawab, kalau ada. */
  answerTokens: 1_000,
  /** Huruf. Jawaban yang lebih panjang tidak dipakai. */
  answerLength: 1_500,
} as const;
