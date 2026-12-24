/** Angka pengaturan API dan sesi anonim, dikumpulkan di sini supaya mudah ditinjau. */

/** Batas isi permintaan. Semua endpoint tulis hanya menerima beberapa kata kunci pendek. */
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
  perIp: { read: 120, write: 300, session: 60 },
  /** Sesi baru dari semua pengunjung digabung. */
  newSessions: 300,
  /** Kejadian per sesi, untuk tiap jenis (tur, absen, Ariya). */
  perSession: 30,
  /** Kejadian per sesi selama umurnya, untuk tiap jenis. */
  perSessionTotal: 300,
  /**
   * Paket gratis Supabase berisi 500 MB. Di atas ukuran ini kejadian anonim tidak dicatat lagi,
   * supaya sisanya tetap cukup untuk pendaftaran dan login.
   */
  databaseBytes: 300_000_000,
} as const;
