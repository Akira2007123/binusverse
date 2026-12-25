import type { Lang } from "./locale";

const words = (text: string) => new Set(text.split(" "));

/**
 * Kata yang sering muncul di satu bahasa saja. "library", "program", "IT", dan nama jurusan juga
 * biasa ditulis di kalimat Indonesia, jadi tidak dihitung.
 */
const ENGLISH = words(
  "the is are was were am be been being do does did can could will would should have has get getting got how what where " +
    "which who when why whats wheres whos hows i im ive my me myself you your youre we they its thats theres this that " +
    "there and or of to in on for with from about at any many much not dont doesnt isnt cant like tell show find need " +
    "want wanna please explain good morning afternoon evening major majors faculty faculties programs classes classrooms " +
    "rooms students courses tuition fee fees scholarship rector opening hours address location facilities " +
    // Supaya nomor bantuannya juga tampil dalam bahasa penulisnya (server/assistant/fixed.ts).
    "kill die dead suicide suicidal harm hurt hurts hurting cutting bullied beaten abused raped unalive overdose " +
    "nobody everyone everything nothing cares matters anymore hope hopeless worthless depressed feeling crying cry " +
    "every night goodbye parents dad mom abusive threats",
);
const INDONESIAN = words(
  "apa apakah ada adalah yang yg di ke dari dan atau untuk dengan ini itu gimana gmn bagaimana cara berapa brp siapa " +
    "kapan mana dimana dmn kenapa aku saya gue gw kamu kak ka min dong sih ya aja saja gak ga nggak enggak tidak bukan " +
    "bisa boleh mau pengen ingin banget suka cocok kalau kalo buat harus punya cari jurusan prodi studi kampus kuliah " +
    "kelas biaya beasiswa syarat jadwal jam hari buka lokasi masuk lulusan kerja magang jumlah sebutkan jelaskan tentang " +
    "tolong kasih sama juga sudah udah belum daftar akun jalan perpustakaan perpus fakultas absensi gratis resmi ruangan " +
    // Supaya nomor bantuannya tampil dalam bahasa penulisnya, juga di /en (server/assistant/fixed.ts).
    "bunuh bundir diri diriku mati hidup badan badanku tubuh tubuhku gua dipukul dipukuli dipukulin dibully dibullyin " +
    "dibuli dirundung diancam disiksa dianiaya dilecehkan dilecehin diperkosa disakiti diraba digrepe dipegang pegang " +
    "makasih terima selamat pagi siang malam capek cape bgt pgn bndir",
);

/**
 * Pertanyaannya berbahasa Inggris? Yang seimbang mengikuti bahasa halamannya (`page`).
 * Lanjutan yang hanya berisi nama, misalnya "Engineering?", mengikuti pertanyaan sebelumnya.
 */
export function isEnglish(text: string, previous?: string, page: Lang = "id"): boolean {
  const all =
    text
      .toLowerCase()
      .replace(/['’]/g, "")
      .match(/\p{L}+/gu) ?? [];
  const english = all.filter((word) => ENGLISH.has(word)).length;
  const indonesian = all.filter(
    (word) => INDONESIAN.has(word) || (word.length > 5 && word.endsWith("nya")),
  ).length;
  if (previous && english === 0 && indonesian === 0) return isEnglish(previous, undefined, page);
  return english > indonesian || (page === "en" && english === indonesian);
}
