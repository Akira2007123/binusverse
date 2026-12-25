/** Bahasa landing. Halaman lain (akun, privasi, /explore) masih berbahasa Indonesia. */
export type Lang = "id" | "en";

/** Alamat landing per bahasa. */
export const HOME: Record<Lang, string> = { id: "/", en: "/en" };

/** localStorage: bahasa yang dipilih lewat bendera. Dibaca juga oleh LANG_SCRIPT di app/layout.tsx. */
export const LANG_KEY = "bv-lang";

export function savedLang(): string | null {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return null; // penyimpanan diblokir
  }
}

/** Bukan teks yang dibaca pengunjung, jadi nilainya harus sama di semua bahasa. */
type Same = "icon" | "href" | "src" | "photo" | "ctaPhoto" | "minutes" | "schools" | "links" | "id";

/**
 * Bentuk terjemahan dari satu isi: kuncinya, jumlah isinya, serta ikon dan fotonya sama, hanya
 * teksnya yang berbeda. Teks Indonesia baru yang belum diterjemahkan membuat `npm run typecheck`
 * gagal.
 */
export type Translated<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { readonly [K in keyof T]: K extends Same ? T[K] : Translated<T[K]> };
