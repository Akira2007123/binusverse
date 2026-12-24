import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, afterEach, before, test } from "node:test";
import { ADMIN_COOKIE, findAdmin } from "@/server/adminSession";
import { createPrisma } from "@/server/createPrisma";
import { admin, clearVisitors, closeDatabase, loginUrl, prepareDatabase, webUrl } from "./database";
import {
  command,
  python,
  request,
  startService,
  stopServices,
  type Options,
} from "./pythonService";
import { adminLogin, enrol, phoneCode } from "./twoFactor";

/**
 * Login admin lewat HTTP sungguhan: layanan Python (auth_service/) dinyalakan
 * dengan akun database berhak minimum, lalu sesinya dibaca kode Next.js.
 */

const PASSWORD = "kuda baterai staples benar";
const PORT = 8101;
let readLog: () => string;

before(async () => {
  await prepareDatabase();
  command(["buat", "admin"], `${PASSWORD}\n${PASSWORD}\n`);
  await enrol("admin");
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
  await admin.authAttempt.deleteMany();
  await admin.adminSession.deleteMany();
  await admin.securityEvent.deleteMany();
  await clearVisitors();
});

const call = (options: Options) => request("admin/session", { port: PORT, ...options });
const login = async (username: string, password: string, options: Options = {}) =>
  call({ body: JSON.stringify(await adminLogin(username, password)), ...options });
const withCookie = (token: string | undefined) => ({ cookie: `${ADMIN_COOKIE}=${token}` });

test("kata sandi disimpan sebagai Argon2id 64 MiB, bukan teks asli", async () => {
  const [stored] = await admin.adminCredential.findMany();
  assert.match(stored!.passwordHash, /^\$argon2id\$v=19\$m=65536,t=3,p=4\$[\w+/]{22}\$[\w+/]{43}$/);
  assert.deepEqual(
    (await admin.adminUser.findMany()).map((user) => user.username),
    ["admin"],
  );
});

test("login benar: cookie terkunci, sesi 8 jam, dikenali Next.js", async () => {
  const result = await login(" Admin ", PASSWORD);
  assert.equal(result.status, 200, result.text);
  assert.equal(
    result.cookie,
    `bv_admin=${result.token}; Path=/; Max-Age=28800; HttpOnly; SameSite=Strict`,
  );
  assert.equal(result.response.headers.get("cache-control"), "no-store");
  assert.ok(!result.text.includes(result.token!));

  const [session] = await admin.adminSession.findMany();
  assert.equal(session!.id, createHash("sha256").update(result.token!).digest("hex"));
  const hours = (session!.expiresAt.getTime() - Date.now()) / 3_600_000;
  assert.ok(Math.abs(hours - 8) < 0.01, `umur sesi ${hours} jam`);
  assert.equal((await findAdmin(result.token))?.username, "admin");
  assert.equal(await admin.authAttempt.count(), 0);
});

test("di website cookie memakai __Host- dan Secure, namanya sama di Python dan Next.js", async () => {
  await startService(PORT + 1, ["--produksi"]);
  const { cookie } = await login("admin", PASSWORD, { port: PORT + 1 });
  assert.match(cookie, /^__Host-bv_admin=[\w-]{43}; Path=\/; .*HttpOnly; SameSite=Strict; Secure$/);
  assert.match(
    readFileSync("src/server/adminSession.ts", "utf8"),
    /"production" \? "__Host-bv_admin" : "bv_admin"/,
  );
});

test("sesi palsu, dari hash di database, atau kedaluwarsa ditolak", async () => {
  const { token } = await login("admin", PASSWORD);
  const [session] = await admin.adminSession.findMany();
  for (const wrong of [undefined, "", "A".repeat(43), session!.id, `${token}A`, "' OR 1=1 -- "]) {
    assert.equal(await findAdmin(wrong), null, String(wrong));
  }
  await admin.adminSession.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await findAdmin(token), null);
});

test("akun yang tidak ada dan kata sandi salah dijawab sama persis", async () => {
  const strip = (text: string) => text.replace(/"requestId": "[^"]+"/, "");
  const wrong = await login("admin", "salah");
  const unknown = await login("tidak-ada", PASSWORD);
  const injected = await login("admin' OR '1'='1", PASSWORD);
  for (const result of [wrong, unknown, injected]) {
    assert.deepEqual([result.status, result.cookie], [401, ""]);
    assert.equal(strip(result.text), strip(wrong.text));
  }
  assert.equal(await admin.adminSession.count(), 0);
});

test("isian SQL di form login ditolak dan tidak mengubah apa pun", async () => {
  const before = await admin.adminCredential.findMany();
  const attacks = [
    "' OR '1'='1",
    "admin' -- ",
    "admin'#",
    "admin'/*",
    "\\' OR 1=1 -- ",
    "' UNION SELECT 'x', '$argon2id$v=19$m=8,t=1,p=1$c2FsdHNhbHQ$AAAA' -- ",
    "admin'; DELETE FROM AdminUser; -- ",
    "admin' AND SLEEP(3) -- ",
  ];
  const started = Date.now();
  for (const attack of attacks) {
    for (const [username, password] of [
      [attack, PASSWORD],
      ["admin", attack],
    ] as const) {
      const result = await login(username, password);
      assert.deepEqual([result.status, result.code], [401, "INVALID_CREDENTIALS"], attack);
    }
    const out = await call({ method: "DELETE", headers: withCookie(attack) });
    assert.equal(out.status, 200);
  }
  assert.ok(Date.now() - started < 10_000, "SLEEP tidak boleh dijalankan");
  assert.deepEqual(await admin.adminCredential.findMany(), before);
  assert.equal(await admin.adminSession.count(), 0);
});

test("setelah 10 tebakan akun terkunci 15 menit, akun lain tidak ikut", async () => {
  for (let i = 0; i < 10; i += 1) assert.equal((await login("admin", `tebakan ${i}`)).status, 401);
  const locked = await login("admin", PASSWORD);
  assert.deepEqual([locked.status, locked.code], [429, "ACCOUNT_LOCKED"]);
  assert.equal(locked.response.headers.get("retry-after"), "900");
  assert.equal((await login("lain", "salah")).status, 401);
  // Akun yang tidak ada ikut terkunci, supaya kuncian tidak membocorkan akun mana yang ada.
  for (let i = 0; i < 9; i += 1) await login("lain", "salah");
  assert.equal((await login("lain", "salah")).code, "ACCOUNT_LOCKED");

  const past = new Date(Date.now() - 15 * 60_000 - 1000);
  await admin.authAttempt.updateMany({ data: { createdAt: past } });
  assert.equal((await login("admin", PASSWORD)).status, 200);
  assert.equal(await admin.authAttempt.count(), 10, "tinggal percobaan akun lain");
});

test("40 tebakan serentak tidak melewati batas 10", async () => {
  const results = await Promise.all(
    Array.from({ length: 40 }, (_, i) => login("admin", `tebakan ${i}`)),
  );
  const checked = results.filter((result) => result.status === 401).length;
  assert.ok(checked <= 10, `${checked} tebakan diperiksa`);
  assert.deepEqual([...new Set(results.map((result) => result.status))].sort(), [
    ...(checked ? [401] : []),
    429,
  ]);
  assert.equal(await admin.adminSession.count(), 0);
});

test("satu alamat IP paling banyak 20 permintaan per menit", async () => {
  const headers = { "x-real-ip": "2001:db8:ffff::1", "content-type": "text/plain" };
  const codes = [];
  // 45, supaya batasnya tetap terlewati walau menitnya berganti di tengah tes.
  for (let i = 0; i < 45; i += 1) codes.push((await call({ headers, body: "x" })).code);
  assert.ok(codes.includes("RATE_LIMITED"), codes.join());
  assert.ok(codes.indexOf("RATE_LIMITED") >= 20, codes.join());
  assert.equal(codes[0], "UNSUPPORTED_MEDIA");
});

test("permintaan dari situs lain dan isi yang tidak sesuai ditolak sebelum menyentuh database", async () => {
  const good = JSON.stringify({ username: "admin", password: PASSWORD, code: "" });
  const cases: [string, number, Options][] = [
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: undefined } }],
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: "https://jahat.example" } }],
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: "null" } }],
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: "http://[" } }],
    ["FORBIDDEN_ORIGIN", 403, { method: "DELETE", headers: { origin: "https://jahat.example" } }],
    ["METHOD_NOT_ALLOWED", 405, { method: "PUT", body: good }],
    ["METHOD_NOT_ALLOWED", 405, { method: "PATCH" }],
    ["INVALID_INPUT", 400, { body: JSON.stringify({ username: "admin", password: PASSWORD }) }],
    ["UNSUPPORTED_MEDIA", 415, { body: good, headers: { "content-type": "text/plain" } }],
    ["PAYLOAD_TOO_LARGE", 413, { body: JSON.stringify({ username: "a".repeat(5000) }) }],
    ["INVALID_INPUT", 400, { body: "" }],
    ["INVALID_INPUT", 400, { body: "{" }],
    ["INVALID_INPUT", 400, { body: "[".repeat(2000) }],
    ["INVALID_INPUT", 400, { body: "[]" }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin"}' }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin","password":"","code":""}' }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin","password":["x"],"code":""}' }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin","password":"\\ud83d","code":""}' }],
    ["INVALID_INPUT", 400, { body: `${good.slice(0, -1)},"role":"super"}` }],
  ];
  for (const [code, status, options] of cases) {
    const result = await call(options);
    assert.deepEqual([result.status, result.code], [status, code], JSON.stringify(options));
  }
  assert.equal(await admin.authAttempt.count(), 0);
  assert.equal(await admin.adminSession.count(), 0);
});

test("keluar menghapus sesi di database, bukan hanya cookie", async () => {
  const { token } = await login("admin", PASSWORD);
  const other = await login("admin", PASSWORD);
  const out = await call({ method: "DELETE", headers: withCookie(token) });
  assert.deepEqual([out.status, out.cookie.split(";")[0]], [200, "bv_admin="]);
  assert.match(out.cookie, /Max-Age=0/);
  assert.equal(await findAdmin(token), null);
  assert.ok(await findAdmin(other.token), "sesi di perangkat lain tetap ada");
  assert.equal((await call({ method: "DELETE" })).status, 200);

  // Cookie lain yang bentuknya aneh tidak boleh membuat sesinya tertinggal.
  for (const strange of ['tema={"warna":"gelap"}', "x=a b", "x", "k[a]=1", "=="]) {
    const next = await login("admin", PASSWORD);
    const cookie = `${strange}; ${withCookie(next.token).cookie}`;
    assert.equal((await call({ method: "DELETE", headers: { cookie } })).status, 200);
    assert.equal(await findAdmin(next.token), null, strange);
  }
});

test("masuk lagi dari browser yang sama mengganti sesi lamanya", async () => {
  const first = await login("admin", PASSWORD);
  const second = await login("admin", PASSWORD, { headers: withCookie(first.token) });
  assert.notEqual(first.token, second.token);
  assert.equal(await findAdmin(first.token), null);
  assert.equal(await admin.adminSession.count(), 1);
});

test("hash lama yang lebih ringan diperbarui saat berhasil masuk", async () => {
  const old =
    "$argon2id$v=19$m=19456,t=2,p=1$wpxS6bIohh3lxNUoERauoQ$q404UGrCqxKM9o/R3YJpU0wMzs7Os9zIbqKqzfl+FOE";
  await admin.adminUser.create({
    data: { id: "lama", username: "lama", credential: { create: { passwordHash: old } } },
  });
  await enrol("lama");
  const password = "hash lama yang lebih ringan";
  assert.equal((await login("lama", password)).status, 200);
  const updated = await admin.adminCredential.findUniqueOrThrow({ where: { adminId: "lama" } });
  assert.match(updated.passwordHash, /m=65536,t=3,p=4/);
  assert.equal((await login("lama", password)).status, 200);
  await admin.adminUser.delete({ where: { id: "lama" } });
});

test("perintah akun: aturan kata sandi, ganti kata sandi, dan hapus", async () => {
  const fails = (args: string[], input: string, message: RegExp) =>
    assert.throws(
      () => command(args, input),
      (error: { stderr: string }) => message.test(error.stderr),
    );
  fails(["buat", "editor"], "pendek\npendek\n", /minimal 15/);
  fails(["buat", "editor"], "ini kata sandi editor\n", /nama akun ini/);
  fails(["buat", "editor"], "aaaaaaaaaaaaaaaaaaaa\n", /mudah ditebak/);
  fails(["buat", "editor"], `${PASSWORD}\nlain sekali bunyinya\n`, /tidak sama/);
  fails(["buat", "admin"], `${PASSWORD}\n${PASSWORD}\n`, /sudah ada/);
  fails(["buat", "nama@email.com"], "", /Bukan email/);
  fails(["sandi", "tidak-ada"], "", /tidak ada/);
  assert.match(command(["daftar"]), /\nadmin\n$/);

  command(["buat", "editor"], `${PASSWORD}\n${PASSWORD}\n`);
  await enrol("editor");
  const { token } = await login("editor", PASSWORD);
  const mine = await login("admin", PASSWORD);
  const next = "sepeda ungu naik gunung é";
  command(["sandi", "editor"], `${next}\n${next}\n`);
  assert.equal(await findAdmin(token), null, "sesi lama dikeluarkan");
  assert.ok(await findAdmin(mine.token), "akun lain tidak terganggu");
  assert.equal((await login("editor", PASSWORD)).status, 401);
  // Huruf beraksen yang diketik di keyboard lain (NFD) tetap cocok.
  const again = await login("editor", next.normalize("NFD"));
  assert.equal(again.status, 200);

  command(["hapus", "editor"]);
  assert.equal(await findAdmin(again.token), null);
  assert.equal(await admin.adminCredential.count(), 1);
});

test("dua website: yang admin hanya melayani admin, yang publik sama sekali tidak", async () => {
  const ports = { admin: PORT + 5, publik: PORT + 6 };
  for (const [mode, port] of Object.entries(ports)) {
    await startService(port, [], { SITE_MODE: mode });
    const signIn = await request("admin/session", {
      ...{ port, method: "POST" },
      body: JSON.stringify(await adminLogin("admin", PASSWORD)),
    });
    const others = ["account", "account/session", "account/register", "account/password"];
    const codes = await Promise.all(
      others.map(async (path) => (await request(path, { port, method: "PATCH" })).code),
    );
    const isAdmin = mode === "admin";
    assert.equal(signIn.code, isAdmin ? undefined : "NOT_FOUND", mode);
    assert.equal(Boolean(signIn.token), isAdmin);
    const expected = isAdmin ? "NOT_FOUND" : "METHOD_NOT_ALLOWED";
    assert.deepEqual(codes, Array(others.length).fill(expected), mode);
  }
});

/** Akun admin baru yang belum pernah login, jadi belum punya kode di HP. */
async function newAdmin(username: string) {
  command(["buat", username], `${PASSWORD}\n${PASSWORD}\n`);
  await admin.securityEvent.deleteMany();
  const send = (code: string, password = PASSWORD) =>
    call({ body: JSON.stringify({ username, password, code }) });
  const setUp = async () => {
    const result = await send("");
    assert.deepEqual([result.status, result.cookie], [200, ""], result.text);
    return result.data as { signedIn: boolean; setup: Setup | null };
  };
  const remove = () => admin.adminUser.delete({ where: { username } });
  return { send, setUp, remove };
}
type Setup = { secret: string; uri: string; qr: { size: number; path: string } };
const eventKinds = async () =>
  (await admin.securityEvent.findMany({ orderBy: { createdAt: "asc" } })).map(({ kind }) => kind);

test("kode HP dihitung seperti contoh di RFC 6238", () => {
  const output = python(`
from auth_service.two_factor import code_at
key = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
print([code_at(key, at // 30) for at in (59, 1111111109, 1111111111, 1234567890, 2000000000)])`);
  assert.equal(output.trim(), "['287082', '081804', '050471', '005924', '279037']");
});

test("login pertama memasang kode di HP, sesudah itu kata sandi saja tidak cukup", async () => {
  const { send, setUp, remove } = await newAdmin("baru");
  assert.equal((await send("", "salah")).code, "INVALID_CREDENTIALS");
  assert.equal((await send("123456")).code, "INVALID_CODE", "belum ada kunci yang dipasang");

  const first = await setUp();
  const { secret, uri, qr } = first.setup!;
  assert.equal(first.signedIn, false);
  assert.match(secret, /^[A-Z2-7]{32}$/);
  assert.equal(
    uri,
    `otpauth://totp/BINUSVERSE%20Admin%3Abaru?secret=${secret}&issuer=BINUSVERSE%20Admin`,
  );
  assert.match(qr.path, /^(M\d+ \d+h\d+v1h-\d+z)+$/);
  assert.ok(qr.size > 40 && qr.size < 80);

  // Selama belum dipasang, kunci yang lama mati begitu halamannya dibuka lagi.
  const second = (await setUp()).setup!;
  assert.notEqual(second.secret, secret);
  const old = await send(phoneCode(secret));
  assert.deepEqual([old.status, old.code, old.field], [400, "INVALID_CODE", "code"]);
  const done = await send(phoneCode(second.secret));
  assert.equal(done.status, 200, done.text);
  assert.equal((await findAdmin(done.token))?.username, "baru");
  assert.deepEqual((await eventKinds()).sort(), ["admin_login", "two_factor_on"]);

  assert.deepEqual(await setUp(), { signedIn: false, setup: null }, "kuncinya tidak tampil lagi");
  assert.equal((await send(phoneCode(second.secret))).code, "INVALID_CODE", "sudah dipakai");
  assert.equal((await send(phoneCode(second.secret, 2))).code, "INVALID_CODE", "terlalu cepat");
  assert.equal((await send(phoneCode(second.secret, 1))).status, 200, "jam HP sedikit maju");
  assert.equal(await admin.authAttempt.count(), 0);
  await remove();
});

test("satu kode tidak bisa membuka dua sesi walau dikirim serentak", async () => {
  const body = JSON.stringify(await adminLogin("admin", PASSWORD));
  const results = await Promise.all(Array.from({ length: 6 }, () => call({ body })));
  assert.equal(results.filter((result) => result.status === 200).length, 1);
  assert.equal(await admin.adminSession.count(), 1);
});

test("10 kode salah menutup login admin sehari dan tercatat, juga kalau serentak", async () => {
  const wrong = async () => {
    const body = await adminLogin("admin", PASSWORD);
    const code = body.code === "000000" ? "111111" : "000000";
    return call({ body: JSON.stringify({ ...body, code }) });
  };
  const codes: (string | undefined)[] = [];
  for (let round = 0; round < 3; round += 1) {
    const results = await Promise.all(Array.from({ length: 8 }, wrong));
    codes.push(...results.map((result) => result.code));
  }
  // Kata sandinya benar, jadi yang terkunci kodenya, bukan kata sandinya.
  assert.equal(codes.filter((code) => code === "INVALID_CODE").length, 10, codes.join());
  assert.equal(codes.filter((code) => code === "CODE_LOCKED").length, 14, codes.join());
  assert.equal((await login("admin", PASSWORD)).code, "CODE_LOCKED", "kode yang benar pun ditolak");
  assert.equal((await login("admin", "salah")).code, "INVALID_CREDENTIALS");
  assert.deepEqual(await eventKinds(), ["code_locked"]);
  assert.equal(await admin.adminSession.count(), 0);
});

test("catatan keamanan hanya untuk admin yang sudah login, terbaru di atas", async () => {
  assert.equal((await call({ method: "GET" })).code, "SIGNED_OUT");
  await admin.securityEvent.create({
    data: { id: "x", kind: "visitor_deleted", detail: "ID 3 oleh admin", createdAt: new Date(0) },
  });
  const { token } = await login("admin", PASSWORD);
  const headers = { ...withCookie(token), origin: undefined };
  const { data } = await call({ method: "GET", headers });
  const { events } = data as { events: { text: string; createdAt: string }[] };
  assert.deepEqual(
    events.map(({ text }) => text),
    ["Admin admin login.", "Pendaftar dihapus: ID 3 oleh admin."],
  );
  assert.equal(events[1]!.createdAt, "1970-01-01T00:00:00Z");
});

test("pemberitahuan: satu email untuk semua yang baru, dicoba lagi kalau gagal", async () => {
  await admin.visitor.create({
    data: { name: "x", email: "x@gmail.com", emailKey: "x", phone: "x", school: "x" },
  });
  const output = python(`
import os
os.environ.update(MAIL_USER="pengirim@gmail.com", MAIL_PASSWORD="abcd efgh")
from auth_service import events, mailer, web
from auth_service.database import database

sent, working = [], False
def send(mail):
    if not working:
        raise OSError("mati")
    sent.append(mail)
mailer.send = send

with database() as cursor:
    events.record(cursor, "admin_login", "admin")
    events.record(cursor, "visitor_locked", every_hours=1)
    for _ in range(3):
        events.record(cursor, "admin_locked", every_hours=1)
        events.remind_backup(cursor)
web.notify()
working = True
web.notify()
web.notify()
assert len(sent) == 1, len(sent)
print(sent[0].to)
print(sent[0].text)
os.environ["NOTIFY_EMAIL"] = "ari@example.com"
print(mailer.security_notice([]).to)`);
  const [to, ...lines] = output.trim().split("\n");
  assert.deepEqual([to, lines.at(-1)], ["pengirim@gmail.com", "ari@example.com"]);
  const listed = lines.filter((line) => line.startsWith("- "));
  assert.equal(listed.length, 3, output);
  assert.match(listed[0]!, /^- \d\d-\d\d-\d{4} \d\d\.\d\d WIB: Admin admin login\.$/);
  assert.match(output, /Login admin ditutup 15 menit setelah 10 kali kata sandi salah/);
  assert.match(output, /npm run db:backup/);
  assert.equal(await admin.securityEvent.count(), 4);
  await admin.visitor.deleteMany();
});

test("bawaan layanan di Vercel: tanpa mode debug, dan semua sertifikat diperiksa", () => {
  python(`
import os, smtplib, ssl
import api.account.session
from auth_service import database, mailer, settings

assert not settings.local and not settings.dev_cookies

used = {}
database._Connection.connect = lambda **options: used.update(options)
database.connect("postgresql://a:password@db.example.com:5432/x?sslmode=disable")
assert used["sslmode"] == "verify-full" and used["sslrootcert"], used

class Server:
    def __init__(self, host, port, timeout, context):
        assert context.verify_mode == ssl.CERT_REQUIRED and context.check_hostname
    def __enter__(self):
        return self
    def __exit__(self, *_):
        pass
    def login(self, *_):
        pass
    def send_message(self, message):
        used["to"] = message["To"]
smtplib.SMTP_SSL = Server
os.environ.update(MAIL_USER="a@gmail.com", MAIL_PASSWORD="abcd efgh")
mailer.send(mailer.Mail("b@gmail.com", "x", "x"))
assert used["to"] == "b@gmail.com"`);
});

test("akun database website tidak bisa membaca hash atau membuat sesi admin", async () => {
  const web = createPrisma(webUrl());
  const service = createPrisma(loginUrl());
  try {
    const [user] = await web.adminUser.findMany();
    await assert.rejects(web.adminCredential.findMany());
    await assert.rejects(web.adminTwoFactor.findMany());
    await assert.rejects(web.securityEvent.findMany());
    await assert.rejects(web.authAttempt.findMany());
    const session = { id: "x", adminId: user!.id, expiresAt: new Date(Date.now() + 60_000) };
    await assert.rejects(web.adminSession.create({ data: session }));

    await assert.rejects(service.anonymousSession.findMany());
    await assert.rejects(service.adminUser.create({ data: { id: "x", username: "penyusup" } }));
    await assert.rejects(service.adminUser.deleteMany());
    // Orang yang membobol layanannya tidak bisa menghapus atau mengubah jejaknya.
    await assert.rejects(service.securityEvent.deleteMany());
    await assert.rejects(service.$executeRaw`UPDATE binusverse."SecurityEvent" SET kind = 'x'`);
    await assert.rejects(service.adminTwoFactor.deleteMany());
    await assert.rejects(service.$executeRaw`DROP TABLE binusverse."AdminSession"`);
  } finally {
    await web.$disconnect();
    await service.$disconnect();
  }
});

test("database mati: 503 tanpa membocorkan alamat, dan log tidak memuat isian", async () => {
  const port = PORT + 2;
  const url = new URL("postgresql://127.0.0.1:1/db_rahasia");
  url.username = "akun_rahasia";
  url.password = "rahasia";
  const log = await startService(port, ["--produksi"], { DATABASE_LOGIN_URL: url.href });
  const down = await login("admin", PASSWORD, { port });
  assert.deepEqual([down.status, down.code], [503, "DATABASE_UNAVAILABLE"]);
  assert.match(log(), /"code": "DATABASE_UNAVAILABLE", "type": "OperationalError"/);
  for (const text of [down.text, log(), readLog()]) {
    assert.doesNotMatch(text, /rahasia|baterai|tebakan|2001:db8|"admin"/);
  }
});
