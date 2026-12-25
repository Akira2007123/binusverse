import assert from "node:assert/strict";
import { test } from "node:test";
import { accountId, apiUrl, isToken } from "../../scripts/asisten/cloudflare";
import { CHECKS } from "../../scripts/asisten/questions";
import { ASSISTANT, QUESTION_LENGTH } from "@/content/assistant";
import { GUIDE } from "@/content/guide";
import { decide, prompt, readReply } from "@/server/assistant/answer";
import { isGreeting, isThanks, needsHelp, withoutPersonalData } from "@/server/assistant/fixed";
import { closest, SOURCES } from "@/server/assistant/knowledge";
import { ASSISTANT_LIMITS, MAX_BODY_BYTES } from "@/server/config";
import { limit } from "@/server/rateLimit";
import { askBody } from "@/server/schemas";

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
    ["biaya kuliah berapa", undefined],
    // Bukan tentang akun situs ini, jadi jangan dijawab "gratis".
    ["kuliah di binus bayar berapa", undefined],
    ["kuliahnya gratis ga", undefined],
    ["cara daftar binus gimana", undefined],
    ["how do i register for binus", undefined],
    ["cara daftar beasiswa", undefined],
    ["daftar kuliah di web ini bisa?", undefined],
    ["cara hapus akun", undefined],
    ["binus di jalan apa", undefined],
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
  for (const text of ["Halo!", "hai kak", "Terima kasih ya", "👋"])
    assert.ok(isGreeting(text), text);
  assert.ok(!isGreeting("halo, ada jurusan apa?"));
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
    "aku dipukulin terus di sekolah",
  ]) {
    assert.ok(needsHelp(text), text);
  }
  for (const text of [
    "cara daftar diri",
    "mau hidup di asrama",
    "kampusnya sudah mati lampu?",
    "lampu lab dimatikan jam berapa",
  ]) {
    assert.ok(!needsHelp(text), text);
  }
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
