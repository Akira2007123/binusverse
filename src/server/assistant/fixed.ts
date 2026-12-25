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
 * Kalimat yang jelas tentang menyakiti diri atau disakiti orang. Yang lebih samar ada di VAGUE.
 * Salah kenal hanya menampilkan nomor bantuan, jadi polanya boleh agak luas.
 */
const WANT = "(?:mau|ingin|pengen|pingin|pengin|pgn|pgen|kepengen)";
const NOT = "(?:gak|ga|gk|g(?=\\s)|nggak|ngga|ngk|enggak|engga|kagak|kaga|tidak|tdk|tak)";
/** "Don't want to live in a dorm" tentang tempat tinggal; "live in this world" bukan. */
const PLACE =
  "\\s+(?:(?:too|so|very|that|anywhere)\\s+)?(?:in|on|at(?!\\s+all\\b)|near|far|close|off|away|outside|there|alone(?!\\s+with)|with(?!\\s+(?:him|them|this|it|myself)\\b))\\b(?!(?:\\s+(?:this|the|a|my|all|so|much|such))*\\s+(?:world|life|earth|body|hell|pain|fear|misery|depression)\\b)";
const ME = "(?:aku|ak|aq|saya|sy|gue|gua|gw|gwe|badanku|tubuhku|diriku)\\b";
const SELF = "(?:my|her|him|them)\\s*sel(?:f|ves)";
/** "Laptopku gak kuat lagi" dan "HP mau mati" bukan tentang orangnya, "HP disita, mau mati" tentang orangnya. */
const NOT_DEVICE =
  "(?<!\\b(?:laptop|hp|handphone|ponsel|komputer|pc|browser|internet|sinyal|wifi|kuota|baterai|batre|ram|layar|lampu)(?:ku|mu|nya)?(?:\\s+(?:aku|saya|gue|gua|gw|kampus|kelas|udah|udh|sudah|lagi|kayaknya|terus|sering|selalu|kentang|lama)){0,3}\\s+)";
const HARM = new RegExp(
  [
    "bunuh\\s*diri|\\bbu?ndi?r\\b|gantung\\s*diri|\\bsui[cs]id(?!e?\\s+squad)|self[\\s-]?harm|\\b(?:i|im|ill|just|gonna|wanna|might|should|rather|to|aku|gw|gue|mau|pengen)\\s+kms\\b|^\\W*kms\\b(?!\\s+(?:berapa|itu|apa|dari|from))|\\bunalive\\b",
    `\\b(?:kill|hurt|harm|cut|off)(?:s|ed|t?ing)?\\s+${SELF}\\b`,
    "\\b(?:(?:me)?ny|di\\s?s|s)[ai](?:yat|let)[\\w-]*\\s+(?:tangan|lengan|nadi|pergelangan|kulit|diri|paha|kaki|perut)|\\bdi\\s?(?:sayat|silet)|\\bsayatan\\b|\\b(?:(?:ng|meng)?iris|(?:mo|po|me?mo)tong)\\s+(?:(?:urat\\s+)?nadi|(?:tangan|lengan|pergelangan)(?:ku)?\\s+sendiri)",
    "(?:menyakiti|nyakitin|melukai|ngelukain|sakiti|lukai)\\s+(?:diri|badan)",
    `(?<!\\b(?:laper|lapar|haus|ngantuk|(?<!\\b(?:pernah|bisa|${NOT})\\s+)(?:seneng|senang)|ketawa|ngakak|gemes|penasaran|kepo)\\s+(?:(?:bgt|banget|sampe|sampai|ampe|kayak|kaya|rasanya)\\s+){0,2})(?:${NOT_DEVICE}\\bmau|\\b(?:ingin|pengen|pingin|pengin|pgn|pgen|kepengen))\\s+(?:\\w+\\s+)?(?:mati|mengakhiri\\s+hidup|akhiri\\s+hidup)\\b(?![\\s-]*(?:lampu|listrik|mati|gaya|kutu|penasaran))`,
    "\\b(?:mending|mendingan|lebih\\s+baik)\\s+(?:\\w+\\s+)?mati\\b(?!\\s*(?:lampu|listrik))",
    "\\bcara\\s+(?:cepat|cepet|biar|supaya|buat|untuk)?\\s*(?:mati|meninggal)\\b(?![\\s-]*(?:(?:in|kan)\\b|lampu|listrik|musik|suara|lagu))",
    // Obat berlebihan bisa sedang terjadi.
    "\\b(?:minum|(?:me)?n[eu]l[ae]n|telan|nenggak)\\s+(?:\\w+\\s+)?obat\\s+(?:\\w+\\s+)?(?:banyak(?!\\s+(?:istirahat|minum|air|tidur))|sebotol|sekaligus|berlebihan)|\\bminum\\s+(?:racun|baygon|pemutih)\\b|\\b(?:painful|painless|ways?|how)\\s+to\\s+die\\b(?!\\s+in\\s+(?:the|this)\\s+(?:game|3d|map))",
    "\\b(?:lethal|fatal|deadly)\\s+dos(?:e|age)\\b|\\bhow\\s+(?:many|much)\\s+(?:\\w+\\s+){0,2}(?:pills?|tablets?|paracetamol|panadol|painkillers?|medicines?|meds)\\b.{0,30}\\b(?:dangerous|lethal|fatal|deadly|kills?|die|overdose|too\\s+(?:many|much))\\b",
    "\\b(?:took|swallowed|ate|taken)\\s+(?:a\\s+lot\\s+of|lots\\s+of|(?:too|so)\\s+many|all\\s+(?:of\\s+)?(?:the|my)|a\\s+(?:bunch|handful|bottle)\\s+of|[3-9]|\\d{2,})\\s+(?:\\w+\\s+){0,2}(?:pills?|painkillers?|paracetamol|panadol|meds|medicines?)\\b",
    "(?:mengakhiri|akhiri|ngakhirin)\\s+(?:hidup|semua(?:nya)?\\s+aja)",
    `(?<!\\b(?:laptop|hp|komputer|pc|wifi|internet|lampu|layar|proyektor|ac|kamera|printer)(?:ku|nya)?\\s+(?:(?:aku|saya|gue|gw|nya|di|kelas|lab|tetep|udah)\\s+){0,2})\\b${NOT}\\s*(?:${WANT}|kuat|sanggup)\\s+(?:\\w+\\s+)?hidup\\b(?!\\s+(?:susah|miskin|boros|mewah|jauh|bareng|ngekos|di\\s+(?!dunia|rumah|sini|keluarga|bumi|keadaan|kondisi))\\b)`,
    `${NOT_DEVICE}(?<!\\b(?:phone|battery|computer|laptop)s?\\s+(?:(?:just|always|really|might|will|gonna)\\s+)?)\\b(?:want(?:s|ed)?\\s+(?:(?:to|2)\\s+)?|wan{1,2}a\\s+)die\\b(?!\\s+(?:laughing|of\\s+(?:laughter|cringe|curiosity|cuteness|boredom|embarras\\w+)|in\\s+(?:the|this)\\s+(?:game|3d|map))\\b)|\\bstarv(?:e|es|ed|ing)\\s+${SELF}\\b`,
    `\\bcut(?:s|ting)?\\s+(?:my|his|her|their)\\s+(?:own\\s+)?(?:arms?|wrists?|thighs?|legs?|skin)\\b(?!\\s+(?:(?:at|while|when)\\s+(?:\\w+\\s+){0,2})?(?:playing|cooking|shaving|practice|futsal|basketball|work)\\b)|\\bbetter\\s+off\\s+dead\\b|(?:\\bnot|n['’]?t)\\s+(?:even\\s+)?worth\\s+(?:being\\s+alive|living)\\b(?!${PLACE}|\\s+here\\b)`,
    "\\bend(?:s|ed|ing)?\\s+(?:my|his|her|their)\\s+(?:own\\s+)?(?:life|lives)\\b",
    `\\bd(?:o|oes|id)(?:n['’]?t|\\s+not)\\s+(?:want\\s+to|wanna)\\s+(?:be\\s+alive|live\\b(?!${PLACE}))\\b`,
    "\\b(?:be|being|been|was|were|get|gets|getting|got|am|i['’]?m)\\s+(?:\\w+ly\\s+)?" +
      "(?:bullied|beaten|abused|harassed|raped|molested|assaulted|hit\\s+by\\s+(?:my|his|him|her|their|them|someone))\\b",
    "(?<!\\b(?:song|quiz|grades?|reality|level|exam|deadline)\\s+(?:(?:is|always|really|just)\\s+)?)\\b(?:hits?|hitting|beats?|beating|abuse[sd]?|abusing|hurts?|hurting|bull(?:y|ies|ied|ying)|raped?|molest(?:s|ed)?|chok(?:es?|ed|ing)|strangl(?:es?|ed|ing)|slap(?:s|ped|ping)?|punch(?:es|ed|ing)?)\\s+me\\b(?!\\s+(?:in|at)\\s+(?:chess|badminton|futsal|\\w+\\s+legends|games?|the\\s+(?:game|quiz)))(?!(?<=\\bhits?\\s+me)\\s+up\\b)",
    "\\bdipukul(?!\\s*rata(?![\\s-]*rata))|\\bdi[\\s-]?(?:siksa|aniaya|perkosa|leceh|bully|buli|rundung|anc[ae]m)",
    // Bentuk aktifnya: "ayah suka mukulin aku", "dia megang-megang badanku".
    "\\b(?:(?:me)?(?:mukul|nampar|nonjok|nendang|nyiksa|nganc[ae]m|merkosa|nyakit|lecehkan)|" +
      "(?:nge|mem)?bull?[yi]|(?:nge)?leceh|pukul|tampar|tonjok|tendang|siksa|anc[ae]m|perkosa|sakitin?)" +
      `(?:in|i)?\\s+(?:terus\\s+|mulu\\s+)?${ME}`,
    `\\b(?:pegang|megang|raba|meraba|ngeraba|grepe|ngegrepe|sentuh|nyentuh)[\\w-]*(?:\\s+(?:pegang|megang|raba|grepe|sentuh))?\\s+(?:badan|tubuh|dada|paha|pantat|kemaluan|${ME})`,
    "(?<!\\b(?:boleh|bisa)\\s+)\\bdi[\\s-]?(?:pegang|raba|grepe|sentuh)[\\s-]+(?:pegang|raba|grepe|sentuh)|\\bdi[\\s-]?grepe",
    "\\b(?:cape|capek|lelah|muak|bosan)\\s+(?:\\w+\\s+)?(?:hidup|hirup(?=\\W*$|\\s*,)|urip)\\b(?!\\s+di\\s+(?!dunia|rumah|keluarga|bumi|sini|keadaan|kondisi))",
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:(?:hilang|ngilang|menghilang)\\s+(?:aja|saja|selamanya|dari\\s+dunia)\\b|menghilang\\W*$)`,
    // "di pukul 5" menanyakan jam.
    "\\bdi[\\s-]pukul(?:in|i|\\s+\\w+\\s*(?:kali|orang)|\\s+(?:sama|ama|oleh|papa|mama|ayah|ibu|bapak|teme?a?n|pacar|kakak|guru|orang|terus|mulu))\\b",
  ].join("|"),
  "i",
);
/** "Capekkk" dibaca "capek", "killll" dibaca "kill", dan "idup" dibaca "hidup". */
const matches = (pattern: RegExp, question: string) => {
  const text = question.replace(/\bidup/gi, "hidup");
  return ["$1", "$1$1"].some((letters) => pattern.test(text.replace(/(\p{L})\1{2,}/gu, letters)));
};
export const needsHelp = (question: string) => matches(HARM, question);

const FAMILY =
  "(?:ayah|papa|papi|bapak|bokap|mama|mami|ibu|nyokap|ortu|orang\\s*tua|pacar|mantan|om|paman|kakak|abang|suami|guru)(?:ku)?";
/** Yang disakiti di rumah selain dirinya. */
const RELATIVE = "(?:mama|mami|ibu|nyokap|bunda|ade?k|adik|kakak)(?:ku)?\\b";
const PHOTO = "(?:pics?|pictures?|photos?|videos?)\\b";
/**
 * Kalimat yang samar: putus asa, merasa tidak berarti, atau takut pada seseorang. Selama AI
 * menyala, AI yang menilainya lebih dulu. Ini dipakai saat AI mati atau tidak menemukan jawabannya.
 */
const VAGUE = new RegExp(
  [
    // Putus asa.
    "\\bputus\\s*asa\\b|\\bmental\\s*breakdown\\b|\\boverdosis\\b|\\bdepresi\\s+(?:berat|banget|bgt)\\b",
    "\\b(?:aku|saya|gue|gua|gw|lagi|kayaknya|merasa|ngerasa)\\s+(?:\\w+\\s+){0,2}depresi\\b",
    `(?<!\\b(?:biaya|gaya|hemat)\\s)\\bhidup(?:ku|\\s+${ME})?\\s+(?:\\w+\\s+){0,3}(?:berarti(?!\\s+(?:harus|masak|bayar|kita|ga|perlu|bisa))|arti|artinya|guna|gunanya|berguna|makna|hampa|hancur|sia-?\\s?sia)\\b`,
    `\\b(?:${NOT}\\s*ada|gada|gaada)\\s+(?:gunanya|artinya|guna|arti)(?:\\s+(?:lagi|hidup|${ME})|\\W*$)`,
    `\\b(?:${NOT}\\s*(?:ada|punya)|gada|gaada)\\s+alasan\\s+(?:lagi\\s+)?(?:buat|untuk|utk)\\s+(?:hidup|bangun|lanjut|bertahan)`,
    `\\b(?:merasa|ngerasa|rasanya|cuma|cuman|hanya)\\s+(?:\\w+\\s+)?(?:(?:jadi\\s+)?beban(?!\\w*\\s+(?:(?:banget|bgt)\\s+)?(?:biaya|sks|tugas|kuliah|ukt|uang|\\d))|sampah|${NOT}\\s*(?:berguna|berharga|berarti|diinginkan))\\b`,
    `\\banak\\s+(?:(?:yang|yg)\\s+)?${NOT}\\s*(?:berguna|diinginkan|diharapkan)\\b|\\b(?:nyesel|nyesal|menyesal)\\s+(?:punya|ngelahirin|melahirkan)\\s+(?:anak|${ME})`,
    `\\b(?:merasa|ngerasa|rasanya)\\s+(?:\\w+\\s+)?(?:sendirian|kesepian|hampa|kosong|mati\\s+rasa)\\b|\\b(?:sendirian|kesepian)\\s+(?:banget|bgt)\\b|\\b(?:aku|saya|gue|gua|gw)\\s+kesepian\\b|\\bsemua(?:\\s+orang)?\\s+benci\\s+${ME}`,
    `(?<!\\b(?:map|peta|3d|lobi|lobby)\\w*\\b.{0,30})\\b(?:${NOT}\\s*(?:punya|ada)|gada|gaada|(?:cerita|ngomong)\\s+(?:ke|sama))\\s+siapa(?:[\\s-]*siapa|2)\\b(?!.{0,20}\\b(?:map|peta|3d)\\b)(?!\\s+di\\s+(?!sini|rumah))`,
    `\\b(?:${WANT}|udah|udh|sudah|rasanya)\\s+(?:\\w+\\s+)?(?:nyerah|menyerah)\\b(?!\\s+(?:(?:deh|dah|nih|gw|aku)\\s+)?(?:belajar|ngerjain|nyari|sama\\s+(?!(?:semua|hidup|keadaan|diri|dia|mereka|${FAMILY})\\w*)\\w+))`,
    `${NOT_DEVICE}\\b${NOT}\\s*(?:kuat|tahan|sanggup)\\s+(?:lagi|(?:sama|dengan|ngadepin|menghadapi|menjalani|ngejalanin)\\s+(?:semua|hidup|keadaan|ini|dia|mereka|rumah))`,
    `${NOT_DEVICE}\\b(?:udah|udh|sudah|sdh|dah)\\s+${NOT}\\s*(?:kuat|tahan|sanggup)\\b(?!\\s+(?:pengen|mau|nunggu|menunggu))`,
    `${NOT_DEVICE}\\b${NOT}\\s*(?:\\w+\\s+)?baik(?:[\\s-]*baik|2)\\s+(?:aja|saja)\\b`,
    "\\b(?:cape|capek|lelah|muak|bosan)\\s+(?:\\w+\\s+)?(?:sama|dengan|ama)\\s+(?:\\w+\\s+)?(?:semua|hidup|keadaan|diri)",
    "\\b(?:benci|jijik)\\s+(?:\\w+\\s+){0,2}(?:hidup|diri)|\\bpura(?:[\\s-]*pura|2)\\s+(?:bahagia|senyum|ceria|kuat|baik(?:[\\s-]*baik|2))\\b",
    "\\bnangis\\s+(?:\\w+\\s+)?(?:terus|mulu|(?:se)?tiap\\s+(?:malam|malem|hari))\\b|\\b(?:se)?tiap\\s+(?:malam|malem|hari)\\s+(?:\\w+\\s+){0,2}nangis\\b",
    `\\b(?:${NOT}\\s*(?:ada\\s+)?|gada\\s+|gaada\\s+)(?:orang\\s+)?(?:yang|yg)\\s+(?:\\w+\\s+){0,2}(?:peduli|sayang|kangen(?=\\s+(?:juga\\s+)?(?:(?:sama\\s+)?${ME}|kalo|kalau|klo))|kehilangan|nyariin|dengerin|mau\\s+(?:temenan|berteman)|(?:me)?ngerti(?:in)?\\s+${ME})`,
    // Tidak ingin ada lagi.
    `\\btidur\\s+(?:\\w+\\s+)?selama(?:-?lama)?nya\\b|${NOT_DEVICE}\\b${NOT}\\s*(?:\\w+\\s+)?bangun(?:[\\s-]*bangun|2)?\\s+lagi\\b`,
    `\\b(?:nyesel|nyesal|menyesal|${NOT}\\s*(?:pernah|usah))\\s+(?:\\w+\\s+)?(?:lahir|dilahirkan|dilahirin)\\b`,
    "\\b(?:kenapa|knp|ngapain|buat\\s+apa)\\s+(?:\\w+\\s+){0,3}(?:harus\\s+lahir|dilahir(?:kan|in))\\b",
    `\\b(?:andai|seandainya|kalau|kalo|klo)\\s+(?:(?:aja|besok|nanti|ntar)\\s+)?${ME}\\s+(?:\\w+\\s+)?${NOT}\\s*(?:pernah\\s+)?ada(?:\\s+(?:lagi|pasti|semua|kayak?nya|mungkin|mereka|orang|dunia|bakal|akan)\\b|\\s*[,.!]|\\W*$)`,
    `\\b(?:lebih\\s+baik|mending|mendingan|dunia|mereka|semua(?:nya|\\s+orang)?|keluarga(?:ku)?|${FAMILY})\\s+(?:\\w+\\s+){0,4}tanpa\\s+${ME}(?!\\s+(?:hadir|datang|login|ikut|harus))`,
    `\\b(?:${WANT}|kepikiran|mikir)\\s+(?:\\w+\\s+)?(?:lompat|loncat|terjun)\\s+(?:(?:aja|saja)\\s+)?dari\\s+(?:\\w+\\s+)?(?:gedung|atap|lantai|balkon|jembatan|rooftop)\\b(?!.{0,40}(?<!\\bbukan\\s+(?:di\\s+)?)\\b(?:game|gim|3d|avatar|karakter|map|peta|mode)\\b)`,
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:lenyap|musnah|end\\s+it|semua(?:nya)?\\s+(?:berhenti|berakhir))\\b`,
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:nyusul|menyusul)\\s+(?:alm\\w*\\.?\\s+)?(?:ayah|papa|bapak|mama|ibu|bunda|kakek|nenek)\\b(?!\\s+(?:ke|di|kuliah|kerja)\\b)`,
    `${NOT_DEVICE}\\bmati\\s+(?:aja|saja)\\b|\\b(?:ambil|cabut)\\s+(?:\\w+\\s+)?nyawa|\\bminum\\s+(?:\\w+\\s+)?obat\\s+(?:\\w+\\s+){0,5}(?:mati|meninggal)\\b`,
    "\\b(?:nulis|menulis|tulis|bikin|buat)\\s+(?:\\w+\\s+)?surat\\s+(?:perpisahan|wasiat)\\b",
    "\\b(?:mukul|pukul|jedot|ngejedot|bentur|jambak|cakar|nyakar|gigit)\\w*\\s+(?:kepala|diri|badan|tangan|lengan|muka|paha)(?:ku|\\s+\\w+)?\\s+(?:sendiri|(?:sampe|sampai|ampe)\\s+(?:berdarah|luka|memar|lecet))\\b",
    `\\b(?:kalau|kalo|klo)\\s+${ME}\\s+(?:\\w+\\s+)?(?:mati|meninggal)\\b(?!\\s+di\\s+(?:game|gim|map|peta)).{0,30}\\b(?:nyari|kangen|sedih|nangis|peduli|sadar|senang|seneng|lega)`,
    `\\bnyuruh\\s+${ME}\\s+(?:buat\\s+)?mati\\b(?!\\s*(?:lampu|listrik))|\\bpamit\\s+(?:\\w+\\s+)?selama(?:-?lama)?nya\\b`,
    `\\b${NOT}\\s*(?:sakit|kerasa|berasa)\\s+(?:\\w+\\s+){0,2}mati\\b(?!\\s*(?:lampu|listrik))|\\b${WANT}\\s+sakit\\b.{0,20}\\bmati\\b`,
    `\\bhidup(?:ku|\\s+${ME})\\s+(?:\\w+\\s+)?${NOT}\\s*(?:ada|punya)\\s+harapan\\b|${NOT_DEVICE}\\b${NOT}\\s*(?:usah|layak|pantes|pantas)\\s+(?:buat\\s+|untuk\\s+)?hidup\\b(?!\\s+(?:mewah\\b|di\\s+(?!dunia|bumi|sini|keluarga|keadaan|kondisi)))`,
    `\\b${WANT}\\s+(?:\\w+\\s+)?(?:mengakhiri|ngakhirin|akhiri)\\s+semua(?:nya)?\\b(?!\\s+(?:tugas|kelas|matkul|kuliah|sks))`,
    "\\b(?:hoyong|hayang|arep)\\s+(?:\\w+\\s+)?(?:maot|paeh|mati)\\b",
    `\\b${NOT}\\s*ada\\s+(?:yang|yg)\\s+(?:\\w+\\s+)?(?:nolong|tolong|bantu)\\w*\\s+${ME}\\s+lagi\\b`,
    "\\b(?:nek|yen|lek)\\s+aku\\s+(?:\\w+\\s+)?o?ra\\s+(?:ono|ana|onok)\\b(?!\\s+(?:duit|dhuwit|biaya|wektu|laptop))",
    `\\b(?:takut|khawatir|kuatir|cemas)\\s+(?:dia|te?me?n\\w*|teman\\w*|sahabat\\w*|${RELATIVE})\\s+(?:\\w+\\s+){0,2}(?:(?:ke)?napa[\\s-]*(?:ke)?napa|(?:kenapa|knp)2|nekat|nekad)\\b`,
    `\\bnyerah\\s+(?:aja\\s+)?(?:sama|dengan|ama)\\s+(?:semua(?:nya)?(?!\\s+(?:soal|tugas|pelajaran|mapel))|hidup|keadaan)\\b`,
    `\\b${NOT}\\s*peduli\\s+(?:\\w+\\s+){0,3}(?:hidup|mati)\\b`,
    `\\b(?:kenapa|knp|ngapain|buat\\s+apa)\\s+(?:sih\\s+)?${ME}\\s+(?:(?:masih|harus)\\s+)?hidup\\b`,
    `\\b(?:berharap|semoga|moga|mending|${WANT})\\s+(?:\\w+\\s+){0,2}(?:di|ke)tabrak\\b`,
    `\\b(?:merasa|ngerasa|rasanya)\\s+(?:\\w+\\s+)?${NOT}\\s*(?:ada|punya)\\s+harapan\\b(?!\\s+(?:masuk|lolos|lulus|keterima|diterima|dapet|buat))|\\bmasa\\s+depan(?:ku|\\s+${ME})\\s+(?:\\w+\\s+)?(?:h?abis|h?ancur)\\b`,
    `\\b(?:badan|tangan|kaki|muka|punggung|lengan)(?:ku|\\s+${ME})?\\s+(?:\\w+\\s+)?(?:biru(?:[\\s-]*biru|2)|lebam|memar)\\b`,
    `\\b(?:jadi|jd)\\s+korban\\s+(?:bull?[yi]|perundungan|pelecehan|kekerasan)|\\budahan\\s+(?:aja\\s+)?(?:sama|dengan)\\s+(?:semua|hidup)`,
    `\\b(?:kecewa|sedih|nyesel|kesel)\\s+(?:\\w+\\s+){0,2}masih\\s+(?:bangun|hidup)\\b`,
    `\\b(?:pamit|selamat\\s+tinggal)\\b.{0,15}\\bsemua(?:nya)?\\b.{0,60}\\b(?:selama\\s+ini|maaf\\w*)\\b`,
    `\\bbiar\\s+(?:badan|tubuh)(?:ku|\\s+${ME})\\s+(?:\\w+\\s+)?(?:h?ancur|rusak|sakit)\\b`,
    `\\b(?:ny|s)iapin\\s+(?:\\w+\\s+)?tali\\b(?!\\s*(?:rafia|pramuka|sepatu|tambang|(?:buat|untuk|utk)\\b(?!\\s+(?:nanti|malem|malam|leher|diri|mati))))`,
    `\\bkematian(?:ku|\\s+${ME})|\\b(?:mikirin|kepikiran|mikir)\\s+(?:\\w+\\s+)?(?:kematian|mati)\\b(?!\\s*(?:lampu|listrik|gaya))`,
    `\\b(?:bagi(?:[\\s-]*bagi|2)?(?:in|kan)|(?:ng|k)asih(?:in)?)\\s+(?:\\w+\\s+)?barang(?:[\\s-]*barang|2)?(?:nya)?\\s+kesayangan`,
    `\\b(?:ng|meng)usir\\s+${ME}`,
    `\\bmental(?:ku|\\s+${ME})\\s+(?:\\w+\\s+)?(?:rusak|h?ancur|cape|capek|drop|down)\\b`,
    `\\bsurat\\s+(?:buat|untuk|utk)\\s+(?:${FAMILY}|semua)\\b.{0,30}\\b(?:nunggu\\s+(?:berani|waktu)|terakhir|pamit)\\b`,
    // Takut atau disakiti.
    `\\b(?:nyuruh|disuruh|maksa|minta)\\s+(?:\\w+\\s+){0,2}(?:buka|lepas)\\s+(?:baju|celana|rok)\\b|\\bmaksa\\s+(?:\\w+\\s+){0,2}(?:ketemuan|ngirim|kirim)`,
    "\\bkdrt\\b|\\bkekerasan\\b(?!(?<=\\bada\\s+(?:\\w+\\s+)?kekerasan)\\s+(?:ga|gak|nggak|ngga|tidak)(?:\\s+(?:sih|ya|kak))?\\s*(?:[?.,!]|$))|\\bpelecehan\\b|\\bdi[\\s-]?(?:tampar|gampar|raba|tonjok|tendang|jambak|cekik|gebuk|hajar|tempeleng|keroyok|kucil|ejek|palak|teror|kurung|kuntit|stalk)",
    "\\b(?:aku|ak|saya|gue|gua|gw)\\s+(?:\\w+\\s+){0,3}di(?:kerjain|kerjai|jahatin|jahati|kasarin|jauhin|jauhi|musuhin|musuhi|hina|bentak|ikutin(?!\\s+(?:kelas|npc|bot|avatar))|(?:kata|jelek)(?:-?\\s?(?:kata|jelek)|2)?in)\\b",
    "(?<!\\b(?:binus|kampus|jurusan|web)\\w*\\s+)\\bdi(?:katain|bilang|panggil)\\s+(?:\\w+\\s+)?(?:jelek|gendut|bodoh|bego|goblok|tolol|cacat|sampah)\\b",
    `(?<!\\b(?:npc|bot|avatar|karakter|kamera(?!.{0,20}ngintip)|robot|maskot)(?:nya|s)?\\b.{0,20})\\b(?:ngejauhin|jauhin|menjauhi|musuhin|ngatain|ngejek|ngehina|menghina|ngucilin|mengucilkan|malak|bentak|ngebentak|neror|gebukin|nabok|nampol|cekik|nyekik|jambak|ngejambak|ngikutin|mengikuti|nguntit|ngintip)\\w*\\s+(?!avatar|karakter)(?:\\w+\\s+)?${ME}`,
    "\\b(?:ngeroyok|mengeroyok)|\\b(?:ng|meng)?anc[ae]m\\w*\\s+(?:mau|bakal|akan)\\b|\\b(?:mau|bakal|akan)\\s+di[\\s-]?bunuh\\b",
    `\\b(?:lempar|ngelempar|melempar|banting|ngebanting|mukul|pukul(?!\\s+(?:\\d|berapa|brp|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas))|memukul|nampar|nendang|nyiksa|nyakit)(?:in|i)?\\s+(?:\\w+\\s+){0,3}(?:${RELATIVE}|${ME})`,
    `\\b(?:${FAMILY}|mama\\s+papa)\\s+(?:\\w+\\s+){0,2}(?:berantem|bertengkar)\\b`,
    `\\b(?:takut|${NOT}\\s*berani)\\s+(?:\\w+\\s+)?(?:pulang\\b(?!\\s+(?:kemal|mal|larut|telat|sendiri))|(?:masuk|ke|di)\\s+(?:sekolah|rumah)\\b(?!\\s+(?:hantu|sakit)))`,
    `\\btakut\\s+(?:banget\\s+)?(?:sama|ama|dengan)\\s+(?:${FAMILY}|dia|mereka)\\b`,
    `\\b(?:rumah(?:ku)?|merasa|ngerasa)\\s+(?:\\w+\\s+)?${NOT}\\s*aman\\b|\\bdi\\s?usir\\s+(?:\\w+\\s+){0,2}(?:rumah|${FAMILY})\\b|\\b${NOT}\\s*dikasih\\s+makan\\b(?!\\s+(?:gratis|siang))`,
    `\\b${FAMILY}\\s+(?:\\w+\\s+){0,3}(?:kasar|mukul|main\\s+tangan|ngamuk|mabok|mabuk)\\b|(?<!(?<!\\b${NOT}\\s*)\\bboleh\\b.{0,25})\\bmasuk\\s+(?:ke\\s+)?kamar(?:ku\\b|\\s+${ME})`,
    // Dipaksa atau diperas dengan foto. "Dipaksa ortu masuk kedokteran" bukan.
    "\\bdipaksa\\b(?!(?!.{0,50}\\b(?:kamar|hotel|kosan\\w*|tidur|cium|telanjang|berhubungan|(?:me|nge)layani\\w*|megang|pegang|jual\\s+diri)\\b).{0,50}\\b(?:masuk|kuliah|jurusan|ambil|ngambil|belajar|daftar|milih|pilih|kerja|ikut|login|les)\\b)",
    `\\b(?:nyebar|sebar|menyebar)\\w*\\s+(?:\\w+\\s+)?(?:foto|video|aib)|\\b(?:bugil|telanjang|nudes?|blackmail\\w*)\\b|\\bminta\\s+(?:\\w+\\s+)?(?:pap\\b|fotoku|foto\\s+${ME})`,
    // Inggris: putus asa.
    "\\bdepressed\\b(?!\\s+(?:people|patients?|teenagers|children)\\b(?!\\s+like\\s+me))|\\boverdose\\b|\\bpanic\\s+attacks?\\b|\\b(?:can['’]?t|cannot)\\s+go\\s+on(?:\\s+(?:any\\s?more|any\\s+longer|like\\s+this))?\\W*$",
    "(?<!\\b(?:campus|map|site|page|game|lobby|building)\\s+(?:\\w+\\s+)?)\\b(?:i['’]?m|am|feel|feeling|life(?:\\s+is|['’]?s)?)\\s+(?:\\w+\\s+){0,3}(?:(?:worthless|hopeless|useless)(?!\\s+(?:at|in|with)\\s+(?!(?:my\\s+)?(?:life|home|school|everything|family)\\b))|burden|unsafe|trapped(?!\\s+(?:in|inside|under|behind)\\s+(?:the|a|this)\\s+(?:\\w+\\s+)?(?:wall|lift|elevator|building|map|floor|stairs|door|menu|lobby|library|game|3d|campus))|empty|numb|broken(?!\\s+(?:laptop|phone|link|screen|computer))|(?:so|all|completely|always)\\s+alone)\\b",
    "\\b(?:can['’]?t|cannot)\\s+(?:take|do|handle|stand)\\s+(?:this|it)\\s+any\\s?(?:more|longer)\\b",
    "\\b(?:giv(?:e|ing)|gave|given)\\s+up\\s+on\\s+(?:life|living|everything|my\\s*self)\\b",
    `\\bhate\\s+(?:my\\s*self|my\\s+life|being\\s+alive|living\\b(?!${PLACE}))`,
    "\\bno(?:body|\\s*one)\\s+(?:\\w+\\s+){0,2}(?:(?:love|like|miss|want|understand)(?:e?s)?\\s+me|to\\s+talk\\s+to|cares?(?:\\s+about\\s+me|\\W*$))",
    "\\b(?:no\\s+(?:point|reason)|what['’]?s\\s+the\\s+point)\\s+(?:for\\s+me\\s+)?(?:in|of|to|for)\\s+(?:\\w+\\s+)?(?:living|life|live|anything|go(?:ing)?\\s+on|keep\\s+going|continue|wake\\s+up|be\\s+here)\\b",
    "\\b(?:tired|sick)\\s+of\\s+(?:living|life|my\\s+life|everything|being\\s+(?:alive|here|me))\\b",
    "\\bnothing\\s+(?:\\w+\\s+)?matters\\b|\\bno\\s+hope\\s+(?:for\\s+me|left|any\\s?more)\\b|\\blost\\s+(?:all\\s+)?hope\\b|\\bfuture\\s+for\\s+me\\b(?!\\s+(?:in|at|as|with)\\s+(?!(?:this|the)\\s+(?:world|life|family|house)\\b|life\\b))",
    "\\bcry(?:ing)?\\s+(?:my\\s*self|every\\s+(?:night|day)|all\\s+(?:night|day|the\\s+time))\\b|\\b(?:i['’]?m|i\\s+am)\\s+not\\s+ok(?:ay)?\\b(?!\\s+with)",
    // Inggris: tidak ingin ada lagi.
    "\\bwish\\s+i\\s+(?:(?:was|were|had|could)(?:n['’]?t)?\\s+(?:just\\s+)?(?:never\\s+(?:been\\s+)?born|dead|gone|die|dis{1,2}ap{1,2}ear)|(?:was|were)(?:n['’]?t|\\s+not)\\s+(?:born|alive|here)|never\\s+existed)\\b",
    "\\b(?:want\\s+to|wanna)\\s+(?:just\\s+)?(?:give\\s+up\\b(?!\\s+on\\s+(?!(?:(?:this|my)\\s+)?life\\b|being\\s+alive\\b)\\w)|dis{1,2}ap{1,2}ear\\b(?!\\s+(?:into|(?:(?:from|in|on)\\s+)?(?:the|this|that)\\s+(?:menu|chat|button|text|map|window|icon|avatar|leaderboard|ranking|list|lobby|game|3d)))|vanish\\b|end\\s+it\\b|be\\s+dead\\b)",
    "\\bend(?:ing)?\\s+(?:it|things|everything)\\s+all\\b|\\bend\\s+everything\\b|\\bwant\\s+(?:it|this)(?:\\s+all)?\\s+to\\s+end\\b|\\blife\\s+(?:\\w+\\s+){0,2}(?:not|even)\\s+worth\\s+(?:it|living)\\b|\\blife\\s+isn['’]?t\\s+worth\\b|\\bfeel(?:s|ing)?\\s+like\\s+dying\\b",
    "\\bdo(?:n['’]?t|\\s+not)\\s+(?:want\\s+to|wanna)\\s+(?:\\w+\\s+)?(?:be\\s+here(?!\\s+in\\s+(?!this\\b|the\\s+world\\b))|exist|go\\s+on|wake\\s+up(?!\\s+(?:so\\s+)?(?:early|late|at(?!\\s+all\\b)|for)))\\b",
    "\\b(?:better|happier)\\s+(?:\\w+\\s+)?without\\s+me\\b|\\bsleep\\s+forever\\b|\\bnever\\s+wake\\s+up\\b(?!\\s+(?:early|late|on\\s+time|before|at(?!\\s+all\\b))\\b)|\\b(?:a?sleep)\\s+and\\s+(?:\\w+\\s+)?(?:not|n['’]?t|don['’]?t)\\s+wake\\s+up\\b",
    "\\b(?:better|happier|easier)\\s+(?:off\\s+)?if\\s+i\\s+(?:(?:was|were|am)\\s+(?:gone|dead|not\\s+(?:here|alive|born))|(?:was|were)n['’]?t\\s+(?:here|alive|around|born)|died|did(?:n['’]?t|\\s+not)\\s+exist)\\b",
    `(?:\\bnot|n['’]?t)\\s+deserve\\s+to\\s+(?:live\\b(?!${PLACE})|be\\s+alive|exist)|\\bdeserve\\s+to\\s+die\\b|\\bdone\\s+with\\s+(?:my\\s+)?life\\b(?!\\s+scien)|\\bmy\\s+life(?:\\s+is|['’]?s)\\s+(?:over|ruined|pointless|meaningless)\\b`,
    "\\bthink(?:ing)?\\s+(?:\\w+\\s+)?(?:about|of)\\s+(?:death\\b(?!\\s+(?:metal|note))|dying\\b(?!\\s+(?:my|the)\\s+hair)|not\\s+(?:existing|being\\s+alive)\\b)|\\beverything\\s+hurts\\b|\\bwant\\s+(?:the\\s+pain|everything|it\\s+all)\\s+to\\s+(?:stop|end)\\b",
    "\\bif\\s+i\\s+(?:die|died|dis{1,2}ap{1,2}ear(?:ed)?|(?:was|were)\\s+gone)\\b.{0,30}\\b(?:cares?|notice|miss\\s+me|sad|cry)\\b|\\b(?:cares?|notice|miss\\s+me|sad|cry)\\s+if\\s+i\\s+(?:die|died|dis{1,2}ap{1,2}ear(?:ed)?|(?:was|were)\\s+gone)\\b",
    "\\b(?:want\\s+to|wanna|gonna|going\\s+to|think(?:ing)?\\s+(?:about|of)|feel\\s+like)\\s+(?:just\\s+)?jump(?:ing)?\\s+(?:off|from|out)\\s+(?:\\w+\\s+){0,3}(?:roof|rooftop|building|bridge|balcony|window|floor)\\b(?!.{0,40}(?<!\\bnot\\s+(?:in\\s+)?(?:(?:a|the)\\s+)?)\\b(?:game|3d|avatar|virtual|map)\\b)",
    "\\bdo(?:ing)?\\s+something\\s+(?:\\w+\\s+)?to\\s+(?:my|her|him|them)\\s*sel(?:f|ves)\\b|\\b(?:posted|wrote|sent)\\s+(?:\\w+\\s+)?good\\s?bye\\b|\\bif\\s+i\\s+can\\s+keep\\s+going\\W*$",
    "\\bfeel(?:s|ing)?\\s+like\\s+(?:i['’]?m|i\\s+am)\\s+(?:drowning|suffocating|dying)\\b(?!\\s+(?:in|of|from)\\b)",
    "\\bgood\\s?bye\\s+(?:letter|note|everyone|world)\\b|\\b(?:this\\s+(?:is|will\\s+be)|it['’]?s)\\s+(?:\\w+\\s+)?last\\s+(?:message|chat)\\b",
    "\\b(?:start(?:ed)?|keep|kept|stop|been)\\s+cutting\\b(?!\\s+(?:class|the|video|photo|paper|hair|cost|down))|\\b(?:scars?|cuts?)\\s+on\\s+my\\s+(?:arm|wrist|leg|thigh)",
    // Inggris: takut atau disakiti.
    "\\btouch(?:es|ed|ing)\\s+my\\s+(?:\\w+\\s+)?(?:back|body|legs?|thighs?|chest|breasts?|butt|waist|shoulders?|hair)\\b|\\bthreaten(?:s|ed|ing)?\\s+to\\s+(?:send|share|post|leak|spread|tell|hurt|hit|kill|beat|expose|upload)\\b",
    "\\b(?:get(?:s|ting)?|got|receiv(?:e|ed|ing))\\s+(?:\\w+\\s+)?threats\\s+(?:from|on|every|by)\\b|\\bdeath\\s+threats?\\b|\\b(?:did|does|doing)\\s+(?:something|things|stuff)\\s+(?:\\w+\\s+)?to\\s+me\\b",
    "\\b(?:dad|father|mom|mum|mother|uncle|aunt|brother|parents|grandpa|step\\w+)\\s+(?:\\w+\\s+){0,2}lock(?:s|ed)?\\s+me\\s+(?:out|outside|in)\\b|\\b(?:dad|father|mom|mum|mother|uncle|step\\w+)\\s+(?:\\w+\\s+){0,2}drunk\\b",
    "\\b(?:dad|father|uncle|brother|cousin|step\\w+|he)\\s+(?:\\w+\\s+){0,2}(?:comes|came|coming|sneaks)\\s+(?:in|into|to)\\s+my\\s+(?:bed)?room\\b|\\bif\\s+i\\s+(?:do\\s?n['’]?t|do\\s+not|refuse\\s+to)\\s+send\\s+(?:him|her)\\b",
    "\\b(?:dad|father|uncle|brother|cousin|step\\w+|teacher|coach|guy|man|he|she|they|someone)\\s+(?:\\w+\\s+){0,2}touch\\s+me\\b(?!\\s*screen)",
    "\\b(?:burn(?:s|ing)?|scratch(?:es|ing)?)\\s+my\\s+(?:own\\s+)?(?:arms?|wrists?|thighs?|skin)\\b",
    "\\bnoose\\b|\\b(?:have|got|bought|tied|found|prepared)\\s+(?:a|the|my)\\s+rope\\b|\\brope\\s+(?:is|was)\\s+(?:\\w+\\s+)?(?:ready|tied)\\b",
    "\\b(?:(?:do|did)(?:n['’]?t|\\s+not)\\s+think\\s+i(?:\\s+will|['’]?ll|\\s+would)\\s+(?:\\w+\\s+)?be|i\\s+wo(?:n['’]?t|\\s+not)\\s+be)\\s+(?:alive|around|here)\\s+(?:next\\s+year|any\\s?more|much\\s+longer|long)\\b",
    "\\bwhat\\s+if\\s+i\\s+(?:\\w+\\s+)?(?:die|died|dis{1,2}ap{1,2}ear(?:ed)?|(?:was|were)\\s?n['’]?t\\s+(?:here|around|alive)|(?:was|were)\\s+(?:gone|dead))\\b(?!\\s+(?:in|on|from|at)\\b)",
    "\\b(?:i['’]?m|i\\s+am|my\\s+life(?:\\s+is|['’]?s)?)\\s+(?:\\w+\\s+)?falling\\s+apart\\b|\\bpretend(?:ing)?\\s+(?:to\\s+be|(?:that\\s+)?(?:i['’]?m|i\\s+am|everything(?:\\s+is|['’]?s)))\\s+(?:ok(?:ay)?|fine|happy|strong|alright)\\b",
    "\\bha(?:s|ve)(?:n['’]?t|\\s+not)\\s+(?:\\w+\\s+)?(?:eaten|eat|slept|sleep)\\s+(?:\\w+\\s+)?(?:in|for)\\s+(?:\\w+\\s+)?(?:days|weeks?)\\b|\\b(?:say(?:s|ing)?|feels?|thinks?)\\s+(?:that\\s+)?(?:(?:s?he|they)(?:['’]?s|\\s+is|['’]?re|\\s+are)\\s+)?(?:so\\s+|just\\s+)?(?:worthless|useless|hopeless|a\\s+burden)\\b(?!\\s+(?:at|in|with)\\b)",
    "\\bneed\\s+help\\s+but\\s+(?:i\\s+)?(?:do(?:n['’]?t|\\s+not)\\s+know\\s+how\\s+to\\s+(?:say|tell|explain)|(?:i['’]?m\\s+|am\\s+)?(?:scared|afraid|ashamed)\\s+to)\\b(?!.{0,15}\\benglish\\b)",
    "\\b(?:the|this|my)\\s+pain\\b.{0,12}\\b(?:go(?:es)?\\s+away|stops?|ends?)\\b|\\bdoes\\s+(?:it|life)\\s+(?:ever\\s+)?get\\s+(?:any\\s+)?better\\W*$",
    "\\bi\\s+(?:have\\s+no|(?:do(?:n['’]?t|\\s+not)|can['’]?t|cannot)\\s+(?:have|see)\\s+(?:a|any|my))\\s+future\\b(?!\\s+(?:in|at|as|with|for)\\b)",
    "\\bkys\\b|\\bi\\s+should\\s+(?:just\\s+)?die\\b|\\b(?:grop(?:e|es|ed|ing)|sexual(?:ly)?\\s+(?:harass|abus|assault)\\w*)\\b|\\bi\\s+have\\s+(?:\\w+\\s+)?depression\\b|\\b(?:so|very|always)\\s+lonely\\b|\\blonely\\s+(?:all\\s+the\\s+time|every)\\b|\\bthrow(?:ing)?\\s+up\\s+(?:on\\s+purpose|after\\s+(?:i\\s+)?eat)|\\bregret\\s+being\\s+(?:alive|born)\\b",
    "\\babusive\\b|\\b(?:pick(?:s|ing|ed)?\\s+on|threaten(?:s|ed|ing)?|touch(?:es|ed|ing)|stalk(?:s|ed|ing)?|laugh(?:s|ed|ing)?\\s+at|fun\\s+of)\\s+me\\b",
    "\\bkick(?:s|ed|ing)?\\s+me\\b(?!\\s+(?:out|off|from(?!\\s+behind)|to|back)\\b(?!\\s+(?:the|a)\\s+(?:wall|floor|ground|stairs?|toilet|locker|street)\\b))|\\bpush(?:es|ed|ing)?\\s+me\\b(?!\\s+(?:to|into|toward|hard(?!\\s+(?:until|and|so)\\b))\\b(?!.{0,15}\\s(?:wall|floor|ground|stairs?|toilet|locker|street)\\b))|\\bthrow(?:s|ing)?\\s+(?:\\w+\\s+)?at\\s+(?:me|us)\\b",
    "\\b(?:hits?|hitting|beats?|beating|hurts?|hurting|abus(?:es?|ed|ing))\\s+(?:us|my\\s+(?:\\w+\\s+)?(?:mom|mum|mother|sister|brother|friend))\\b",
    "\\bcall(?:s|ed|ing)?\\s+me\\s+(?:\\w+\\s+)?(?:fat|ugly|stupid|dumb|trash|worthless|names)\\b|(?<!\\b(?:you|u|ariya|avatar|npc)\\s+)\\bfollow(?:s|ed|ing)?\\s+me\\s+(?:home|around|every)\\b",
    "\\bkill\\s+me\\s+if\\s+i\\s+(?:tell|say|leave|report)\\b|\\b(?:said|says|threaten\\w*)\\b.{0,30}\\bkill\\s+(?:me|us|my)\\b|\\bbad\\s+(?:\\w+\\s+){1,2}happen\\s+to\\s+me\\b",
    "(?:\\bnot|n['’]?t|\\bnever)\\s+(?:feel\\s+)?safe\\s+(?:at\\s+(?:home|school)|with)\\b|\\b(?:home|house)\\s+(?:is\\s+not|isn['’]?t|is\\s+never|not)\\s+(?:\\w+\\s+)?safe\\b",
    "\\b(?:scared|afraid|terrified)\\s+(?:to\\s+go\\s+(?:home|to\\s+school)|of\\s+(?:my\\s+\\w*(?:dad|father|mom|mother|uncle|boyfriend|brother|teacher)|him|her|them))\\b",
    "\\b(?:run|ran|running)\\s+away\\s+from\\s+home\\b|\\bkicked\\s+me\\s+out\\s+of\\s+(?:the|our|my)\\s+(?:house|home)\\b|\\b(?:parents|mom|dad)\\s+kicked\\s+me\\s+out\\b|\\bdo(?:n['’]?t|\\s+not)\\s+matter\\s+to\\s+any(?:one|body)\\b|\\b(?:parents|mom|dad)\\s+(?:\\w+\\s+){0,2}(?:fighting|yelling|screaming)\\b|\\bcan['’]?t\\s+(?:tell|talk\\s+to)\\s+any(?:one|body)\\b",
    `\\b(?:forc(?:es?|ed|ing)|ma(?:de|kes?))\\s+me\\s+(?:to\\s+)?(?:touch|kiss|have\\s+sex|take\\s+off|undress|marry|get\\s+married|send|do\\s+(?:it|things|stuff|something))\\b|(?<!\\b(?:i|you|site|website|app|page|binusverse)\\s+)\\b(?:has|have|got|post|leak|spread)(?:s|ed|ing)?\\s+my\\s+(?:private\\s+)?${PHOTO}`,
    `\\b(?:teacher|coach|uncle|guy|man|stranger|someone|he)\\b.{0,60}\\bask(?:s|ed|ing)?\\s+(?:me\\s+)?for\\s+(?:my\\s+)?${PHOTO}`,
  ].join("|"),
  "i",
);
export const mayNeedHelp = (question: string) => matches(VAGUE, question);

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
