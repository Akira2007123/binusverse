import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, afterEach, before, test } from "node:test";
import { ADMIN_COOKIE, findAdmin } from "@/server/adminSession";
import { createPrisma } from "@/server/createPrisma";
import { admin, clearVisitors, eventKinds, loginUrl, webUrl } from "./database";
import {
  ADMIN,
  command,
  python,
  request,
  startService,
  startWithAdmin,
  stopAll,
  type Options,
} from "./pythonService";

/**
 * Login admin lewat HTTP sungguhan: layanan Python (auth_service/) dinyalakan
 * dengan akun database berhak minimum, lalu sesinya dibaca kode Next.js.
 */

const { password: PASSWORD } = ADMIN;
const PORT = 8101;
let readLog: () => string;

before(async () => {
  readLog = await startWithAdmin(PORT);
});
after(stopAll);
afterEach(async () => {
  await admin.authAttempt.deleteMany();
  await admin.adminSession.deleteMany();
  await admin.securityEvent.deleteMany();
  await clearVisitors();
});

const call = (options: Options) => request("admin/session", { port: PORT, ...options });
const login = async (username: string, password: string, options: Options = {}) =>
  call({ body: JSON.stringify({ username, password }), ...options });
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
  assert.deepEqual(await eventKinds(), ["admin_locked"]);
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
  const good = JSON.stringify(ADMIN);
  const cases: [string, number, Options][] = [
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: undefined } }],
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: "https://jahat.example" } }],
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: "null" } }],
    ["FORBIDDEN_ORIGIN", 403, { body: good, headers: { origin: "http://[" } }],
    ["FORBIDDEN_ORIGIN", 403, { method: "DELETE", headers: { origin: "https://jahat.example" } }],
    ["METHOD_NOT_ALLOWED", 405, { method: "PUT", body: good }],
    ["METHOD_NOT_ALLOWED", 405, { method: "PATCH" }],
    ["UNSUPPORTED_MEDIA", 415, { body: good, headers: { "content-type": "text/plain" } }],
    ["PAYLOAD_TOO_LARGE", 413, { body: JSON.stringify({ username: "a".repeat(5000) }) }],
    ["INVALID_INPUT", 400, { body: "" }],
    ["INVALID_INPUT", 400, { body: "{" }],
    ["INVALID_INPUT", 400, { body: "[".repeat(2000) }],
    ["INVALID_INPUT", 400, { body: "[]" }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin"}' }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin","password":""}' }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin","password":["x"]}' }],
    ["INVALID_INPUT", 400, { body: '{"username":"admin","password":"\\ud83d"}' }],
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
  // Kalimatnya dibaca lagi oleh db:restore, supaya akun yang dihapus tidak ikut dipulihkan.
  const where = { kind: "admin_account", detail: "editor dihapus" };
  assert.equal(await admin.securityEvent.count({ where }), 1);
});

test("dua website: yang admin hanya melayani admin, yang publik sama sekali tidak", async () => {
  const ports = { admin: PORT + 5, publik: PORT + 6 };
  for (const [mode, port] of Object.entries(ports)) {
    await startService(port, [], { SITE_MODE: mode });
    const signIn = await request("admin/session", {
      ...{ port, method: "POST" },
      body: JSON.stringify(ADMIN),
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

test("login admin tercatat, yang gagal tidak", async () => {
  assert.equal((await login("admin", "salah")).status, 401);
  assert.deepEqual(await eventKinds(), []);
  assert.equal((await login("admin", PASSWORD)).status, 200);
  assert.deepEqual(await eventKinds(), ["admin_login"]);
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
    await assert.rejects(web.securityEvent.findMany());
    await assert.rejects(web.authAttempt.findMany());
    const session = { id: "x", adminId: user!.id, expiresAt: new Date(Date.now() + 60_000) };
    await assert.rejects(web.adminSession.create({ data: session }));
    // Pertanyaan ke Ariya hanya bisa ditambah situsnya, dan hanya dibaca atau dihapus layanannya.
    const asked = { question: "x", outcome: "none" };
    await web.assistantQuestion.createMany({ data: [asked] });
    await assert.rejects(web.assistantQuestion.findMany());
    await assert.rejects(web.assistantQuestion.deleteMany());
    await assert.rejects(service.assistantQuestion.createMany({ data: [asked] }));
    await assert.rejects(
      service.$executeRaw`UPDATE binusverse."AssistantQuestion" SET question = ''`,
    );
    assert.equal((await service.assistantQuestion.deleteMany()).count, 1);

    await assert.rejects(service.anonymousSession.findMany());
    await assert.rejects(service.adminUser.create({ data: { id: "x", username: "penyusup" } }));
    await assert.rejects(service.adminUser.deleteMany());
    // Orang yang membobol layanannya tidak bisa menghapus atau mengubah jejaknya.
    await assert.rejects(service.securityEvent.deleteMany());
    await assert.rejects(service.$executeRaw`UPDATE binusverse."SecurityEvent" SET kind = 'x'`);
    await assert.rejects(service.$executeRaw`DROP TABLE binusverse."AdminSession"`);
  } finally {
    await web.$disconnect();
    await service.$disconnect();
  }
});

test("galat tak terduga: 500 dan log berisi tempatnya, tanpa isi galatnya", async () => {
  const output = python(`
import io, json, sys
from wsgiref.util import setup_testing_defaults
from auth_service import web

def broken(request):
    raise RuntimeError("isi rahasia")

environ = {"REQUEST_METHOD": "GET"}
setup_testing_defaults(environ)
sys.stderr = io.StringIO()
status = []
app = web.make_app("account", 60, {"GET": broken})
body = b"".join(app(environ, lambda line, headers: status.append(line)))
print(json.dumps({"status": status, "body": body.decode(), "log": sys.stderr.getvalue()}))
`);
  const { status, body, log } = JSON.parse(output) as {
    status: string[];
    body: string;
    log: string;
  };
  assert.deepEqual(status, ["500 Internal Server Error"]);
  assert.equal((JSON.parse(body) as { error: { code: string } }).error.code, "INTERNAL");
  assert.match(log, /"code": "INTERNAL", "type": "RuntimeError", "at": "web\.py:\d+"/);
  assert.doesNotMatch(body + log, /rahasia/);
  const events = await admin.securityEvent.findMany();
  assert.deepEqual(
    events.map(({ kind, detail }) => [kind, detail]),
    [["server_error", "account"]],
  );
});

test("pemberitahuan yang gagal dicatat menurut penyebabnya, dan tidak menggagalkan yang lain", () => {
  const output = python(`
import io, sys
import psycopg
from smtplib import SMTPAuthenticationError
from auth_service import web
from auth_service.errors import ApiError

sys.stderr = io.StringIO()
for cause in (
    SMTPAuthenticationError(535, b"rahasia"),
    TimeoutError("rahasia"),
    psycopg.OperationalError("rahasia"),
    ApiError("DATABASE_UNAVAILABLE"),
    KeyError("rahasia"),
):
    def deliver():
        raise cause
    web.notify(deliver)
print(sys.stderr.getvalue())`);
  const lines = output.trim().split("\n");
  assert.deepEqual(
    lines.map((line) => (JSON.parse(line) as { code: string }).code),
    [
      ...["MAIL_UNAVAILABLE", "MAIL_UNAVAILABLE"],
      ...["DATABASE_UNAVAILABLE", "DATABASE_UNAVAILABLE", "INTERNAL"],
    ],
  );
  assert.doesNotMatch(output, /rahasia/);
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
