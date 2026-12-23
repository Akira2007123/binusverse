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
 * ditulis di log. `newSessions` dan `perSession` dihitung dari isi database, jadi
 * berlaku di semua server dan membatasi seberapa cepat database bisa terisi.
 */
export const LIMITS = {
  windowMs: 60_000,
  perIp: { read: 120, write: 60, session: 10 },
  /** Sesi baru dari semua pengunjung digabung. */
  newSessions: 120,
  /** Kejadian per sesi, untuk tiap jenis (tur, absen, Ariya). */
  perSession: 30,
  /** Kejadian per sesi selama umurnya, untuk tiap jenis. */
  perSessionTotal: 300,
} as const;
