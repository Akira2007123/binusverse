import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCOUNT, ACCOUNT_NAV_EN, AUTH_UI } from "@/content/account";
import { ASSISTANT, ASSISTANT_EN } from "@/content/assistant";
import { GALLERY_EN } from "@/content/gallery";
import { GUIDE } from "@/content/guide";
import { GUIDE_EN } from "@/content/guide.en";
import { GUIDE_UI, GUIDE_UI_EN } from "@/content/guideUi";
import { HERO_STATS, LANDING } from "@/content/landing";
import { HERO_STATS_EN, LANDING_EN, ZONES_EN } from "@/content/landing.en";
import { CHAT, CHAT_EN, chatProblemInEnglish, SUPPORT_EN } from "@/content/support";
import { TELEPORT } from "@/content/teleport";
import { ZONES } from "@/content/zones";
import { isEnglish } from "@/lib/language";
import { prompt } from "@/server/assistant/answer";
import { askBody } from "@/server/schemas";

/** Semua teks di dalam satu isi, dengan letaknya. */
function texts(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") return [[path, String(value(2, 3, "x"))]];
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, inner]) => texts(inner, `${path}.${key}`));
}

const PAIRS = [
  ["landing", LANDING, LANDING_EN],
  ["angka di hero", HERO_STATS, HERO_STATS_EN],
  ["zona", ZONES, ZONES_EN],
  ["akun", ACCOUNT.nav, ACCOUNT_NAV_EN],
  ["menu Ariya", GUIDE, GUIDE_EN],
  ["panel Ariya", GUIDE_UI, GUIDE_UI_EN],
  ["percakapan Ariya", { ...ASSISTANT, english: undefined }, ASSISTANT_EN],
  ["chat", CHAT, CHAT_EN],
] as const;

/** Bukan kalimat: alamat, berkas, ikon, dan ID. */
const NOT_TEXT = /\.(?:href|src|photo|ctaPhoto|icon|id|sourceHref|fallbackHref)$|\.links\./;

test("isi Inggris lengkap: letak dan jumlah teksnya sama dengan yang Indonesia", () => {
  for (const [name, id, en] of PAIRS) {
    assert.deepEqual(
      texts(en).map(([path]) => path),
      texts(id).map(([path]) => path),
      name,
    );
  }
});

test("tidak ada kalimat Indonesia yang tertinggal di isi Inggris", () => {
  const indonesian =
    /\b(?:yang|dan|atau|untuk|dengan|dari|kamu|ini|itu|tidak|belum|sudah|bisa|akan|di|ke|jurusan|kelas|perpustakaan|ruang|lobi|foto|langkah|buka|tutup|masuk|menit)\b/i;
  const all = [...PAIRS.map(([, , en]) => en), GALLERY_EN, SUPPORT_EN].flatMap((en) => texts(en));
  assert.ok(all.length > 300);
  // Nama tempat di menu Teleport memang berbahasa Indonesia, jadi ditulis apa adanya.
  const names = TELEPORT.groups.flatMap((group) => group.spots.map((spot) => spot.name));
  for (const [path, text] of all) {
    const rest = names.reduce((left, name) => left.replace(name, ""), text);
    if (!NOT_TEXT.test(path)) assert.ok(!indonesian.test(rest), `${path}: ${text}`);
  }
});

test("angka di isi Inggris sama dengan yang Indonesia", () => {
  // "18.410" = "18,410", dan "07.20" = "07:20". "3D" bukan angka.
  const numbers = (text: string) => [
    ...new Set(
      (text.replaceAll("3D", "").match(/\d+(?:[.,:]\d+)*/g) ?? [])
        .map((n) => n.replace(/[.,:]/g, ""))
        .sort(),
    ),
  ];
  for (const [name, id, en] of PAIRS) {
    const translated = new Map(texts(en));
    for (const [path, text] of texts(id)) {
      assert.deepEqual(numbers(translated.get(path)!), numbers(text), `${name}${path}`);
    }
  }
});

test("menu Ariya: ID, draf, dan tautannya sama, tautan dalam ke bagian yang sama di /en", () => {
  const shape = (menu: typeof GUIDE, home: string) =>
    menu.flatMap(({ id, options }) =>
      options.map(({ id: option, answer }) => [
        `${id}.${option}`,
        answer.draft ?? false,
        answer.link?.href.replace(home, "") ?? "",
      ]),
    );
  assert.deepEqual(shape(GUIDE_EN, "/en#"), shape(GUIDE, "/#"));
});

test("pertanyaan yang bahasanya tidak ketahuan mengikuti bahasa halamannya", () => {
  for (const text of ["Fashion?", "computer science", "BINUS Alam Sutera"]) {
    assert.ok(isEnglish(text, undefined, "en"), text);
    assert.ok(!isEnglish(text, undefined, "id"), text);
    assert.ok(!isEnglish(text), text);
  }
  assert.ok(!isEnglish("ada jurusan apa?", undefined, "en"));
  assert.ok(isEnglish("What majors are there?", undefined, "id"));
  assert.ok(!isEnglish("Engineering?", "Ada jurusan apa?", "en"));
  // Nomor bantuannya harus tampil dalam bahasa penulisnya, di halaman bahasa apa pun.
  for (const text of ["bunuh diri", "capek hidup", "dipukuli papa", "dibully teman"]) {
    assert.ok(!isEnglish(text, undefined, "en"), text);
  }
  for (const text of ["papa hits me", "mama beats me"]) assert.ok(isEnglish(text), text);
  const last = (lang?: "id" | "en") => prompt("Fashion?", undefined, lang).at(-1)!.content;
  assert.match(last("en"), /Write your answer in English/);
  assert.doesNotMatch(last(), /Write your answer in English/);
  assert.equal(askBody.parse({ question: "Fashion?", lang: "en" }).lang, "en");
  assert.ok(!askBody.safeParse({ question: "Fashion?", lang: "fr" }).success);
});

test("galat chat tampil dalam bahasa Inggris, yang tidak dikenal juga", () => {
  const seen = [
    { code: "SIGNED_OUT", message: "Sesimu sudah berakhir. Silakan login lagi." },
    { code: "MESSAGE_LIMIT", message: "Pesanmu sudah banyak. Coba kirim lagi nanti." },
    { message: AUTH_UI.offline },
    { message: AUTH_UI.crowded },
    { message: AUTH_UI.unavailable },
  ].map(chatProblemInEnglish);
  assert.equal(new Set(seen).size, seen.length);
  for (const text of seen) assert.ok(isEnglish(text), text);
});
