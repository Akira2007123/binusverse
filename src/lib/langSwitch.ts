import { LANG_KEY, type Lang } from "./locale";

/**
 * Perpindahan bahasa lewat bendera. Halamannya berganti, jadi yang perlu dibawa ke halaman yang
 * baru dicatat di sini: tempat benderanya, dan bagian yang sedang dibaca.
 */
let pressed: string | null = null;
let reading: { id: string; top: number } | null = null;
let at: number | null = null;

/** Next menyimpan halaman bahasa lain di dokumen yang sama, jadi hanya yang tampil yang dihitung. */
const sections = () =>
  [...document.querySelectorAll<HTMLElement>("main section[id]")].filter((s) => s.offsetHeight > 0);
const top = (section: HTMLElement) => section.getBoundingClientRect().top;

/** `place`: letak benderanya, atau null kalau halamannya tidak berganti di tab ini. */
export function chooseLang(place: string | null, lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* penyimpanan diblokir: tetap pindah, hanya tidak diingat */
  }
  pressed = place;
  if (!place) return;
  at = performance.now();
  const section = sections()
    .filter((s) => top(s) < window.innerHeight / 2)
    .pop();
  reading = section ? { id: section.id, top: top(section) } : null;
}

/** Baru saja berganti bahasa: isi yang sudah dibaca langsung tampil, tanpa animasi masuk lagi. */
export const switchingLang = () => at !== null && performance.now() - at < 2000;

/** Panjang teksnya berbeda di tiap bahasa, jadi yang dijaga letak bagiannya, bukan posisi gulirnya. */
export function restoreReading(place: string) {
  if (pressed !== place || !reading) return;
  const { id, top: before } = reading;
  reading = null;
  const section = sections().find((s) => s.id === id);
  if (section) window.scrollBy({ top: top(section) - before, behavior: "instant" });
}

/** Benderanya ditekan di `place`? Dijawab sekali saja. */
export function wasPressedAt(place: string) {
  if (pressed !== place) return false;
  pressed = null;
  return true;
}
