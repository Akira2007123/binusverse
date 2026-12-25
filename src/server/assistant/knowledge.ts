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
    "a about an any are at campus can do does find for get have how i in is it many me much my of on or show tell that " +
    "alamat lokasi dimana dmn address location located info jelaskan jelasin ceritakan ceritain explain please " +
    "fasilitas fasilitasnya facilities facility tanya nanya soal tau tahu kasih gmn tuh lengkap maksud profil " +
    "penjelasan deskripsi university universitas know want information describe " +
    "the there this to was what where which will you your and with from be if we they dont don doesn isn cant im whats"
  ).split(" "),
);
/** Istilah yang sering dipakai pengunjung, disamakan dengan yang tertulis di situs. */
const SAME: Record<string, string> = {
  absen: "absensi",
  account: "akun",
  attendance: "absensi",
  bayar: "gratis",
  bergerak: "gerak",
  class: "kelas",
  classes: "kelas",
  classroom: "kelas",
  classrooms: "kelas",
  done: "selesai",
  faculties: "fakultas",
  faculty: "fakultas",
  finished: "selesai",
  free: "gratis",
  handphone: "hp",
  history: "sejarah",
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
  official: "resmi",
  perpus: "perpustakaan",
  phone: "hp",
  ponsel: "hp",
  prodi: "jurusan",
  program: "jurusan",
  programs: "jurusan",
  register: "daftar",
  registrasi: "daftar",
  rooms: "ruangan",
  simulation: "simulasi",
  studi: "jurusan",
  walk: "gerak",
  web: "situs",
  website: "situs",
  zones: "zona",
};

/** Seperti "binus" dan "kampus", ada di mana-mana dan tidak menunjukkan topiknya. */
const CAMPUS_NAME = /\balam\s+sut(?:e)?ra\b|\balsut\b/gi;

const words = (text: string) =>
  (
    text
      .toLowerCase()
      // "can't" dan "what's": huruf sisanya sama dengan nama tombol S dan T di teks kampus 3D.
      .replace(/['’](?:s|t|m|re|ve|ll|d)\b/g, "")
      // Dua kata yang artinya lain kalau dipisah: alamat, dan selesai dibuat.
      .replace(/\bdi jalan\b/g, "alamat")
      .replace(/\balamat e-?mail\b/g, "email")
      .replace(/\b(?:no|nomor|nomer) (?:hp|wa|telepon|telp)\b|\bphone number\b/g, "telepon")
      .replace(CAMPUS_NAME, " ")
      .replace(/\b(?:u?dah|sudah|telah) jadi\b/g, "selesai")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
    .map((word) => (word.length > 6 ? word.replace(/nya$/, "") : word))
    .filter((word) => !COMMON.has(word))
    .map((word) => SAME[word] ?? word);

/** "Perlu daftar akun atau bayar?" hanya tentang situs ini, bukan pendaftaran atau biaya kuliah. */
const ACCOUNT = "tentang.akun";
const CAMPUS_LIFE =
  /\b(?:binus|kuliah|mahasiswa|beasiswa|semester|alsut|alam\s+sut|college|scholarship|student|tuition|universit)/i;

/** Kata yang juga menunjukkan topiknya, walaupun tidak tertulis di judulnya. */
const ALSO: Record<string, string> = { [ACCOUNT]: "situs", "kampus.apa": "sejarah berdiri luas" };
/** "Apakah ijazahnya resmi?" bukan tentang situs ini, walaupun "resmi" ada di judulnya. */
const OFFICIAL = "tentang.resmi";
const NARROW = /\.(?:akun|resmi|status)$/;

const INDEX = SOURCES.map((source) => {
  const title = `${source.title} ${ALSO[source.id] ?? ""}`;
  return {
    source,
    title: new Set(words(title)),
    text: new Set(words(`${title} ${source.text}`)),
  };
});
/** Kata yang jarang lebih menentukan daripada yang ada di mana-mana. */
const weight = (word: string) =>
  Math.log(1 + INDEX.length / INDEX.filter(({ text }) => text.has(word)).length);

const WHERE =
  /\b(?:alamat|lokasi|di ?mana|dmn|di jalan|ke kampus|where|address|locat\w+|get to)\b/i;
const ABOUT =
  /\b(?:apa|apaan|tentang|jelas\w+|cerita\w*|info|fasilitas\w*|facilit\w+|what|about|tell|explain)\b/i;

const CAMPUS = /\b(?:binus|alsut|kampus(?:nya)?|campus)\b|\balam\s+sut/i;
const byId = (id: string) => SOURCES.find((source) => source.id === id) ?? null;

/** "Apa itu BINUS Alam Sutera?": tidak ada topik lain, jadi yang ditanya kampusnya. */
function aboutCampus(question: string): Source | null {
  const named = question.search(CAMPUS_NAME) >= 0;
  if (!CAMPUS.test(question) && !/\bfasilitas|\bfacilit/i.test(question)) return null;
  const id = WHERE.test(question) ? "alamat" : named || ABOUT.test(question) ? "apa" : null;
  return byId(`kampus.${id}`);
}

/**
 * Sumber yang paling cocok menurut kata yang sama, untuk menjawab tanpa AI. Lebih dari separuh kata
 * pentingnya harus ada di sana, atau tepat separuh kalau judulnya ikut cocok. Selain itu null: lebih
 * baik mengaku tidak tahu daripada salah topik.
 */
export function closest(question: string): Source | null {
  const asked = [...new Set(words(question))];
  if (asked.length === 0) return aboutCampus(question);
  const campus = CAMPUS.test(question);
  // "Website ini apa?"
  if (asked.join() === "situs" && !campus) return byId("tentang.apa");
  let best: { source: Source; score: number } | null = null;
  for (const { source, title, text } of INDEX) {
    const found = asked.filter((word) => text.has(word));
    const inTitle = found.filter((word) => title.has(word));
    const enough = found.length * 2 - asked.length;
    if (found.length === 0 || enough < 0 || (enough === 0 && inTitle.length === 0)) continue;
    // Satu kata di tengah teks belum berarti teksnya tentang itu.
    if (found.length === 1 && inTitle.length === 0) continue;
    if (
      enough === 0 &&
      NARROW.test(source.id) &&
      !(source.id === OFFICIAL && asked.includes("situs"))
    )
      continue;
    // "Sejarah Indonesia" bukan sejarah kampusnya.
    if (enough === 0 && source.id === "kampus.apa" && !campus) continue;
    if (source.id === ACCOUNT && CAMPUS_LIFE.test(question)) continue;
    const score = sum(found) + 1.5 * sum(inTitle);
    // Kalau seri, yang pertama; tetapi "computer science" paling mungkin menanyakan jurusannya.
    if (!best || score > best.score || (score === best.score && source.id.startsWith("jurusan.")))
      best = { source, score };
  }
  // Yang menanyakan jurusannya mendapat daftarnya, dan yang menanyakan jumlahnya mendapat jumlahnya.
  if (best?.source.id.startsWith("jurusan.")) {
    const id = /\b(?:berapa|jumlah|how many)\b/i.test(question) ? "jumlah" : "fakultas";
    return byId(`jurusan.${id}`);
  }
  return best?.source ?? null;
}
const sum = (found: string[]) => found.reduce((total, word) => total + weight(word), 0);
