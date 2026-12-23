/**
 * Pemeriksaan input dari luar aplikasi: parameter URL dan isi localStorage bisa
 * diubah siapa saja, jadi nilainya dicek di sini sebelum dipakai. Nilai yang
 * tidak sah diabaikan dan aplikasi memakai bawaannya.
 */

/** Batas [terkecil, terbesar], keduanya ikut sah. */
export type Range = readonly [min: number, max: number];

/** Parameter yang lebih panjang dari ini pasti bukan daftar angka yang sah. */
const MAX_PARAM_LENGTH = 120;

/**
 * Daftar angka dipisah koma dari parameter URL, misalnya ?pos=43.5,56,0. null
 * bila jumlahnya tidak sama dengan `ranges`, ada yang bukan angka (kosong, teks,
 * Infinity), atau ada yang di luar batas.
 */
export function parseNumbers(raw: string | null, ranges: readonly Range[]): number[] | null {
  if (!raw || raw.length > MAX_PARAM_LENGTH) return null;
  const parts = raw.split(",");
  if (parts.length !== ranges.length) return null;
  const numbers = parts.map((p) => (p.trim() === "" ? NaN : Number(p)));
  const ok = ranges.every(([min, max], i) => {
    const n = numbers[i]!;
    return Number.isFinite(n) && n >= min && n <= max;
  });
  return ok ? numbers : null;
}

/** Objek JSON dari penyimpanan browser; {} bila rusak atau bukan objek. */
export function parseRecord(raw: string | null): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    return typeof v === "object" && v !== null && !Array.isArray(v)
      ? (v as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
