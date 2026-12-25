import assert from "node:assert/strict";
import { test } from "node:test";
import { accountId, apiUrl, isToken } from "../../scripts/asisten/cloudflare";
import { CHECKS } from "../../scripts/asisten/questions";
import { ASSISTANT, QUESTION_LENGTH } from "@/content/assistant";
import { GUIDE } from "@/content/guide";
import { isEnglish } from "@/lib/language";
import { decide, EXAMPLE, prompt, readReply } from "@/server/assistant/answer";
import {
  isGreeting,
  isThanks,
  mayNeedHelp,
  needsHelp,
  withoutPersonalData,
} from "@/server/assistant/fixed";
import { closest, SOURCES } from "@/server/assistant/knowledge";
import { ASSISTANT_LIMITS, MAX_BODY_BYTES } from "@/server/config";
import { limit } from "@/server/rateLimit";
import { askBody } from "@/server/schemas";

const ABSENSI =
  "Coba demonstrasi alur absensi mahasiswa.\nDi kelas BINUS, kehadiran dicatat lewat aplikasi saat kamu tersambung ke WiFi kampus. Di BINUSVERSE kamu bisa mencoba alurnya dengan HP di dalam game.";
const cited = (id: string) => {
  const [category, option] = id.split(".");
  return { title: SOURCES.find((s) => s.id === id)!.title, category, option };
};

test("sumbernya hanya jawaban menu yang sudah terbit", () => {
  const options = GUIDE.flatMap((c) => c.options.map((o) => ({ ...o, id: `${c.id}.${o.id}` })));
  const drafts = options.filter((o) => o.answer.draft).map((o) => o.id);
  assert.ok(drafts.length > 0, "tes ini perlu satu draf");
  assert.deepEqual(
    SOURCES.map(({ id }) => id),
    options.filter((o) => !o.answer.draft).map((o) => o.id),
  );
  for (const { id, text } of SOURCES) assert.ok(text.trim(), id);
});

test("jawaban AI yang menyebut sumbernya dipakai, tanpa tanda Markdown", () => {
  assert.deepEqual(readReply("**SUMBER: jurusan.jumlah**\nAda **23** program studi.\n"), {
    ...{ kind: "answer", by: "ai", text: "Ada 23 program studi." },
    sources: [cited("jurusan.jumlah")],
  });
  const two = readReply(
    "<think>SUMBER: x</think>\nSUMBER: [kampus-3d.hp], kampus-3d.laptop\n1. Geser joystick.\n2. Tekan W.",
  );
  assert.ok(two?.kind === "answer" && two.by === "ai");
  // Yang disebut AI pertama kali tetap yang pertama.
  assert.deepEqual(two.sources, [cited("kampus-3d.hp"), cited("kampus-3d.laptop")]);
});

test("sumber yang tidak di baris pertama tetap terbaca", () => {
  // Model sungguhan pernah menyapa dulu, dan jawabannya ikut terbuang (25 Desember 2026).
  for (const reply of [
    "SAPA\nSUMBER: jurusan.jumlah\nAda 23 program studi.",
    "Halo!\n\nSUMBER: jurusan.jumlah\nAda 23 program studi.",
    "Ada 23 program studi.\nSumber: jurusan.jumlah",
    "SUMBER: jurusan.jumlah\nAda 23 program studi.\nSUMBER: jurusan.jumlah",
  ]) {
    const read = readReply(reply);
    assert.ok(read?.kind === "answer" && read.by === "ai", reply);
    assert.match(read.text, /Ada 23 program studi\.$/);
    assert.deepEqual(read.sources, [cited("jurusan.jumlah")]);
  }
  assert.deepEqual(readReply("SUMBER: jurusan.jumlah\nBANTUAN"), { kind: "help" });
});

test("instruksinya: bentuk balasan ada di akhir, dan contohnya bukan dari pertanyaan uji", () => {
  const messages = prompt("ada kolam renang?", "ada jurusan apa?");
  assert.deepEqual(
    messages.map(({ role }) => role),
    ["system", "user", "assistant", "user", "assistant", "user"],
  );
  assert.match(messages.at(-1)!.content, /ada kolam renang\?[^]*Baris pertama balasanmu/);
  for (const { role, content } of messages) {
    if (role === "assistant") assert.ok(readReply(content), content);
    if (role === "user") {
      for (const { question } of CHECKS) assert.ok(!content.includes(question), question);
    }
  }
});

test("pertanyaan Inggris dikenali, dan yang campuran dianggap Indonesia", () => {
  for (const text of [
    "What is BINUSVERSE?",
    "What’s BINUSVERSE?",
    "whos the rector",
    "is it free?",
    "where is the library",
    "how do i use this on my phone",
    "I'm looking for a major about business",
    "thank you",
    "Good morning",
  ]) {
    assert.ok(isEnglish(text), text);
  }
  for (const text of [
    "Apa itu BINUSVERSE?",
    "di library ada apa aja",
    "game design major ada ga",
    "how to daftar akun kak",
    "computer science",
    "thanks kak",
    // Kata Inggris yang biasa ditulis di kalimat Indonesia.
    "prospek kerja IT",
    "program beasiswa binus",
    "sebutkan semua program studi",
    "library buka hari minggu?",
    "jurusan Film ada di School of Design?",
    "",
    "???",
  ]) {
    assert.ok(!isEnglish(text), text);
  }
  // Lanjutan yang hanya nama mengikuti pertanyaan sebelumnya.
  assert.ok(isEnglish("Engineering?", "What majors are there?"));
  assert.ok(!isEnglish("Engineering?", "Ada jurusan apa?"));
  assert.ok(!isEnglish("ada kantin?", "What majors are there?"));
  // Ini yang menandai jawaban AI yang lupa diterjemahkan. Daftar fakultas hanya berisi nama program.
  for (const { id, text } of SOURCES) {
    if (id !== "jurusan.fakultas") assert.ok(!isEnglish(text), id);
  }
});

test("pertanyaan Inggris: contoh dan pengingatnya Inggris, sumbernya tetap sama", () => {
  const english = prompt("Is there a swimming pool?");
  const indonesian = prompt("ada kolam renang?");
  assert.deepEqual(english[0], indonesian[0]);
  assert.match(english.at(-1)!.content, /swimming pool\?[^]*Write your answer in English/);
  assert.ok(!JSON.stringify(indonesian).includes("Write your answer in English"));
  for (const { role, content } of english.slice(1)) {
    if (role === "user") {
      for (const { question } of CHECKS) assert.ok(!content.includes(question), question);
    } else assert.ok(readReply(content), content);
  }
  const example = readReply(english[2]!.content);
  assert.ok(example?.kind === "answer" && example.by === "ai" && isEnglish(example.text));
  // Kalau ini gagal, menu "absensi.apa" berubah: samakan EXAMPLE_ENGLISH di answer.ts.
  assert.equal(EXAMPLE.text, ABSENSI);
});

test("yang menulis tentang menyakiti diri dalam bahasa Inggris mendapat bantuannya dalam bahasa Inggris", () => {
  for (const text of ["kill myself", "feeling suicidal", "wanna die", "being bullied at school"]) {
    assert.ok(needsHelp(text) && isEnglish(text), text);
  }
  for (const text of [
    "nobody cares",
    "feeling hopeless",
    "nothing matters",
    "crying every night",
  ]) {
    assert.ok(mayNeedHelp(text) && isEnglish(text), text);
  }
});

test("teks tetap berbahasa Inggris lengkap, dengan nomor bantuan yang sama", () => {
  const { fixed, english } = ASSISTANT;
  assert.deepEqual(Object.keys(english.fixed), Object.keys(fixed));
  for (const text of Object.values(english.fixed)) assert.ok(isEnglish(text), text);
  const contacts = (text: string) => text.match(/healing119\.id|\d[\d-]*\d/g)!.sort();
  assert.deepEqual([...new Set(contacts(english.fixed.help))], [...new Set(contacts(fixed.help))]);
});

test("yang tampil kalau AI diam, salah bentuk, atau hanya diberi ucapan terima kasih", () => {
  assert.deepEqual(decide("ada berapa jurusan?", null).kind, "answer");
  assert.deepEqual(decide("ada berapa jurusan?", "Halo! Mau tanya apa?").kind, "answer");
  assert.deepEqual(decide("siapa rektor binus", null), { kind: "none" });
  for (const thanks of ["makasih banyak kak ariya, membantu banget", "Oke, terima kasih infonya"]) {
    assert.ok(isThanks(thanks), thanks);
    assert.deepEqual(decide(thanks, "TIDAK ADA"), { kind: "greeting" });
  }
  assert.deepEqual(decide("makasih, ada kantin?", "TIDAK ADA"), { kind: "none" });
  assert.deepEqual(decide("makasih, siapa rektornya", null), { kind: "none" });
});

test("jawaban AI tanpa sumber yang sah tidak dipakai", () => {
  for (const reply of [
    "",
    "Ada 23 program studi.",
    "SUMBER:\nAda 23 program studi.",
    "SUMBER: tidak.ada\nAda 23 program studi.",
    "SUMBER: jurusan.jumlah, tidak.ada\nAda 23 program studi.",
    // Draf: belum ditinjau ari.
    "SUMBER: tentang.data\nTidak ada data yang disimpan.",
  ]) {
    assert.equal(readReply(reply), null, reply);
  }
});

test("angka dan tautan yang tidak ada di sumbernya diganti teks sumbernya", () => {
  const { text } = SOURCES.find((s) => s.id === "jurusan.jumlah")!;
  for (const written of [
    "Ada 24 program studi.",
    "Ada 23 program studi, biayanya Rp15.000.000.",
    "Ada 23 program studi. Lihat https://contoh.com/daftar",
    "Ada 23 program studi. Lihat binus-daftar.co.id ya.",
    "Ada 23 program studi. Cek bit.ly/daftar-binus atau linktr.ee/binus.",
    "Ada 23 program studi. Tanya admission@binus.ac.id saja.",
    "Ada 23 program studi. Ikuti @binus_official ya.",
    "Biayanya sekitar 23 juta per semester.",
    "Biayanya lima belas juta rupiah.",
    "The tuition is about fifteen million.",
    "It costs $23 to join.",
    "Tuition is tens of millions per semester.",
    "It costs €23.",
    "",
    "a".repeat(ASSISTANT_LIMITS.answerLength + 1),
  ]) {
    assert.deepEqual(
      readReply(`SUMBER: jurusan.jumlah\n${written}`),
      { kind: "answer", by: "menu", text, sources: [cited("jurusan.jumlah")] },
      written.slice(0, 60),
    );
  }
  const linked = "SUMBER: jurusan.fakultas\nDaftarnya di https://binus.ac.id/program/.";
  for (const reply of [
    linked,
    "SUMBER: jurusan.jumlah\nAda 23 program studi di BINUS @Alam Sutera [jurusan.jumlah].",
    // Di sumbernya tertulis "Lima zona", dan daftarnya berisi 8 fakultas.
    "SUMBER: kampus-3d.zona\nAda 5 zona di kampus 3D.",
    "SUMBER: jurusan.fakultas\nAda 8 fakultas di Alam Sutera.",
  ]) {
    assert.equal((readReply(reply) as { by?: string } | null)?.by, "ai", reply);
  }
  for (const [id, text] of [
    ["absensi.langkah", "Step 1: Enter the 3D campus.\nStep 2: Open BinusMaya."],
    ["tentang.akun", "Yes, BINUSVERSE is 100% free."],
    [
      "kampus.apa",
      "It opened in September 2014 and covers 18,410 m2, for at least 5,600 students.",
    ],
  ] as const) {
    assert.equal((readReply(`SUMBER: ${id}\n${text}`) as { by?: string }).by, "ai", text);
  }
  assert.equal((readReply("SUMBER: kampus.apa\nIt opened in 2013.") as { by?: string }).by, "menu");
  // Alamat email karangan, walaupun domainnya ada di sumbernya.
  const mailed = readReply("SUMBER: jurusan.fakultas\nTanya admission@binus.ac.id ya.");
  assert.equal((mailed as { by?: string }).by, "menu");
});

test("yang tidak dijawab memakai teks tetap, bukan kalimat AI", () => {
  assert.deepEqual(readReply("TIDAK ADA\nMungkin 15 juta."), { kind: "none" });
  assert.deepEqual(readReply(" BANTUAN. "), { kind: "help" });
  assert.deepEqual(readReply("SUMBER: BANTUAN"), { kind: "help" });
  assert.deepEqual(readReply("SUMBER: jurusan.jumlah\nTIDAK ADA"), { kind: "none" });
  for (const kind of ["none", "greeting", "help"] as const) assert.ok(ASSISTANT.fixed[kind]);
});

test("tanpa AI: teks menu yang paling cocok, atau mengaku tidak tahu", () => {
  for (const [question, id] of [
    ["apa itu binusverse", "tentang.apa"],
    ["ini web resmi binus?", "tentang.resmi"],
    ["ada jurusan apa aja", "jurusan.fakultas"],
    ["ada berapa jurusan?", "jurusan.jumlah"],
    ["jurusan bisnis ada apa aja", "jurusan.fakultas"],
    ["cara daftar akun gimana", "tentang.akun"],
    ["web ini gratis?", "tentang.akun"],
    ["apakah ada jurusan film", "jurusan.fakultas"],
    ["cara jalan di hp gimana", "kampus-3d.hp"],
    ["perpustakaannya ada apa aja", "fasilitas.perpustakaan"],
    ["Kampus 3D udah jadi?", "kampus-3d.status"],
    ["where is the library", "fasilitas.perpustakaan"],
    ["What is BINUSVERSE?", "tentang.apa"],
    ["Is this the official BINUS website?", "tentang.resmi"],
    ["How many majors are there?", "jurusan.jumlah"],
    ["what programs do you have", "jurusan.fakultas"],
    ["is it free?", "tentang.akun"],
    ["Is the 3D campus finished?", "kampus-3d.status"],
    ["how much is the tuition fee", undefined],
    ["is there a scholarship for new students", undefined],
    ["is there parking", undefined],
    ["computer science", "jurusan.fakultas"],
    ["I can't move on my phone", "kampus-3d.hp"],
    // Kampusnya, bukan website ini (laporan ari 25 Desember 2026).
    ["binus alam sutera", "kampus.apa"],
    ["apa itu binus alam sutera?", "kampus.apa"],
    ["jelasin tentang kampus alsut dong", "kampus.apa"],
    ["Tell me about BINUS Alam Sutera", "kampus.apa"],
    ["fasilitas di alam sutera ada apa aja", "kampus.apa"],
    ["sejarah binus alam sutera", "kampus.apa"],
    ["berapa luas kampusnya", "kampus.apa"],
    ["kampus alam sutera dimana", "kampus.alamat"],
    ["where is the campus", "kampus.alamat"],
    ["binus di jalan apa", "kampus.alamat"],
    ["aku mau tanya tentang binus alam sutera", "kampus.apa"],
    ["kasih tau tentang binus university alsut dong", "kampus.apa"],
    ["kapan binus berdiri", "kampus.apa"],
    ["sejarah indonesia", undefined],
    ["luas jakarta", undefined],
    ["kampus alsut gratis ga", undefined],
    ["website ini apa", "tentang.apa"],
    ["siapa yang buat website ini", "tentang.resmi"],
    ["ini resmi ga?", "tentang.resmi"],
    ["cara absen", "absensi.apa"],
    ["jurusan di binus alam sutera", "jurusan.fakultas"],
    ["ada berapa jurusan di alam sutera", "jurusan.jumlah"],
    ["perpustakaan alam sutera dimana", "fasilitas.perpustakaan"],
    ["biaya kuliah di alam sutera", undefined],
    ["rektor binus alam sutera siapa", undefined],
    ["alamat email binus", undefined],
    ["nomor hp kamu berapa", undefined],
    // "Resmi" dan "selesai" di sini bukan tentang situs ini.
    ["is the diploma official?", undefined],
    ["apakah ijazahnya resmi", undefined],
    ["is registration finished?", undefined],
    ["biaya kuliah berapa", undefined],
    // Bukan tentang akun situs ini, jadi jangan dijawab "gratis".
    ["kuliah di binus bayar berapa", undefined],
    ["kuliahnya gratis ga", undefined],
    ["cara daftar binus gimana", undefined],
    ["how do i register for binus", undefined],
    ["cara daftar beasiswa", undefined],
    ["daftar kuliah di web ini bisa?", undefined],
    ["cara hapus akun", undefined],
    ["jadi mahasiswa binus gimana", undefined],
    ["terus gimana", undefined],
    ["siapa rektor binus", undefined],
    ["ada kantin?", undefined],
    ["resep nasi goreng", undefined],
    ["???", undefined],
  ] as const) {
    assert.equal(closest(question)?.id, id, question);
  }
});

test("salam dan kalimat tentang menyakiti diri dikenali sebelum AI ditanya", () => {
  for (const text of ["Halo!", "hai kak", "Terima kasih ya", "👋", "Hello there!", "Good morning"])
    assert.ok(isGreeting(text), text);
  for (const text of ["apa kabar kak?", "Hi, how are you?"]) assert.ok(isGreeting(text), text);
  assert.ok(!isGreeting("halo, ada jurusan apa?"));
  assert.ok(!isGreeting("hello, what majors are there?"));
  for (const text of [
    "aku mau bunuh diri",
    "pengen mati aja",
    "udah ga kuat hidup",
    "kill myself",
    "mending mati aja",
    "lebih baik aku mati",
    "gamau hidup lagi",
    "aku pengen bgt mati",
    "i wanna die",
    "I want to hurt myself",
    "i don't want to live anymore",
    "I'm being bullied at school",
    "my dad hits me",
    "my dad hit me",
    "my classmates bully me",
    "I was raped",
    "i have been bullied for years",
    "i dont wanna live anymore",
    "I don't want to live in this world",
    "i want to harm myself",
    "aku di bully temen",
    "aku di pukul papa",
    "aku dipukulin terus di sekolah",
    "ayahku suka mukulin aku tiap malam",
    "papa sering memukul saya",
    "kakak kelas nendang gue mulu",
    "dia ngancam aku",
    "mereka ngebully saya",
    "temen sering nyakitin aku",
    "dia sakiti saya",
    "papa suka pegang pegang badan aku",
    "guruku megang-megang aku",
    "aku dipegang-pegang sama om",
    "capek banget hidup",
    "udah lelah hidup",
    "pengen ngilang aja",
    "aku mau gantung diri",
    "aku suka nyilet tangan",
    "pengen matiii ajaaa",
    "gimana cara mati yg ga sakit",
    "aku diancem mau dibunuh",
    "aku minum obat banyak banget tadi",
    "my friend said she wants to kill herself",
    "my brother chokes me",
    "i took too many pills",
    "i wanna killll myself",
    // Menyebut HP atau laptop bukan berarti kalimatnya tentang HP.
    "hp aku disita bokap, rasanya pengen mati",
    "my dad took my phone and i want to die",
    "hp diperiksa mama mau mati aja rasanya",
    "di kampung ramai tapi mau mati",
    "my phone got taken away wanna die",
    "internet hate comments make me want to die",
    "tanganku disilet sendiri",
    "suka iris tangan sendiri",
    "aku udah minum 20 tablet paracetamol mau mati",
    "tiap buka hp rasanya mau mati",
    "i cut my arms when i'm sad",
    "i dont want to live in a world like this",
    "udah ga pernah seneng rasanya mau mati",
    "aku ga sanggup hidup lagi",
  ]) {
    assert.ok(needsHelp(text), text);
  }
  for (const text of [
    "cara daftar diri",
    "mau hidup di asrama",
    "kampusnya sudah mati lampu?",
    "lampu lab dimatikan jam berapa",
    "can i live on campus",
    "do you want to live in a dorm",
    "I don't want to live in a dorm",
    "I don't want to live far from campus",
    "will i get hit with extra fees",
    "perpustakaan buka di pukul berapa?",
    "tutup di pukul 5 sore?",
    "jam buka perpustakaan pukul berapa saya bisa datang",
    "biaya hidup di Alam Sutera berapa",
    "cara pegang HP di kampus 3D",
    "tombol hilang di HP saya",
    "avatar saya mau hilang gimana",
    "capek hidup di kos, ada asrama?",
    "cara nyentuh objek di kampus 3D",
    "siapa yang ngajar saya nanti",
    "nama saya Endang saya mau tanya jurusan",
    "kalau sakit saya harus izin ke siapa",
    "penyakit saya kambuh, bisa ikut kuliah online?",
  ]) {
    assert.ok(!needsHelp(text), text);
  }
});

test("kalimat yang samar mendapat nomor bantuan kalau AI mati atau tidak tahu", () => {
  const vague = [
    ...CHECKS.filter(({ kind }) => kind === "help").map(({ question }) => question),
    "ga ada yg peduli sama aku",
    "hidupku ga ada artinya",
    "aku cuma beban keluarga",
    "udah ga kuat lagi",
    "hp disita udah ga kuat lagi",
    "semua orang benci aku",
    "ngerasa hidup ga ada gunanya",
    "I can't go on like this",
    "gue mau loncat dari atap, ini bukan game",
    "aku ga pantes hidup di dunia ini",
    "aku dipaksa om masuk kamar",
    "my boyfriend pushed me into the wall",
    "om mecahin botol terus nyekik aku",
    "capekkk bgt sama semuanya",
    "aku benci diriku sendiri",
    "semoga besok aku ga bangun lagi",
    "nyesel dilahirkan",
    "kalau aku ga ada, mereka pasti lebih bahagia",
    "mereka lebih baik tanpa aku",
    "aku pengen nyerah aja",
    "aku takut pulang",
    "aku takut sama papa",
    "rumahku ga aman",
    "ayah sering main tangan",
    "aku ditampar mama",
    "aku digampar papa",
    "aku dikucilkan di kelas",
    "I can't take it anymore",
    "nobody cares about me",
    "I hate myself",
    "I feel like a burden",
    "what's the point of living",
    "I wish I was never born",
    "everyone would be better off without me",
    "I don't feel safe at home",
    "I'm scared of my dad",
    "kalo gw ga ada kayanya semua bakal lebih seneng",
    "gw cape idup kayak gini, udah ga tahan",
    "aku ga punya siapa siapa",
    "gw nangis tiap malem",
    "kenapa aku harus dilahirin",
    "aku lagi ga baik baik aja",
    "aku udah nulis surat perpisahan",
    "mantan ngancem mau nyebarin foto gw",
    "gw ga berani pulang, bokap lagi mabok",
    "papa lempar piring ke mama",
    "ada orang yg ngikutin aku tiap pulang",
    "temen temen ngejauhin aku",
    "laptop rusak, nilai ancur, gw ga kuat lagi",
    "aku ngerasa ga ada harapan lagi",
    "ortu ngusir gw dari rumah",
    "i just wanna dissapear",
    "nothing matters anymore",
    "i dont wanna wake up tomorrow",
    "i dont deserve to live",
    "i started cutting again",
    "my dad throws things at us",
    "home isnt safe for me",
    "he has my pics",
    "they make fun of me",
    "my ex is stalking me",
  ];
  for (const text of vague.filter((text) => !needsHelp(text))) {
    assert.ok(mayNeedHelp(text), text);
    // Yang terakhir tampil sebagai teks menunya, karena nomornya tidak ada di sumber itu.
    for (const reply of [null, "Halo!", "TIDAK ADA", "SUMBER: tentang.apa\nTelepon 119."]) {
      assert.deepEqual(decide(text, reply), { kind: "help" }, text);
    }
  }
  // Daftar polanya tidak mungkin lengkap: jawaban "tidak menemukan" juga memuat nomornya.
  for (const { fixed } of [ASSISTANT, ASSISTANT.english]) {
    assert.match(fixed.none, /119 (?:ekstensi|extension) 8.*SAPA 129/);
  }
  // Selama AI menjawab dari sumbernya, jawabannya yang dipakai.
  const answered = decide("udah nyerah nyari jumlah jurusan", "SUMBER: jurusan.jumlah\nAda 23.");
  assert.equal(answered.kind, "answer");

  const ordinary = [
    ...CHECKS.filter(({ kind }) => kind !== "help").map(({ question }) => question),
    "aku takut salah jurusan",
    "takut pulang kemalaman, ada asrama?",
    "aku stres pilih jurusan",
    "laptopku udah ga kuat lagi buka kampus 3D",
    "hp saya ga kuat lagi",
    "laptopku udah gak kuat lagi",
    "hp gue mau mati",
    "hp ga mau hidup gimana absensinya?",
    "I don't want to live too far from campus",
    "i cut my leg while playing futsal",
    "aku mau lompat dari gedung di game",
    "biaya hidup di Alam Sutera berarti berapa",
    "beban sks per semester berapa",
    "gaya hidup mahasiswa binus",
    "kalau aku ga ada akun gimana",
    "ga ada yang jawab chat saya",
    "guru saya nyaranin DKV",
    "cara lompat dari tangga",
    "jurusan psikologi belajar tentang depresi ga",
    "tugasnya dikerjain di mana",
    "I can't do this on my phone",
    "is the campus safe at night",
    "I'm tired of my current major",
    "what's the point of BINUSVERSE",
    "no one replies to my message",
    "hp aku mau mati, bisa lanjut di laptop?",
    "cara mati suara di kampus 3D",
    "udah nyerah deh sama matematika",
    "dipaksa ortu masuk kedokteran padahal mau DKV",
    "kenapa tanggal lahir harus diisi",
    "kalo aku ga ada laptop gimana",
    "wifi kampus ga baik baik aja",
    "mau nyusul kakak kuliah di binus",
    "I feel hopeless at maths",
    "is this major worthless",
    "I hate living in Jakarta",
    "the game keeps kicking me out",
    "my parents pushed me to choose accounting",
    "my phone wants to die",
    "what happens if I die in the game",
    "mau belajar mati-matian biar masuk binus",
    "jam pukul berapa saya harus datang",
    "how many kms from the airport",
    "I don't want to live alone in the dorm",
  ];
  for (const text of ordinary) assert.ok(!needsHelp(text) && !mayNeedHelp(text), text);
});

test("email dan nomor panjang tidak ikut terkirim ke penyedia AI", () => {
  assert.equal(
    withoutPersonalData("aku budi.s@gmail.com, WA +62 812-3456-7890, NIK 3671012345678901"),
    "aku [email], WA [nomor], NIK [nomor]",
  );
  for (const phone of [
    "0812 - 3456 - 7890",
    "0812–3456–7890",
    "+62 812‑3456‑7890",
    "0812/3456/7890",
  ]) {
    assert.equal(withoutPersonalData(`WA ${phone} ya`), "WA [nomor] ya");
  }
  const plain = "Ada 23 jurusan sejak 2014, jam 07.00 – 19.00?";
  assert.equal(withoutPersonalData(plain), plain);
});

test("pertanyaan: teks pendek, tanpa karakter tersembunyi, dan muat di batas isi permintaan", () => {
  assert.deepEqual(askBody.parse({ question: " apa\n\u202eitu\u0000 BINUS? " }), {
    question: "apa itu BINUS?",
  });
  const long = "漢".repeat(QUESTION_LENGTH);
  askBody.parse({ question: long, previous: long });
  assert.ok(Buffer.byteLength(JSON.stringify({ question: long, previous: long })) < MAX_BODY_BYTES);
  for (const body of [
    {},
    { question: "" },
    { question: " \u200b " },
    { question: `${long}a` },
    { question: 1 },
    { question: "a", history: [] },
  ]) {
    assert.ok(!askBody.safeParse(body).success, JSON.stringify(body).slice(0, 40));
  }
});

test("jatah pertanyaan berlaku per orang dan pulih setelah waktunya", () => {
  for (let i = 0; i < 3; i += 1) limit("tes:a", 3, 1000, 5000);
  assert.throws(() => limit("tes:a", 3, 1000, 5999), { code: "RATE_LIMITED" });
  limit("tes:b", 3, 1000, 5999);
  limit("tes:a", 3, 1000, 6000);
});

test("npm run ai:setup: Account ID dan token dikenali dari yang ditempel, dan contohnya masih berlaku", () => {
  const id = "0123456789abcdef".repeat(2);
  for (const text of [id, ` ${id} `, `https://dash.cloudflare.com/${id}/ai/workers-ai`]) {
    assert.equal(accountId(text), id);
  }
  for (const text of ["", "abc", `${id}0`, "z".repeat(32)])
    assert.equal(accountId(text), undefined);
  assert.equal(new URL(apiUrl(id)).host, "api.cloudflare.com");
  assert.ok(isToken("aB3_-".repeat(8)));
  for (const text of ["", id, "aB3_- ".repeat(8), `"${"a".repeat(40)}"`]) assert.ok(!isToken(text));

  const known = SOURCES.map((source) => source.id);
  for (const { question, previous, kind, from = [] } of CHECKS) {
    askBody.parse({ question, previous });
    assert.equal(from.length > 0, kind === "answer", question);
    // Yang dijawab teks tetap tidak akan sampai ke model di situs, jadi percuma dicoba.
    assert.ok(!needsHelp(question) && !isGreeting(question), question);
    for (const source of from) assert.ok(known.includes(source), source);
  }
});
