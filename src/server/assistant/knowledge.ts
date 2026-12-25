import "server-only";
import { GUIDE, type GuideAnswer } from "@/content/guide";
import { guideOptionId } from "@/lib/guideOptionId";

/** Satu teks yang boleh dipakai menjawab. */
export type Source = { id: string; title: string; text: string; href: string };

function plain({ paragraphs, list = [] }: GuideAnswer): string {
  return [...paragraphs, ...list.map((item) => `- ${item}`)].join("\n");
}

/**
 * Jawaban menu Ariya yang sudah terbit di situs. Yang masih draf tidak pernah ikut, jadi tidak bisa
 * terbawa ke jawaban.
 */
export const SOURCES: readonly Source[] = GUIDE.flatMap((category) =>
  category.options
    .filter(({ answer }) => !answer.draft)
    .map(({ id, title, answer }) => ({
      id: guideOptionId(category.id, id),
      title,
      text: plain(answer),
      href: answer.link?.href ?? "",
    })),
);

/** Kata yang ada di hampir semua pertanyaan, jadi tidak menunjukkan topiknya. */
const COMMON = new Set(
  (
    "ada adalah aja aku apa apakah atau jadi terus bagaimana bagi belum beneran berapa bisa binus buat cara dan dapat dari " +
    "dengan di dong emang ga gak gimana hai halo harus ini itu juga kah kalau kampus kak kamu kayak ke kemana lagi mana min " +
    "mau namanya nggak nih pada perlu saja sama saya si sih situ sudah tentang tidak tolong udah untuk ya yang " +
    "a about an are at campus can do does for have how i in is it me of on or the there to what where which you"
  ).split(" "),
);
/** Istilah yang sering dipakai pengunjung, disamakan dengan yang tertulis di situs. */
const SAME: Record<string, string> = {
  absen: "absensi",
  attendance: "absensi",
  bayar: "gratis",
  bergerak: "gerak",
  facilities: "fasilitas",
  faculty: "fakultas",
  free: "gratis",
  handphone: "hp",
  jalan: "gerak",
  kehadiran: "absensi",
  laboratorium: "lab",
  library: "perpustakaan",
  lobi: "lobby",
  major: "jurusan",
  majors: "jurusan",
  mendaftar: "daftar",
  mobile: "hp",
  move: "gerak",
  perpus: "perpustakaan",
  phone: "hp",
  ponsel: "hp",
  prodi: "jurusan",
  program: "jurusan",
  register: "daftar",
  registrasi: "daftar",
  studi: "jurusan",
  walk: "gerak",
  web: "situs",
  website: "situs",
};

const words = (text: string) =>
  (
    text
      .toLowerCase()
      // Dua kata yang artinya lain kalau dipisah: alamat, dan selesai dibuat.
      .replace(/\bdi jalan\b/g, "alamat")
      .replace(/\b(?:u?dah|sudah|telah) jadi\b/g, "selesai")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
    .map((word) => (word.length > 6 ? word.replace(/nya$/, "") : word))
    .filter((word) => !COMMON.has(word))
    .map((word) => SAME[word] ?? word);

/** "Perlu daftar akun atau bayar?" hanya tentang situs ini, bukan pendaftaran atau biaya kuliah. */
const ACCOUNT = "tentang.akun";
const CAMPUS_LIFE = /\b(?:binus|kuliah|mahasiswa|beasiswa|semester)/i;

const INDEX = SOURCES.map((source) => {
  const title = source.id === ACCOUNT ? `${source.title} situs` : source.title;
  return {
    source,
    title: new Set(words(title)),
    text: new Set(words(`${title} ${source.text}`)),
  };
});
/** Kata yang jarang lebih menentukan daripada yang ada di mana-mana. */
const weight = (word: string) =>
  Math.log(1 + INDEX.length / INDEX.filter(({ text }) => text.has(word)).length);

/**
 * Sumber yang paling cocok menurut kata yang sama, untuk menjawab tanpa AI. Lebih dari separuh kata
 * pentingnya harus ada di sana, atau tepat separuh kalau judulnya ikut cocok. Selain itu null: lebih
 * baik mengaku tidak tahu daripada salah topik.
 */
export function closest(question: string): Source | null {
  const asked = [...new Set(words(question))];
  let best: { source: Source; score: number } | null = null;
  for (const { source, title, text } of INDEX) {
    const found = asked.filter((word) => text.has(word));
    const inTitle = found.filter((word) => title.has(word));
    const enough = found.length * 2 - asked.length;
    if (found.length === 0 || enough < 0 || (enough === 0 && inTitle.length === 0)) continue;
    // Satu kata di tengah teks belum berarti teksnya tentang itu.
    if (found.length === 1 && inTitle.length === 0) continue;
    if (source.id === ACCOUNT && (enough === 0 || CAMPUS_LIFE.test(question))) continue;
    const score = sum(found) + 1.5 * sum(inTitle);
    if (!best || score > best.score) best = { source, score };
  }
  // Yang menanyakan jurusannya, bukan jumlahnya, mendapat daftarnya.
  if (best?.source.id === "jurusan.jumlah" && !/\b(?:berapa|jumlah|how many)\b/i.test(question)) {
    return SOURCES.find(({ id }) => id === "jurusan.fakultas") ?? best.source;
  }
  return best?.source ?? null;
}
const sum = (found: string[]) => found.reduce((total, word) => total + weight(word), 0);
