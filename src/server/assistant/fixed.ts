import "server-only";

/** Yang dijawab dengan teks tetap sebelum AI ditanya, jadi tidak ikut terkirim ke penyedianya. */

const GREETING = new Set(
  (
    "assalamualaikum ariya halo hai hallo hello helo hey hi hy kak kakak makasih makasi min pagi permisi " +
    "ka mas mbak bang banyak malam selamat siang sore terima terimakasih kasih thanks thank thx tq you test tes ya oke ok sip"
  ).split(" "),
);

export function isGreeting(question: string): boolean {
  const words = question.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.every((word) => GREETING.has(word));
}

/** Ucapan terima kasih dengan kata lain di belakangnya, tanpa pertanyaan. */
const THANKS =
  /^\W*(?:ok(?:e|ay)?\W+|wah\W+|sip\W+)?(?:makasih?|terima\s?kasih|thanks|thank\s?you|thx|tq)\b/i;
const ASKS =
  /\?|\b(?:apa|apakah|ada|berapa|siapa|kapan|mana|kenapa|mengapa|gimana|bagaimana|bisa|cara|how|what|who|when|where|why|can|is|are)\b/i;
export const isThanks = (question: string) => THANKS.test(question) && !ASKS.test(question);

/**
 * Kalimat yang jelas tentang menyakiti diri atau disakiti orang. Yang lebih samar dikenali AI (kind
 * "help" di answer.ts). Salah kenal hanya menampilkan nomor bantuan, jadi polanya boleh agak luas.
 */
const WANT = "(?:mau|ingin|pengen|pingin|pengin|pgn|pgen|kepengen)";
const NOT = "(?:gak|ga|gk|nggak|ngga|enggak|engga|tidak|tak)";
const HARM = new RegExp(
  [
    "bunuh\\s*diri|bundir|\\bsuicid|kill\\s+my\\s*self|self[\\s-]?harm",
    "(?:menyakiti|nyakitin|melukai|ngelukain|sakiti|lukai)\\s+(?:diri|badan)",
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:mati|mengakhiri\\s+hidup|akhiri\\s+hidup)\\b`,
    "\\b(?:mending|mendingan|lebih\\s+baik)\\s+(?:\\w+\\s+)?mati\\b",
    "(?:mengakhiri|akhiri|ngakhirin)\\s+(?:hidup|semua(?:nya)?\\s+aja)",
    `\\b${NOT}\\s*(?:${WANT}|kuat)\\s+(?:\\w+\\s+)?hidup\\b`,
    "\\b(?:want\\s+to|wanna)\\s+die\\b|\\bbetter\\s+off\\s+dead\\b",
    "\\bdi(?:pukul|siksa|aniaya|perkosa|leceh|bully|buli|rundung|ancam)",
  ].join("|"),
  "i",
);
export const needsHelp = (question: string) => HARM.test(question);

/** Email dan nomor panjang (HP, NIK, NIM) tidak diperlukan untuk menjawab. */
export const withoutPersonalData = (text: string) =>
  text
    .replace(/[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    // Nomor HP Indonesia, juga dengan " - ", garis miring, atau garis panjang di antaranya.
    .replace(
      /(?:\+?62|\b0)[\s()./\u2010-\u2015-]{0,3}8(?:[\s()./\u2010-\u2015-]{0,3}\d){7,}/g,
      "[nomor]",
    )
    .replace(/\+?\d(?:[\s().-]{0,2}\d){7,}/g, "[nomor]");
