import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, afterEach, before, test } from "node:test";
import { PRIVACY_VERSION } from "@/content/privacy";
import { createPrisma } from "@/server/createPrisma";
import { isSignedIn } from "@/server/visitorSession";
import { admin, closeDatabase, loginUrl, prepareDatabase, webUrl } from "./database";
import {
  command,
  python,
  request,
  startService,
  stopServices,
  type Options,
} from "./pythonService";

/** Akun pengunjung lewat HTTP sungguhan: layanan Python (auth_service/) dan PostgreSQL. */

const PORT = 8111;
// Memuat nama pendaftarnya, dan itu boleh.
const PASSWORD = "Budi Santoso-2026";
const ADMIN_PASSWORD = "kuda baterai staples benar";
const ADMIN = { username: "admin", password: ADMIN_PASSWORD };
let readLog: () => string;

before(async () => {
  await prepareDatabase();
  command(["buat", "admin"], `${ADMIN_PASSWORD}\n${ADMIN_PASSWORD}\n`);
  readLog = await startService(PORT);
});
after(async () => {
  try {
    stopServices();
  } finally {
    await closeDatabase();
  }
});
afterEach(async () => {
  await admin.visitor.deleteMany();
  await admin.visitorCode.deleteMany();
  await admin.authAttempt.deleteMany();
  await admin.adminSession.deleteMany();
  await admin.securityEvent.deleteMany();
});

let mailsSent = 0;
async function send(path: string, method: string, body?: object, options: Options = {}) {
  const result = await request(path, {
    ...{ port: PORT, method, body: body && JSON.stringify(body) },
    ...options,
  });
  if (result.status === 202) mailsSent += 1;
  return result;
}
const cookie = (name: string, token: string | undefined): Options => ({
  headers: { cookie: `${name}=${token}` },
});
const FORM = {
  name: "Budi Santoso",
  email: "budi.santoso@gmail.com",
  phone: "0812-3456-7890",
  school: "SMA Negeri 1 Tangerang",
  password: PASSWORD,
  consent: PRIVACY_VERSION as string,
  website: "",
};
const register = (changes: Partial<typeof FORM> = {}) =>
  send("account/register", "POST", { ...FORM, ...changes });
const confirm = (token: string | undefined, code: string) =>
  send("account/register", "PUT", { code }, cookie("bv_code", token));
const signIn = (email: string, password: string) =>
  send("account/session", "POST", { email, password });
const profile = (token: string | undefined) =>
  send("account", "GET", undefined, cookie("bv_account", token));

/** Semua email di log layanan. Ditunggu sampai lengkap, karena log dibaca lewat pipa. */
async function mails() {
  const read = () => readLog().split("\n--- ").slice(1);
  for (let wait = 0; read().length < mailsSent; wait += 1) {
    assert.ok(wait < 1000, `${read().length} dari ${mailsSent} email muncul di log`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return read();
}
async function lastMail() {
  const text = (await mails()).at(-1) ?? "";
  return { subject: text.split("\n")[0], text, code: /\b\d{8}\b/.exec(text)?.[0] ?? "" };
}
async function createAccount(changes: Partial<typeof FORM> = {}) {
  const { token, text } = await register(changes);
  assert.ok(token, text);
  const done = await confirm(token, (await lastMail()).code);
  assert.equal(done.status, 200, done.text);
  return done.token;
}
/** Nomor berikutnya kembali ke nilai awal dari migrasinya. */
const restartIds = () =>
  admin.$executeRawUnsafe('ALTER TABLE binusverse."Visitor" ALTER COLUMN id RESTART');
const NO_FILTER = { page: "1", search: "", school: "", since: "", until: "" };
const listVisitors = (changes: Partial<typeof NO_FILTER>, options?: Options) =>
  send("admin/visitors", "POST", { ...NO_FILTER, ...changes }, options);
const eventKinds = async () =>
  (await admin.securityEvent.findMany({ orderBy: { createdAt: "asc" } })).map(({ kind }) => kind);
const wrongCode = (code: string) => (code === "00000000" ? "11111111" : "00000000");

test("mendaftar: akun baru ada setelah kode dari email dimasukkan, lalu langsung masuk", async () => {
  const sent = await register({ name: "  Budi   Santoso " });
  assert.equal(sent.status, 202, sent.text);
  assert.match(sent.cookie, /^bv_code=[\w-]{43}; Path=\/; Max-Age=900; HttpOnly; SameSite=Strict$/);
  assert.equal(await admin.visitor.count(), 0, "belum ada akun sebelum kodenya benar");
  const mail = await lastMail();
  assert.equal(mail.subject, "Kode pendaftaran BINUSVERSE");
  assert.ok(!sent.text.includes(mail.code));
  // Nama di email akan membuat formulir ini bisa dipakai mengirim pesan ke siapa saja.
  assert.ok(!mail.text.includes("Budi") && !mail.text.includes("SMA"));

  const done = await confirm(sent.token, mail.code);
  assert.equal(done.status, 200, done.text);
  assert.match(done.cookies[0]!, /^bv_account=[\w-]{43}; .*Max-Age=604800; HttpOnly/);
  assert.match(done.cookies[1]!, /^bv_code=; .*Max-Age=0/);
  const [visitor] = await admin.visitor.findMany({ include: { credential: true, consents: true } });
  assert.deepEqual(
    [visitor!.name, visitor!.email, visitor!.emailKey, visitor!.phone, visitor!.school],
    [FORM.name, FORM.email, "budisantoso", "+6281234567890", FORM.school],
  );
  assert.equal(visitor!.id, 0, "pendaftar pertama setelah migrasi");
  assert.match(visitor!.credential!.passwordHash, /^\$argon2id\$v=19\$m=65536,t=3,p=4\$/);
  // Versi yang dicatat harus versi yang tampil di /privasi.
  const [consent] = visitor!.consents;
  assert.ok(consent!.agreedAt <= visitor!.createdAt, "waktu formulirnya dikirim, bukan kodenya");
  assert.equal(consent!.policyVersion, PRIVACY_VERSION);
  assert.equal(await admin.visitorCode.count(), 0);

  const mine = (await profile(done.token)).data as Record<string, string>;
  assert.deepEqual(
    [mine.name, mine.email, mine.phone, mine.school],
    [FORM.name, FORM.email, "+6281234567890", FORM.school],
  );
  for (const time of [mine.createdAt!, mine.agreedAt!]) {
    assert.match(time, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  }
});

test("isian yang tidak sah ditolak dengan nama isiannya", async () => {
  const cases: [keyof typeof FORM, string[]][] = [
    [
      "email",
      [
        "budi@yahoo.com",
        "budi@gmail.com.jahat.example",
        "budi@googlemail.com",
        "abc@gmail.com",
        "a..budi@gmail.com",
        ".budisantoso@gmail.com",
        "budi+bot1@gmail.com",
        "budi santoso@gmail.com",
        "budi@gmail.com\nBcc: lain@gmail.com",
        `${"a".repeat(31)}@gmail.com`,
        "",
      ],
    ],
    ["phone", ["12345", "021 555 1234", "+1 202 555 0143", "0812345", "08123456789012345", "x"]],
    [
      "name",
      ["", "B", "<script>alert(1)</script>", "Budi\u0000", "http://x.y/z", "123", "a".repeat(101)],
    ],
    [
      "name",
      // Huruf yang tampil kosong, dan tanda yang bertumpuk sampai meluber ke baris lain.
      ["\u3164\u3164", "\u115f\u1160", "Budi\uffa0", `ab${"\u0301".repeat(7)}`],
    ],
    ["school", ["", "<img src=x onerror=alert(1)>", "SMA 1; DROP TABLE Visitor", "11"]],
    [
      "password",
      [
        ...["Bud-202", "budi-2026", "BUDI-2026", "Budi-Santoso", "Budi2026", "Budi 2026", ""],
        `Budi-2026${"a".repeat(120)}`,
      ],
    ],
    ["consent", ["", "yes", "2025-01-01"]],
  ];
  for (const [field, values] of cases) {
    for (const value of values) {
      const result = await register({ [field]: value });
      assert.deepEqual(
        [result.status, result.code, result.field],
        [400, "INVALID_INPUT", field],
        value,
      );
    }
  }
  assert.equal(await admin.visitorCode.count(), 0);
  assert.equal(await admin.authAttempt.count(), 0);
});

test("nama dan sekolah yang wajar tetap diterima", async () => {
  const names = [
    "Siti Nur'aini",
    "José Álvarez",
    "Ni Luh Putu A. S.",
    "Jean-Luc",
    "李 明",
    "Nur\u2019aini",
  ];
  for (const [i, name] of names.entries()) {
    const school = "SMK Bina Nusantara (BSD) No. 2 & Co";
    const result = await register({ name, school, email: `contoh${i}x@gmail.com` });
    assert.equal(result.status, 202, `${name}: ${result.text}`);
  }
});

test("bot yang mengisi kolom jebakan ditolak, juga isian tambahan dan situs lain", async () => {
  assert.equal((await register({ website: "http://spam.example" })).code, "INVALID_INPUT");
  const extra = await send("account/register", "POST", { ...FORM, role: "admin" });
  assert.equal(extra.code, "INVALID_INPUT");
  assert.match(extra.text, /Muat ulang/, "misalnya formulir yang dibuka sebelum isiannya berubah");
  for (const origin of [undefined, "https://jahat.example"]) {
    const result = await send("account/register", "POST", FORM, { headers: { origin } });
    assert.equal(result.code, "FORBIDDEN_ORIGIN");
  }
  assert.equal(await admin.visitorCode.count(), 0);
});

test("satu Gmail satu akun: titik dan huruf besar tidak membuat akun kedua", async () => {
  await createAccount();
  const again = await register({ email: "B.u.d.i.Santoso@Gmail.com", name: "Orang Lain" });
  const fresh = await register({ email: "orangbaru@gmail.com" });
  const strip = (text: string) => text.replace(/"requestId": "[^"]+"/, "");
  // Dari luar tidak terlihat bahwa emailnya sudah terdaftar.
  assert.deepEqual([again.status, strip(again.text)], [fresh.status, strip(fresh.text)]);
  const [notice] = (await mails()).slice(-2);
  assert.match(notice!, /^Emailmu sudah punya akun/);
  assert.doesNotMatch(notice!, /\d{6,}/);
  assert.equal((await confirm(again.token, "123456")).code, "INVALID_CODE");
  assert.equal(await admin.visitor.count(), 1);
});

test("kode: 5 tebakan, sekali pakai, hanya di browser yang mendaftar, dan kedaluwarsa", async () => {
  const first = await register();
  const { code } = await lastMail();
  for (const token of [undefined, "", "x", "A".repeat(43)]) {
    assert.equal((await confirm(token, code)).code, "CODE_EXPIRED", `tanpa cookie: ${token}`);
  }
  // Serentak pun hanya lima yang diperiksa.
  const guesses = await Promise.all(
    Array.from({ length: 12 }, () => confirm(first.token, wrongCode(code))),
  );
  assert.equal(guesses.filter((guess) => guess.code === "INVALID_CODE").length, 5);
  assert.equal((await confirm(first.token, code)).code, "CODE_EXPIRED");

  const second = await register();
  const next = (await lastMail()).code;
  const results = await Promise.all([1, 2, 3].map(() => confirm(second.token, next)));
  assert.equal(results.filter((result) => result.status === 200).length, 1);
  assert.equal(await admin.visitor.count(), 1);

  const third = await register({ email: "orangbaru@gmail.com" });
  const late = (await lastMail()).code;
  await admin.visitorCode.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await confirm(third.token, late)).code, "CODE_EXPIRED");
  await register({ email: "orangketiga@gmail.com" });
  assert.equal(await admin.visitorCode.count(), 1, "data yang kedaluwarsa dibuang");
});

test("dua pendaftaran email yang sama: yang kedua selesai tidak membuat akun ganda", async () => {
  const one = await register();
  const codeOne = (await lastMail()).code;
  const two = await register({ password: "Payung & Hijau 7" });
  const codeTwo = (await lastMail()).code;
  assert.equal((await confirm(one.token, codeTwo)).code, "INVALID_CODE");
  assert.equal((await confirm(two.token, codeTwo)).status, 200);
  assert.equal((await confirm(one.token, codeOne)).code, "CODE_EXPIRED");
  assert.equal(await admin.visitor.count(), 1);
});

test("ID pendaftar berurutan dari 0, dan nomor yang dihapus tidak dipakai lagi", async () => {
  await restartIds();
  const ids = async () =>
    (await admin.visitor.findMany({ orderBy: { createdAt: "asc" } })).map((visitor) => visitor.id);
  for (const email of ["pertama", "kedua00", "ketiga0"]) {
    await createAccount({ email: `${email}@gmail.com` });
  }
  assert.deepEqual(await ids(), [0, 1, 2]);
  await admin.visitor.delete({ where: { id: 2 } });
  await createAccount({ email: "keempat@gmail.com" });
  assert.deepEqual(await ids(), [0, 1, 3]);
});

test("nomor HP diterima dalam bentuk yang biasa disalin orang", async () => {
  const phones = [
    "+62 812-3456-7890",
    "62 (0)812 3456 7890",
    "0812.3456.7890",
    "\u202a+62\u00a0812\u20113456\u20117890\u202c",
  ];
  for (const [i, phone] of phones.entries()) {
    const result = await register({ phone, email: `nomor${i}x@gmail.com` });
    assert.equal(result.status, 202, `${JSON.stringify(phone)}: ${result.text}`);
  }
  const rows = await admin.visitorCode.findMany();
  assert.equal(rows.length, phones.length);
  for (const { payload } of rows) {
    assert.equal((payload as { phone: string }).phone, "+6281234567890");
  }
});

const from = (address: string): Options => ({ headers: { "x-real-ip": address } });
const ask = (email: string, options?: Options) =>
  send("account/password", "POST", { email }, options);
/** Mengisi jatah harian yang baru dipakai satu kali oleh permintaan terakhir. */
async function fillPool(size: number) {
  const { attemptKey } = await admin.authAttempt.findFirstOrThrow({
    orderBy: { createdAt: "desc" },
  });
  await admin.authAttempt.createMany({
    data: Array.from({ length: size - 1 }, (_, i) => ({ id: `isi-${size}-${i}`, attemptKey })),
  });
}

test("satu jaringan tidak bisa menghabiskan jatah email orang lain", async () => {
  for (let i = 0; i < 5; i += 1) assert.equal((await ask(FORM.email, from("jahil"))).status, 202);
  assert.equal((await ask(FORM.email, from("jahil"))).code, "MAIL_LIMIT");
  assert.equal((await ask(FORM.email, from("pemilik"))).status, 202);
  // Lewat pendaftaran, karena lupa kata sandi dibatasi 30 permintaan per menit.
  const invent = (n: number, address: string) =>
    send("account/register", "POST", { ...FORM, email: `karangan${n}@gmail.com` }, from(address));
  const sent = await Promise.all(Array.from({ length: 54 }, (_, n) => invent(n, "jahil")));
  assert.ok(sent.every((result) => result.status === 202));
  assert.equal((await invent(98, "jahil")).status, 202);
  assert.equal((await invent(99, "jahil")).code, "MAIL_LIMIT");
  assert.equal((await invent(99, "orang lain")).status, 202);
});

test("satu email paling banyak 15 kode per jam dan 20 per hari dari semua jaringan", async () => {
  for (let i = 0; i < 15; i += 1) assert.equal((await register()).status, 202);
  assert.equal((await register({ email: "budisantoso@gmail.com" })).code, "MAIL_LIMIT");
  const createdAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
  await admin.authAttempt.updateMany({ data: { createdAt } });
  for (let i = 0; i < 5; i += 1) assert.equal((await register()).status, 202);
  assert.equal((await register()).code, "MAIL_LIMIT");
  assert.equal((await register({ email: "orangbaru@gmail.com" })).status, 202);
  assert.equal((await ask(FORM.email)).status, 202, "ganti kata sandi dihitung terpisah");
});

test("jatah harian pendaftaran habis: ganti kata sandi tetap jalan", async () => {
  await createAccount();
  await admin.authAttempt.deleteMany();
  await register({ email: "orangbaru@gmail.com" });
  await fillPool(300);
  assert.equal((await register({ email: "orangketiga@gmail.com" })).code, "MAIL_QUOTA");
  assert.equal(await admin.authAttempt.count(), 302, "yang ditolak tidak memotong jatahnya");
  assert.deepEqual(await eventKinds(), ["register_quota"]);

  const before = (await mails()).length;
  const none = await ask("tidakada@gmail.com");
  mailsSent -= 1; // jawabannya sama, suratnya tidak dikirim
  const mine = await ask(FORM.email);
  assert.deepEqual([none.status, mine.status], [202, 202]);
  assert.equal((await mails()).length, before + 1);
  assert.match((await lastMail()).subject!, /Kode ganti kata sandi/);

  await fillPool(100);
  const strip = (text: string) => text.replace(/"requestId": "[^"]+"/, "");
  const [full, unknown] = [await ask(FORM.email), await ask("tidakada@gmail.com")];
  assert.equal(full.code, "MAIL_QUOTA");
  assert.equal(strip(full.text), strip(unknown.text));
});

test("email gagal dikirim: data pendaftar tidak disimpan dan jatahnya kembali", async () => {
  const port = PORT + 1;
  // Tidak ada yang mendengarkan di 127.0.0.1:465.
  await startService(port, [], {
    ...{ MAIL_HOST: "127.0.0.1", MAIL_USER: "a@gmail.com", MAIL_PASSWORD: "abcd efgh" },
  });
  const result = await send("account/register", "POST", FORM, { port });
  assert.deepEqual(
    [result.status, result.code, result.token],
    [503, "MAIL_UNAVAILABLE", undefined],
  );
  assert.equal(await admin.visitorCode.count(), 0);
  assert.equal(await admin.authAttempt.count(), 0);
  await send("account/register", "POST", FORM, { port });
  assert.deepEqual(await eventKinds(), ["mail_failed"], "sekali per jam");
});

test("pendaftaran ditutup: tidak ada akun baru, yang lama tetap bisa masuk", async () => {
  await createAccount();
  const port = PORT + 2;
  await startService(port, [], { NEXT_PUBLIC_ACCOUNTS: "tutup" });
  const closed = await send("account/register", "POST", FORM, { port });
  assert.deepEqual([closed.status, closed.code], [403, "REGISTRATION_CLOSED"]);
  const { email, password } = FORM;
  const { token } = await send("account/session", "POST", { email, password }, { port });
  const mine = { ...cookie("bv_account", token), port };
  assert.equal((await send("account", "GET", undefined, mine)).status, 200);
});

test("pembersihan harian membuang semua yang kedaluwarsa, dan hanya itu", async () => {
  const token = await createAccount();
  await register({ email: "orangbaru@gmail.com" });
  const { id: visitorId } = await admin.visitor.findFirstOrThrow();
  const past = new Date(Date.now() - 25 * 60 * 60 * 1000);
  const old = { createdAt: past, expiresAt: past };
  const many = <T>(make: (i: number) => T) => Array.from({ length: 450 }, (_, i) => make(i));
  await admin.visitorCode.createMany({
    data: many((i) => ({ id: `k${i}`, purpose: "daftar", emailKey: "x", codeHash: "x", ...old })),
  });
  await admin.visitorSession.createMany({ data: [{ id: "s", visitorId, ...old }] });
  await admin.authAttempt.createMany({
    data: many((i) => ({ id: `p${i}`, attemptKey: "x", createdAt: past })),
  });
  const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  await admin.assistantQuestion.createMany({
    data: [
      ...many(() => ({ question: "lama", outcome: "ai", createdAt: daysAgo(91) })),
      { question: "baru", outcome: "ai", createdAt: daysAgo(89) },
    ],
  });
  const cleaned = await send("account/cleanup", "GET", undefined, {
    headers: { origin: undefined },
  });
  assert.deepEqual([cleaned.status, cleaned.data], [200, { done: true }]);
  assert.equal(await admin.visitorCode.count(), 1);
  assert.equal(await admin.visitorSession.count(), 1);
  assert.equal(await admin.authAttempt.count({ where: { attemptKey: "x" } }), 0);
  const left = await admin.assistantQuestion.findMany();
  assert.deepEqual(
    left.map(({ question }) => question),
    ["baru"],
  );
  await admin.assistantQuestion.deleteMany();

  // Tabel pertanyaan belum dibuat (db:setup terlewat): yang lain tetap dibersihkan.
  await admin.visitorSession.createMany({ data: [{ id: "s", visitorId, ...old }] });
  await admin.$executeRaw`ALTER TABLE binusverse."AssistantQuestion" RENAME TO "Pindah"`;
  try {
    assert.equal((await send("account/cleanup", "GET")).status, 503);
    assert.equal(await admin.visitorSession.count({ where: { id: "s" } }), 0);
  } finally {
    await admin.$executeRaw`ALTER TABLE binusverse."Pindah" RENAME TO "AssistantQuestion"`;
  }
  assert.equal((await profile(token)).status, 200);
});

test("masuk, keluar, dan kuncian setelah 10 tebakan", async () => {
  await createAccount();
  const ok = await signIn(" BudiSantoso@gmail.com ", PASSWORD);
  assert.equal(ok.status, 200, ok.text);
  assert.equal((await profile(ok.token)).status, 200);
  const out = await send("account/session", "DELETE", undefined, cookie("bv_account", ok.token));
  assert.match(out.cookie, /^bv_account=; .*Max-Age=0/);
  assert.equal((await profile(ok.token)).code, "SIGNED_OUT");
  for (const token of [undefined, "A".repeat(43), "' OR 1=1 -- "]) {
    assert.equal((await profile(token)).code, "SIGNED_OUT");
  }

  const strip = (text: string) => text.replace(/"requestId": "[^"]+"/, "");
  const wrong = await signIn(FORM.email, "salah");
  const unknown = await signIn("tidakada@gmail.com", PASSWORD);
  assert.equal(wrong.code, "INVALID_CREDENTIALS");
  assert.equal(strip(wrong.text), strip(unknown.text));
  for (let i = 0; i < 9; i += 1) await signIn(FORM.email, `tebakan ${i}`);
  assert.equal((await signIn(FORM.email, PASSWORD)).code, "ACCOUNT_LOCKED");
  assert.deepEqual(await eventKinds(), ["visitor_locked"]);
});

test("100 tebakan dalam sehari menutup akun sampai pemiliknya mengganti kata sandi", async () => {
  await createAccount();
  await admin.authAttempt.deleteMany();
  await signIn(FORM.email, "salah");
  const rows = await admin.authAttempt.findMany();
  assert.equal(rows.length, 2, "per 15 menit dan per hari");
  // 99 tebakan lain sejak beberapa jam lalu.
  const createdAt = new Date(Date.now() - 5 * 60 * 60 * 1000);
  await admin.authAttempt.createMany({
    data: rows.flatMap(({ attemptKey }) =>
      Array.from({ length: 99 }, (_, i) => ({
        ...{ id: `${attemptKey.slice(0, 40)}-${i}`, attemptKey, createdAt },
      })),
    ),
  });
  // Yang ditolak tidak ikut dihitung, jadi pesannya tidak berubah menjadi "15 menit lagi".
  for (let i = 0; i < 11; i += 1) await signIn(FORM.email, PASSWORD);
  const closed = await signIn(FORM.email, PASSWORD);
  assert.deepEqual([closed.status, closed.code], [429, "ACCOUNT_LOCKED_TODAY"]);
  assert.match(closed.text, /Lupa kata sandi/);

  const changed = "Budi-2027";
  const asked = await send("account/password", "POST", { email: FORM.email });
  const body = { code: (await lastMail()).code, password: changed };
  const reset = await send("account/password", "PUT", body, cookie("bv_code", asked.token));
  assert.equal(reset.status, 200, reset.text);
  assert.equal((await signIn(FORM.email, changed)).status, 200);
});

test("kata sandi yang dibuat sebelum aturannya diganti tetap bisa dipakai masuk", async () => {
  await createAccount();
  const old = "awan jingga pagi sekali";
  const passwordHash = python(
    `from auth_service.passwords import hash_password; print(hash_password("${old}"))`,
  ).trim();
  await admin.visitorCredential.updateMany({ data: { passwordHash } });
  assert.equal((await signIn(FORM.email, old)).status, 200);
});

test("lupa kata sandi: kode email, semua sesi lama keluar, kuncian terbuka", async () => {
  const old = await createAccount();
  for (let i = 0; i < 10; i += 1) await signIn(FORM.email, `tebakan ${i}`);
  const asked = await send("account/password", "POST", { email: FORM.email });
  const { code, subject } = await lastMail();
  assert.equal(subject, "Kode ganti kata sandi BINUSVERSE");
  const next = "Budi-202";
  const reset = (body: object) =>
    send("account/password", "PUT", body, cookie("bv_code", asked.token));
  for (let i = 0; i < 6; i += 1) {
    const refused = await reset({ code, password: "pendek" });
    assert.equal(refused.field, "password");
    assert.match(refused.text, /minimal 8 karakter, huruf besar, angka, karakter spesial/);
  }
  assert.equal((await reset({ code: wrongCode(code), password: next })).code, "INVALID_CODE");
  // Kode pendaftaran dan kode kata sandi tidak bisa saling menggantikan.
  assert.equal((await confirm(asked.token, code)).code, "CODE_EXPIRED");
  const done = await reset({ code, password: next });
  assert.equal(done.status, 200, done.text);
  assert.equal((await profile(old)).code, "SIGNED_OUT");
  assert.equal((await profile(done.token)).status, 200);
  assert.equal((await signIn(FORM.email, PASSWORD)).code, "INVALID_CREDENTIALS");
  assert.equal((await signIn(FORM.email, next)).status, 200);

  const none = await send("account/password", "POST", { email: "tidakada@gmail.com" });
  const strip = (text: string) => text.replace(/"requestId": "[^"]+"/, "");
  assert.deepEqual([none.status, strip(none.text)], [asked.status, strip(asked.text)]);
  assert.match((await lastMail()).subject!, /belum punya akun/);
});

test("akun tidak bisa dihapus oleh pemiliknya dari situs, hanya oleh admin", async () => {
  const token = await createAccount();
  const mine = cookie("bv_account", token);
  const tried = await send("account", "DELETE", { password: PASSWORD }, mine);
  assert.deepEqual([tried.status, tried.code], [405, "METHOD_NOT_ALLOWED"]);
  const { id } = await admin.visitor.findFirstOrThrow();
  const removed = await send("admin/visitors", "DELETE", { id: String(id) }, mine);
  assert.equal(removed.code, "SIGNED_OUT");
  assert.equal((await profile(token)).status, 200);
});

test("hanya admin yang sudah masuk bisa melihat dan menghapus pengunjung", async () => {
  const visitorToken = await createAccount();
  const siti = { name: "Siti Aminah", email: "sitiaminah@gmail.com" };
  const removedToken = await createAccount(siti);
  await send("account/password", "POST", { email: siti.email });
  const list = (options?: Options, page = "1") => listVisitors({ page }, options);
  for (const options of [
    undefined,
    cookie("bv_admin", visitorToken),
    cookie("bv_account", visitorToken),
    cookie("bv_admin", "' OR '1'='1"),
  ]) {
    assert.equal((await list(options)).code, "SIGNED_OUT");
  }
  const { token } = await send("admin/session", "POST", ADMIN);
  const asAdmin = cookie("bv_admin", token);
  const result = await list(asAdmin);
  const data = result.data as { total: number; visitors: Record<string, string | number>[] };
  assert.equal(data.total, 2);
  assert.deepEqual(
    data.visitors.map((v) => [v.name, v.email, v.phone, v.school]),
    [
      ["Siti Aminah", "sitiaminah@gmail.com", "+6281234567890", FORM.school],
      [FORM.name, FORM.email, "+6281234567890", FORM.school],
    ],
  );
  assert.doesNotMatch(result.text, /argon2|password|hash/i);
  assert.equal(((await list(asAdmin, "2")).data as typeof data).visitors.length, 0);
  for (const page of ["", "0", "-1", "x", "1e3", "1 OR 1=1", "999999"]) {
    assert.equal((await list(asAdmin, page)).code, "INVALID_INPUT", page);
  }

  const id = String(data.visitors[0]!.id);
  const remove = (target: string, options?: Options) =>
    send("admin/visitors", "DELETE", { id: target }, options);
  assert.equal((await remove(id, cookie("bv_account", visitorToken))).code, "SIGNED_OUT");
  for (const wrong of ["' OR '1'='1", "", "-1", "01", "1.0", "\u0661", `${id} `, "9".repeat(20)]) {
    assert.equal((await remove(wrong, asAdmin)).code, "INVALID_INPUT", wrong);
  }
  assert.deepEqual((await remove(id, asAdmin)).data, { deleted: true });
  assert.deepEqual((await remove(id, asAdmin)).data, { deleted: false });
  const removals = await admin.securityEvent.findMany({ where: { kind: "visitor_deleted" } });
  assert.deepEqual(
    removals.map(({ detail }) => detail),
    [`ID ${id} oleh admin`],
  );
  // Semua datanya ikut hilang, dan hanya datanya: yang tersisa milik pengunjung satunya.
  const left = await Promise.all([
    admin.visitor.count(),
    admin.visitorCredential.count(),
    admin.visitorConsent.count(),
    admin.visitorSession.count(),
    admin.visitorCode.count(),
  ]);
  assert.deepEqual(left, [1, 1, 1, 1, 0]);
  assert.equal((await profile(removedToken)).code, "SIGNED_OUT");
  assert.equal((await profile(visitorToken)).status, 200);
});

test("penghapusan pendaftar langsung dikabarkan lewat email, dan emailnya boleh gagal", async () => {
  const port = PORT + 3;
  // Tidak ada yang mendengarkan di 127.0.0.1:465.
  const log = await startService(port, [], {
    ...{ MAIL_HOST: "127.0.0.1", MAIL_USER: "a@gmail.com", MAIL_PASSWORD: "abcd efgh" },
  });
  const { id } = await admin.visitor.create({
    data: { name: "x", email: "x@gmail.com", emailKey: "x", phone: "x", school: "x" },
  });
  const { token } = await send("admin/session", "POST", ADMIN, { port });
  /** Tiap percobaan kirim yang gagal meninggalkan satu baris log. Log dibaca lewat pipa. */
  const attempts = async (expected: number) => {
    const count = () => log().match(/"route": "notify".*"MAIL_UNAVAILABLE"/g)?.length ?? 0;
    for (let wait = 0; count() < expected && wait < 200; wait += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(count(), expected);
  };
  const remove = (target: number) =>
    send("admin/visitors", "DELETE", { id: `${target}` }, { ...cookie("bv_admin", token), port });
  await attempts(1); // login adminnya
  assert.deepEqual((await remove(id + 1)).data, { deleted: false }, "tidak ada yang dikabarkan");
  const removed = await remove(id);
  assert.deepEqual([removed.status, removed.data], [200, { deleted: true }]);
  await attempts(2);
  const { notifiedAt } = await admin.securityEvent.findFirstOrThrow({
    where: { kind: "visitor_deleted" },
  });
  assert.equal(notifiedAt, null, "yang gagal terkirim dicoba lagi nanti");
});

test("admin bisa mencari dan menyaring pengunjung menurut sekolah dan tanggal daftar", async () => {
  const people = [
    // Jam di database UTC. 24 Desember 17.00 UTC sudah tanggal 25 di WIB.
    ["Ade Lestari", "adelestari", "+6281234567890", "SMA Negeri 1 Tangerang", "24T16:59"],
    ["Budi 100%", "budi.santoso", "+6285711112222", "sma negeri 1 tangerang", "24T17:00"],
    ["Citra_Ayu", "citra.ayu", "+6281399998888", "SMK Telkom", "25T16:59"],
    ["Dewi Ánh", "dewianh", "+6281255556666", "SMAN 1 Bandung", "25T17:00"],
  ] as const;
  await restartIds();
  const ids: number[] = [];
  for (const [name, key, phone, school, time] of people) {
    const { id } = await admin.visitor.create({
      data: {
        ...{ name, email: `${key}@gmail.com`, emailKey: key.replace(".", "") },
        ...{ phone, school, createdAt: new Date(`2026-12-${time}:00Z`) },
      },
    });
    ids.push(id);
  }
  const signedIn = await send("admin/session", "POST", ADMIN);
  const asAdmin = cookie("bv_admin", signedIn.token);
  type Found = { total: number; schools: string[]; visitors: { id: number; name: string }[] };
  /** Huruf depan yang ketemu, menurut abjad. */
  const find = async (changes: Partial<typeof NO_FILTER>) => {
    const result = await listVisitors(changes, asAdmin);
    assert.equal(result.status, 200, `${JSON.stringify(changes)} ${result.text}`);
    const { total, visitors } = result.data as Found;
    assert.equal(total, visitors.length);
    return visitors
      .map((v) => v.name[0])
      .sort()
      .join("");
  };

  const all = (await listVisitors({}, asAdmin)).data as Found;
  assert.deepEqual(
    all.visitors.map((v) => v.id),
    ids.toReversed(),
    "ID kunci utamanya ikut, yang terbaru di atas",
  );
  assert.equal(all.schools.length, 3, "beda huruf besar kecil tetap satu sekolah");

  const cases: [Partial<typeof NO_FILTER>, string][] = [
    [{ search: "  ADE  lestari " }, "A"],
    [{ search: "ade" }, "A"],
    [{ search: "Santoso@Gmail" }, "B"],
    // Titik di alamat Gmail tidak berarti: balasan email bisa datang dengan tulisan lain.
    [{ search: "BudiSantoso@gmail.com" }, "B"],
    [{ search: "a.d.e.lestari@gmail.com" }, "A"],
    [{ search: "telkom" }, "C"],
    [{ search: "dewi a\u0301nh" }, "D"],
    ...[
      ...["0812-3456-7890", "+62 812 3456", "(0812) 3456", "62812345", "+62 (0)812-3456-7890"],
      // Salinan dari WhatsApp dan kontak: tanda hubung khusus dan karakter yang tidak terlihat.
      ...["\u202a+62 812\u20113456\u20117890\u202c", "0812\u20133456\u20137890"],
    ].map((search): [object, string] => [{ search }, "A"]),
    [{ search: "621" }, ""], // potongan nomor, bukan kode negara
    // Tanda LIKE dicari apa adanya.
    [{ search: "%" }, "B"],
    [{ search: "_" }, "C"],
    [{ search: "\\" }, ""],
    [{ search: "tidak ada" }, ""],
    [{ school: "SMA NEGERI 1 TANGERANG" }, "AB"],
    [{ school: "SMA Negeri 1" }, ""],
    [{ since: "2026-12-25" }, "BCD"],
    [{ until: "2026-12-25" }, "ABC"],
    [{ since: "2026-12-25", until: "2026-12-25" }, "BC"],
    [{ since: "2026-12-26", until: "2026-12-25" }, ""],
    [{ since: "0001-01-01", until: "9999-12-31" }, "ABCD"],
    [{ search: "a", school: "smk telkom", since: "2026-12-25" }, "C"],
    [{ school: "smk telkom", until: "2026-12-24" }, ""],
  ];
  for (const [changes, expected] of cases) {
    assert.equal(await find(changes), expected, JSON.stringify(changes));
  }
  // Semua nomor teleponnya juga memuat angka ini. ID yang persis sama tetap paling atas.
  for (const id of ids) {
    const { total, visitors } = (await listVisitors({ search: `${id}` }, asAdmin)).data as Found;
    assert.deepEqual([total > 1, visitors[0]!.id], [true, id]);
  }
  for (const attack of [
    "' OR '1'='1",
    "') OR 1=1 -- ",
    '\'; DROP TABLE binusverse."Visitor"; --',
  ]) {
    assert.equal(await find({ search: attack }), "");
    assert.equal(await find({ school: attack }), "");
  }
  for (const wrong of [
    ...["x", "' OR 1=1 --", "2026-2-1", "2026-02-30", "0000-01-01", "20261225", "2026-12-25 "].map(
      (since) => ({ since }),
    ),
    ...[{ until: "x" }, { search: "a\0" }, { school: "a\0" }],
    ...[{ search: "a".repeat(151) }, { school: "a".repeat(151) }],
  ]) {
    assert.equal((await listVisitors(wrong, asAdmin)).code, "INVALID_INPUT", JSON.stringify(wrong));
  }
  assert.equal((await listVisitors({ search: "ade" })).code, "SIGNED_OUT");
  const old = await send("admin/visitors?page=1&search=ade", "GET", undefined, asAdmin);
  assert.doesNotMatch(old.text, /"visitors"|ade/i, "yang dicari tidak pernah lewat alamat");
});

test("/explore: hanya cookie dari login yang masih berlaku yang diterima", async () => {
  await createAccount();
  const { token } = await signIn(FORM.email, PASSWORD);
  assert.equal(await isSignedIn(token), true);
  const [session] = await admin.visitorSession.findMany();
  for (const wrong of [undefined, "", "A".repeat(43), session!.id, `${token}A`, "' OR 1=1 -- "]) {
    assert.equal(await isSignedIn(wrong), false, String(wrong));
  }
  await send("account/session", "DELETE", undefined, cookie("bv_account", token));
  assert.equal(await isSignedIn(token), false, "setelah logout");

  const again = await signIn(FORM.email, PASSWORD);
  await admin.visitorSession.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await isSignedIn(again.token), false, "kedaluwarsa");

  const last = await signIn(FORM.email, PASSWORD);
  await admin.visitor.deleteMany();
  assert.equal(await isSignedIn(last.token), false, "akunnya dihapus");
  assert.match(
    readFileSync("src/server/visitorSession.ts", "utf8"),
    /"production" \? "__Host-bv_account" : "bv_account"/,
  );
});

test("akun database website tidak bisa menyentuh data pengunjung, layanan akun tidak bisa mengubahnya", async () => {
  await createAccount();
  const web = createPrisma(webUrl());
  const service = createPrisma(loginUrl());
  try {
    await assert.rejects(web.visitor.findMany());
    await assert.rejects(web.visitorCredential.findMany());
    await assert.rejects(web.visitorCode.findMany());
    // Dari sesi hanya kunci dan masa berlakunya yang terbaca, bukan pemiliknya.
    await web.visitorSession.findMany({ select: { id: true, expiresAt: true } });
    await assert.rejects(web.visitorSession.findMany({ select: { visitorId: true } }));
    await assert.rejects(web.visitorSession.findMany());
    await assert.rejects(web.visitorSession.deleteMany());
    await assert.rejects(service.visitor.updateMany({ data: { name: "x" } }));
    await assert.rejects(service.$executeRaw`DROP TABLE binusverse."Visitor"`);
  } finally {
    await web.$disconnect();
    await service.$disconnect();
  }
});

test("hapus akun tetap berhasil kalau ada login yang serentak", async () => {
  await createAccount();
  const { id } = await admin.visitor.findFirstOrThrow();
  const script = `
import os, threading, time
from auth_service import sessions, visitors
from auth_service.database import connect

url, visitor_id = os.environ["DATABASE_LOGIN_URL"], ${JSON.stringify(id)}
deleted = []

def delete():
    with connect(url) as link, link.cursor() as cursor:
        deleted.append(visitors.delete(cursor, visitor_id))

thread = threading.Thread(target=delete)
with connect(url) as link, link.cursor() as cursor, link.transaction():
    cursor.execute(visitors.VISITORS.lock, (visitor_id,))
    thread.start()
    time.sleep(0.5)
    sessions.open_session(cursor, visitors.VISITORS, visitor_id)
thread.join()
print(deleted)
`;
  assert.equal(python(script).trim(), "[True]");
  assert.equal(await admin.visitor.count(), 0);
});

test("database yang menerima lalu diam tidak ditunggu selamanya", () => {
  const script = `
import os, time
import psycopg
from auth_service import database

database._READ_TIMEOUT = 0.5
start = time.monotonic()
try:
    with database.connect(os.environ["DATABASE_LOGIN_URL"]) as link, link.cursor() as cursor:
        cursor.execute("SELECT pg_sleep(4)")
except psycopg.OperationalError:
    print("berhenti" if time.monotonic() - start < 3 else "terlalu lama")
`;
  assert.equal(python(script).trim(), "berhenti");
});

test("log tidak memuat data pengunjung", async () => {
  await signIn(FORM.email, "salah");
  await register();
  await mails();
  const lines = readLog()
    .split("\n")
    .filter((line) => line.startsWith("{"));
  assert.ok(lines.length > 0);
  assert.doesNotMatch(lines.join("\n"), /budi|Santoso|0812|gmail|2001:db8/i);
});

test("XSS: isian berisi HTML ditolak, dan jawabannya tidak pernah dibaca browser sebagai halaman", async () => {
  const attacks = [
    "<script>alert(1)</script>",
    `<img src=x onerror="alert(1)">`,
    `"><svg onload=alert(1)>`,
    "&lt;script&gt;alert(1)&lt;/script&gt;",
    "javascript:alert(1)",
    "\uff1cscript\uff1ealert(1)\uff1c/script\uff1e",
    "Budi\u202e<b>",
  ];
  const fields = ["name", "email", "phone", "school", "consent", "website"] as const;
  for (const attack of attacks) {
    for (const field of fields) {
      const reply = await register({ [field]: attack });
      assert.equal(reply.status, 400, `${field}: ${attack}`);
      assert.ok(!/[<>]|alert/.test(reply.text), `isian tidak dikembalikan (${field}: ${attack})`);
      assert.match(reply.response.headers.get("content-type") ?? "", /^application\/json/);
      assert.equal(reply.response.headers.get("x-content-type-options"), "nosniff");
    }
  }
  assert.equal(await admin.visitorCode.count(), 0, "tidak ada yang tersimpan");
});
