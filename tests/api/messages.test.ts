import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, afterEach, before, test } from "node:test";
import { MESSAGE_LENGTH } from "@/content/support";
import { createPrisma } from "@/server/createPrisma";
import { admin, closeDatabase, loginUrl, prepareDatabase, webUrl } from "./database";
import { command, python, request, startService, stopServices } from "./pythonService";

/** Chat menu Support lewat HTTP sungguhan: layanan Python (auth_service/) dan PostgreSQL. */

const PORT = 8121;
const PASSWORD = "kuda baterai staples benar";
type Message = { id: string; fromAdmin: boolean; text: string; createdAt: string };
type Chat = { messages: Message[]; older: boolean; unread: number };
type Inbox = {
  conversations: Record<string, unknown>[];
  older: boolean;
  thread: Omit<Chat, "unread"> | null;
};
let readLog: () => string;
let asAdmin: string;

before(async () => {
  await prepareDatabase();
  command(["buat", "admin"], `${PASSWORD}\n${PASSWORD}\n`);
  readLog = await startService(PORT);
  const { token } = await send("admin/session", "POST", { username: "admin", password: PASSWORD });
  asAdmin = `bv_admin=${token}`;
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
  await admin.authAttempt.deleteMany();
});

async function send(path: string, method: string, body?: object, cookie?: string) {
  return request(path, {
    ...{ port: PORT, method, headers: { cookie } },
    body: body && JSON.stringify(body),
  });
}
/** Pendaftar yang sudah login, tanpa melewati formulir dan kode emailnya. */
async function signUp(name: string) {
  const output = python(`
import os
from auth_service import sessions, visitors
from auth_service.database import connect
with connect(os.environ["DATABASE_ADMIN_URL"]) as connection, connection.cursor() as cursor:
    cursor.execute(
        'INSERT INTO binusverse."Visitor" (name, email, email_key, phone, school)'
        " VALUES (%s, %s, %s, '+6281234567890', 'SMA Negeri 1 Tangerang') RETURNING id",
        ("${name}", "${name.toLowerCase()}@gmail.com", "${name.toLowerCase()}"),
    )
    (visitor_id,) = cursor.fetchone()
    cursor.execute(
        'INSERT INTO binusverse."VisitorConsent" (id, visitor_id, policy_version, agreed_at)'
        " VALUES (%s, %s, 'x', now())",
        ("${name}", visitor_id),
    )
    print(visitor_id, sessions.open_session(cursor, visitors.VISITORS, visitor_id))
`);
  const [id, token] = output.trim().split(" ");
  return { id: id!, cookie: `bv_account=${token}` };
}
async function ok<T>(path: string, method: string, body?: object, cookie?: string) {
  const { status, data, text } = await send(path, method, body, cookie);
  assert.equal(status, 200, text);
  return data as T;
}
const write = (text: string, cookie: string, key: string = randomUUID()) =>
  send("account", "POST", { key, text }, cookie);
const chat = (cookie: string) => ok<Chat>("account?view=messages", "GET", undefined, cookie);
const inbox = (id = "") => ok<Inbox>(`admin/visitors?id=${id}`, "GET", undefined, asAdmin);
const answer = (id: string, text: string, key: string = randomUUID()) =>
  ok<Inbox>("admin/visitors", "PUT", { id, key, text }, asAdmin);
const texts = (messages: Message[]) =>
  messages.map(({ fromAdmin, text }) => `${fromAdmin ? "admin" : "pengunjung"}: ${text}`);

test("pengunjung menulis, admin membaca dan membalas, balasannya sampai", async () => {
  const [siti, budi] = [await signUp("Siti"), await signUp("Budi")];
  assert.deepEqual(await chat(siti.cookie), { messages: [], older: false, unread: 0 });

  const sent = await write(
    "  Halo kak,\r\n\r\n\r\n\r\nkampusnya buka jam berapa? 😀  ",
    siti.cookie,
  );
  assert.equal(sent.status, 200, sent.text);
  const [message] = (sent.data as Chat).messages;
  assert.equal(message!.text, "Halo kak,\n\nkampusnya buka jam berapa? 😀");
  assert.ok(Math.abs(Date.now() - Date.parse(message!.createdAt)) < 10_000, "waktunya UTC");
  await write("Pesan Budi", budi.cookie);

  const list = await inbox();
  assert.equal(list.thread, null);
  assert.deepEqual(
    list.conversations.map(({ id, name, school, text, fromAdmin, unread }) => ({
      ...{ id, name, school, text, fromAdmin, unread },
    })),
    [
      ["Budi", budi.id, "Pesan Budi"],
      ["Siti", siti.id, "Halo kak,\n\nkampusnya buka jam berapa? 😀"],
    ].map(([name, id, text]) => ({
      ...{ id: Number(id), name, school: "SMA Negeri 1 Tangerang", text },
      ...{ fromAdmin: false, unread: 1 },
    })),
  );

  const after = await answer(siti.id, "Jam 8 pagi.");
  assert.deepEqual(texts(after.thread!.messages), [
    "pengunjung: Halo kak,\n\nkampusnya buka jam berapa? 😀",
    "admin: Jam 8 pagi.",
  ]);
  assert.equal(after.conversations[0]!.name, "Siti", "yang terbaru di atas");

  const mine = await chat(siti.cookie);
  assert.deepEqual([mine.unread, mine.messages.length], [1, 2]);
  const others = await chat(budi.cookie);
  assert.deepEqual([others.unread, texts(others.messages)], [0, ["pengunjung: Pesan Budi"]]);
  // Tanpa ?view=messages alamat ini tetap menjawab data akunnya.
  const profile = await ok<object>("account", "GET", undefined, siti.cookie);
  assert.deepEqual(["messages" in profile, "email" in profile], [false, true]);
});

test("tanda belum dibaca hilang di sisi yang membacanya saja, sampai pesan yang dilihat", async () => {
  const siti = await signUp("Siti");
  await write("satu", siti.cookie);
  const seen = (await inbox(siti.id)).thread!.messages.at(-1)!;
  await write("dua", siti.cookie);
  await answer(siti.id, "balasan");

  const read = await ok<Inbox>("admin/visitors", "PATCH", { id: siti.id, last: seen.id }, asAdmin);
  assert.equal(read.conversations[0]!.unread, 1, "pesan kedua belum sempat dilihat");
  assert.equal((await chat(siti.cookie)).unread, 1, "balasannya belum dibaca pengunjung");

  // Pesan milik orang lain tidak bisa dipakai menandai.
  const budi = await signUp("Budi");
  await write("punya Budi", budi.cookie);
  const foreign = (await chat(budi.cookie)).messages[0]!.id;
  for (const last of [foreign, randomUUID()]) {
    assert.equal((await ok<Chat>("account", "PUT", { last }, siti.cookie)).unread, 1);
  }
  const last = (await chat(siti.cookie)).messages.at(-1)!.id;
  assert.equal((await ok<Chat>("account", "PUT", { last }, siti.cookie)).unread, 0);
  assert.equal((await inbox()).conversations.find(({ name }) => name === "Siti")!.unread, 1);
  assert.equal((await send("account", "PUT", { last: "x" }, siti.cookie)).code, "INVALID_INPUT");
});

test("tanpa sesi yang benar tidak ada yang bisa dibaca, ditulis, atau dibalas", async () => {
  const siti = await signUp("Siti");
  await write("rahasia", siti.cookie);
  const id = siti.id;
  const last = (await chat(siti.cookie)).messages[0]!.id;
  const text = { key: randomUUID(), text: "x" };
  // Cookie pengunjung bukan cookie admin, dan sebaliknya.
  for (const cookie of [undefined, asAdmin, "bv_account=x"]) {
    assert.equal((await send("account?view=messages", "GET", undefined, cookie)).status, 401);
    assert.equal((await send("account", "POST", text, cookie)).status, 401);
    assert.equal((await send("account", "PUT", { last }, cookie)).status, 401);
  }
  for (const cookie of [undefined, siti.cookie, "bv_admin=x"]) {
    for (const path of ["admin/visitors", `admin/visitors?id=${id}`]) {
      const denied = await send(path, "GET", undefined, cookie);
      assert.deepEqual([denied.status, denied.text.includes("rahasia")], [401, false]);
    }
    assert.equal((await send("admin/visitors", "PUT", { id, ...text }, cookie)).status, 401);
    assert.equal((await send("admin/visitors", "PATCH", { id, last }, cookie)).status, 401);
  }
  // Pengunjung tidak bisa menulis atas nama orang lain atau admin.
  for (const extra of [{ id: "0" }, { fromAdmin: "true" }]) {
    const forged = await send("account", "POST", { ...text, ...extra }, siti.cookie);
    assert.equal(forged.code, "INVALID_INPUT");
  }
  const origin = { origin: "https://jahat.example", cookie: siti.cookie };
  const body = JSON.stringify(text);
  const outside = await request("account", { port: PORT, headers: origin, body });
  assert.equal(outside.code, "FORBIDDEN_ORIGIN");
  assert.equal(await admin.supportMessage.count(), 1);
});

test("isi pesan: teks apa adanya, tanpa karakter tersembunyi, kosong, atau terlalu panjang", async () => {
  const siti = await signUp("Siti");
  const cases: [string, string | null][] = [
    ["<script>alert(1)</script> & 100%", "<script>alert(1)</script> & 100%"],
    ['\'; DROP TABLE binusverse."Visitor"; --', '\'; DROP TABLE binusverse."Visitor"; --'],
    ["a\u202eb\u200bc\ufeffd\0e\x1bf\tg", "abcdef g"],
    ["baris 1\u2028baris 2\rbaris 3   \n\n\n\nbaris 4", "baris 1\nbaris 2\nbaris 3\n\nbaris 4"],
    ["👨‍👩‍👧 ❤️", "👨‍👩‍👧 ❤️"],
    // Emoji Unicode 16 dan yang belum ada; Python 3.13 hanya mengenal sampai Unicode 15.1.
    ["capek \u{1fae9}", "capek \u{1fae9}"],
    ["\u{1faff}", "\u{1faff}"],
    ["\u2065\u{e0080}", null],
    ["?", "?"],
    ["", null],
    [" \n\t ", null],
    ["\u200b\u200d\ufeff", null],
    ["\u2800", null],
    ["\u3164", null],
    [`a${"\u0301".repeat(30)}`, null],
    ["a".repeat(MESSAGE_LENGTH), "a".repeat(MESSAGE_LENGTH)],
    ["😀".repeat(MESSAGE_LENGTH), "😀".repeat(MESSAGE_LENGTH)],
    ["a".repeat(MESSAGE_LENGTH + 1), null],
  ];
  for (const [text, expected] of cases) {
    const { status, code, field, data } = await write(text, siti.cookie);
    const label = JSON.stringify(text.slice(0, 40));
    if (expected === null) assert.deepEqual([code, field], ["INVALID_INPUT", "text"], label);
    else assert.deepEqual([status, (data as Chat).messages.at(-1)!.text], [200, expected], label);
    await admin.authAttempt.deleteMany();
  }
  assert.equal((await write("a".repeat(5000), siti.cookie)).code, "PAYLOAD_TOO_LARGE");
  assert.equal(await admin.supportMessage.count(), cases.filter(([, text]) => text).length);
});

test("satu akun paling banyak 20 pesan per 10 menit, juga kalau dikirim serentak", async () => {
  const [siti, budi] = [await signUp("Siti"), await signUp("Budi")];
  const results = await Promise.all(
    Array.from({ length: 25 }, (_, i) => write(`pesan ${i}`, siti.cookie)),
  );
  const refused = results.filter(({ code }) => code === "MESSAGE_LIMIT");
  assert.ok(refused.length >= 5, `${refused.length} ditolak`);
  assert.equal(refused[0]!.status, 429);
  assert.equal(await admin.supportMessage.count(), 25 - refused.length);
  assert.equal((await write("lagi", siti.cookie)).status, refused.length > 5 ? 200 : 429);
  assert.equal((await write("Budi tidak ikut terkena", budi.cookie)).status, 200);
  for (let i = 0; i < 25; i += 1) await answer(siti.id, `balasan ${i}`);
});

test("pengelola dikabari lewat email, sekali per jam untuk tiap orang, tanpa isi dan nama", async () => {
  const [siti, budi] = [await signUp("Siti"), await signUp("Budi")];
  const mails = () => readLog().split("--- Pesan baru di Support").length - 1;
  const before = mails();
  for (const text of ["nomorku 0812", "satu lagi"]) await write(text, siti.cookie);
  await write("halo", budi.cookie);
  await answer(siti.id, "balasan tidak dikabarkan");
  for (let wait = 0; mails() - before < 2; wait += 1) {
    assert.ok(wait < 1000, "email tentang Budi tidak muncul di log");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.equal(mails() - before, 2);
  const text = readLog().slice(readLog().lastIndexOf("--- Pesan baru di Support"));
  assert.match(text, new RegExp(`ID ${budi.id} `));
  assert.doesNotMatch(readLog(), /nomorku|Siti|siti@|satu lagi/);
});

test("email yang gagal terkirim tidak menggagalkan pesannya", async () => {
  // Port yang tidak dipakai siapa pun di komputer sendiri.
  const broken = { MAIL_USER: "a@gmail.com", MAIL_PASSWORD: "x", MAIL_HOST: "127.0.0.1" };
  const log = await startService(PORT + 1, [], broken);
  const siti = await signUp("Siti");
  const { status, text } = await request("account", {
    port: PORT + 1,
    headers: { cookie: siti.cookie },
    body: JSON.stringify({ key: randomUUID(), text: "tetap sampai" }),
  });
  assert.equal(status, 200, text);
  assert.equal((await chat(siti.cookie)).messages.length, 1);
  assert.match(log(), /"route": "notify".*"MAIL_UNAVAILABLE"/);
});

test("100 pesan terakhir yang tampil, dan yang belum dibaca tidak pernah hilang dari daftar", async () => {
  const siti = await signUp("Siti");
  const at = (minutes: number) => new Date(Date.now() - minutes * 60_000);
  const message = (visitorId: number, minutes: number, fromAdmin = false) => ({
    ...{ id: randomUUID(), visitorId, fromAdmin, body: `${minutes}`, createdAt: at(minutes) },
  });
  await admin.supportMessage.createMany({
    data: Array.from({ length: 101 }, (_, i) => message(Number(siti.id), 1000 + i)),
  });
  const mine = await chat(siti.cookie);
  assert.deepEqual([mine.messages.length, mine.older], [100, true]);
  assert.deepEqual([mine.messages[0]!.text, mine.messages.at(-1)!.text], ["1099", "1000"]);

  // 100 percakapan yang lebih baru dan sudah dibalas.
  const others = await admin.visitor.createManyAndReturn({
    data: Array.from({ length: 100 }, (_, i) => ({
      ...{ name: `Orang ${i}`, email: `o${i}@gmail.com`, emailKey: `o${i}` },
      ...{ phone: "+6281234567890", school: "SMA" },
    })),
  });
  await admin.supportMessage.createMany({ data: others.map(({ id }, i) => message(id, i, true)) });
  const { conversations, older } = await inbox();
  assert.deepEqual([conversations.length, older], [100, true]);
  assert.deepEqual([conversations.at(-1)!.name, conversations.at(-1)!.unread], ["Siti", 101]);

  // Setelah dibuka tidak ada lagi yang belum dibaca, tapi percakapannya tetap di daftar.
  const names = (list: Inbox) => list.conversations.map(({ name }) => name);
  const seen = { id: siti.id, last: mine.messages.at(-1)!.id };
  assert.ok(names(await ok("admin/visitors", "PATCH", seen, asAdmin)).includes("Siti"));
  assert.ok(names(await inbox()).includes("Siti"), "belum dibalas, jadi didahulukan");
  assert.ok(names(await answer(siti.id, "balasan")).includes("Siti"));
  await admin.supportMessage.updateMany({
    where: { visitorId: Number(siti.id) },
    data: { fromAdmin: true, createdAt: at(5000) },
  });
  assert.ok(!names(await inbox()).includes("Siti"));
  assert.ok(names(await inbox(siti.id)).includes("Siti"), "yang sedang dibuka selalu ada");
});

test("percakapan yang besar dipotong, dan satu akun tidak bisa memintanya terus-menerus", async () => {
  const siti = await signUp("Siti");
  await admin.supportMessage.createMany({
    data: Array.from({ length: 30 }, (_, i) => ({
      ...{ id: randomUUID(), visitorId: Number(siti.id), fromAdmin: false },
      ...{ body: "😀".repeat(1000), createdAt: new Date(Date.now() - i * 1000) },
    })),
  });
  const { messages, older } = await chat(siti.cookie);
  assert.deepEqual([messages.length, older], [10, true], "40 KB terakhir");
  // 40 per menit. Dua kali lipat, karena pergantian menitnya bisa jatuh di tengah tes.
  const codes: unknown[] = [];
  for (let i = 0; i < 81; i += 1) {
    codes.push((await send("account?view=messages", "GET", undefined, siti.cookie)).code);
  }
  assert.ok(codes.includes("RATE_LIMITED"));
  const budi = await signUp("Budi");
  assert.equal((await chat(budi.cookie)).messages.length, 0, "akun lain tidak ikut terkena");
  await ok("account", "GET", undefined, siti.cookie);
});

test("pesan yang dikirim ulang karena jawabannya hilang tidak tersimpan dua kali", async () => {
  const [siti, budi] = [await signUp("Siti"), await signUp("Budi")];
  const key = randomUUID();
  const twice = [await write("sekali saja", siti.cookie, key)];
  twice.push(await write("sekali saja", siti.cookie, key));
  for (const { status, data } of twice) {
    assert.deepEqual([status, (data as Chat).messages.map(({ id }) => id)], [200, [key]]);
  }
  await answer(siti.id, "balasan", "b".repeat(36));
  const { thread } = await answer(siti.id, "balasan", "b".repeat(36));
  assert.deepEqual(texts(thread!.messages), ["pengunjung: sekali saja", "admin: balasan"]);
  // Kunci milik orang lain tidak memperlihatkan atau mengubah apa pun.
  const other = await write("diganti", budi.cookie, key);
  assert.deepEqual([other.status, (other.data as Chat).messages], [200, []]);
  assert.equal((await chat(siti.cookie)).messages[0]!.text, "sekali saja");
  for (const wrong of ["", "x", "'; DROP TABLE x; --".padEnd(36), `${key}0`]) {
    assert.equal((await write("x", siti.cookie, wrong)).code, "INVALID_INPUT", wrong);
  }
});

test("akun dihapus: percakapannya ikut hilang, dan balasan yang terlambat ditolak", async () => {
  const siti = await signUp("Siti");
  await write("hapus aku", siti.cookie);
  await answer(siti.id, "baik");
  await ok("admin/visitors", "DELETE", { id: siti.id }, asAdmin);
  assert.equal(await admin.supportMessage.count(), 0);
  const text = { key: randomUUID(), text: "terlambat" };
  const late = await send("admin/visitors", "PUT", { id: siti.id, ...text }, asAdmin);
  assert.deepEqual([late.status, late.code], [404, "NOT_FOUND"]);
  assert.match(late.text, /sudah dihapus/);
  assert.deepEqual((await inbox(siti.id)).thread, { messages: [], older: false });
  for (const id of ["", "x", "-1", "1 OR 1=1", "99999999999"]) {
    const wrong = await send("admin/visitors", "PUT", { id, ...text }, asAdmin);
    assert.equal(wrong.code, "INVALID_INPUT", id);
  }
});

test("akun database: website tidak bisa membaca chat, layanan akun tidak bisa mengubah isinya", async () => {
  const siti = await signUp("Siti");
  await write("asli", siti.cookie);
  const [web, login] = [createPrisma(webUrl()), createPrisma(loginUrl())];
  try {
    await assert.rejects(web.supportMessage.findMany(), /42501|denied/);
    await assert.rejects(
      login.supportMessage.updateMany({ data: { body: "diubah" } }),
      /42501|denied/,
    );
    await assert.rejects(login.supportMessage.deleteMany(), /42501|denied/);
  } finally {
    await Promise.all([web.$disconnect(), login.$disconnect()]);
  }
});
