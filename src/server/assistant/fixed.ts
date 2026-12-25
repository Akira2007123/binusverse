import "server-only";

/** Yang dijawab dengan teks tetap sebelum AI ditanya, jadi tidak ikut terkirim ke penyedianya. */

const GREETING = new Set(
  (
    "assalamualaikum ariya halo hai hallo hello helo hey hi hy kak kakak makasih makasi min pagi permisi " +
    "ka mas mbak bang banyak malam selamat siang sore terima terimakasih kasih thanks thank thx tq you test tes ya oke ok sip " +
    "good morning afternoon evening there so very much"
  ).split(" "),
);

export function isGreeting(question: string): boolean {
  const words =
    question
      .toLowerCase()
      .replace(/\bapa kabar\b|\bhow are you\b/g, " ")
      .match(/[\p{L}\p{N}]+/gu) ?? [];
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
/** "Don't want to live in a dorm" tentang tempat tinggal; "live in this world" bukan. */
const PLACE =
  "\\s+(?:in|on|at|near|far|close|off)\\b(?!\\s+(?:this\\s+(?:world|life)|pain|fear|misery)\\b)";
const ME = "(?:aku|saya|gue|gua|gw|badanku|tubuhku|diriku)\\b";
const HARM = new RegExp(
  [
    "bunuh\\s*diri|bundir|\\bsuicid|kill\\s+my\\s*self|self[\\s-]?harm",
    "(?:menyakiti|nyakitin|melukai|ngelukain|sakiti|lukai)\\s+(?:diri|badan)",
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:mati|mengakhiri\\s+hidup|akhiri\\s+hidup)\\b`,
    "\\b(?:mending|mendingan|lebih\\s+baik)\\s+(?:\\w+\\s+)?mati\\b",
    "(?:mengakhiri|akhiri|ngakhirin)\\s+(?:hidup|semua(?:nya)?\\s+aja)",
    `\\b${NOT}\\s*(?:${WANT}|kuat)\\s+(?:\\w+\\s+)?hidup\\b`,
    "\\b(?:want\\s+to|wanna)\\s+die\\b|\\bbetter\\s+off\\s+dead\\b",
    "(?:hurt|hurting|harm|harming|cut|cutting)\\s+my\\s*self|end(?:ing)?\\s+my\\s+(?:own\\s+)?life",
    `\\bdo(?:n['’]?t|\\s+not)\\s+(?:want\\s+to|wanna)\\s+(?:be\\s+alive|live\\b(?!${PLACE}))\\b`,
    "\\b(?:be|being|been|was|were|get|gets|getting|got|am|i['’]?m)\\s+(?:\\w+ly\\s+)?" +
      "(?:bullied|beaten|abused|harassed|raped|molested|assaulted|hit\\s+by\\s+(?:my|him|her|them|someone))\\b",
    "\\b(?:hits?|hitting|beats?|beating|abuse[sd]?|abusing|hurts?|hurting|bull(?:y|ies|ied|ying)|raped?|molest(?:s|ed)?)\\s+me\\b",
    "\\bdipukul|\\bdi[\\s-]?(?:siksa|aniaya|perkosa|leceh|bully|buli|rundung|ancam)",
    // Bentuk aktifnya: "ayah suka mukulin aku", "dia megang-megang badanku".
    "\\b(?:(?:me)?(?:mukul|nampar|nonjok|nendang|nyiksa|ngancam|merkosa|nyakit|lecehkan)|" +
      "(?:nge|mem)?bull?[yi]|(?:nge)?leceh|pukul|tampar|tonjok|tendang|siksa|ancam|perkosa|sakitin?)" +
      `(?:in|i)?\\s+(?:terus\\s+|mulu\\s+)?${ME}`,
    `\\b(?:pegang|megang|raba|meraba|ngeraba|grepe|ngegrepe|sentuh|nyentuh)[\\w-]*(?:\\s+(?:pegang|megang|raba|grepe|sentuh))?\\s+(?:badan|tubuh|dada|paha|pantat|kemaluan|${ME})`,
    "\\bdi[\\s-]?(?:pegang|raba|grepe|sentuh)[\\s-]+(?:pegang|raba|grepe|sentuh)|\\bdi[\\s-]?grepe",
    "\\b(?:cape|capek|lelah|muak|bosan)\\s+(?:\\w+\\s+)?hidup\\b(?!\\s+di\\b)",
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:hilang|ngilang|menghilang)\\s+(?:aja|saja|selamanya|dari\\s+dunia)\\b`,
    // "di pukul 5" menanyakan jam.
    "\\bdi[\\s-]pukul(?:in|i|\\s+(?:sama|ama|oleh|papa|mama|ayah|ibu|bapak|teme?a?n|pacar|kakak|guru|orang|terus|mulu))\\b",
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
