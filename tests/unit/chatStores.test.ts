import assert from "node:assert/strict";
import { afterEach, before, beforeEach, mock, test } from "node:test";
import type { Inbox, Message, MyChat } from "@/lib/chat";

/**
 * Urutan permintaan di chat Support, kotak masuk admin, dan percakapan Ariya. Jawaban yang datang
 * terlambat tidak boleh menimpa yang baru, atau tampil untuk orang yang login berikutnya.
 */

type Sent = { method: string; path: string; body: Record<string, string> };
type Reply = { status?: number; data?: unknown; error?: object } | "putus";

/** Permintaan yang belum dijawab, dari yang paling lama. */
let waiting: { sent: Sent; reply: (reply: Reply) => void }[] = [];

beforeEach(() => {
  waiting = [];
  mock.method(
    globalThis,
    "fetch",
    (path: string, init: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        const body = init.body ? JSON.parse(String(init.body)) : {};
        waiting.push({
          sent: { method: init.method!, path, body },
          reply: (reply) =>
            reply === "putus"
              ? reject(new TypeError("Failed to fetch"))
              : resolve(Response.json(reply, { status: reply.status ?? 200 })),
        });
      }),
  );
});
afterEach(() => mock.restoreAll());

/** Menjawab permintaan ke-`index` yang masih ditunggu, lalu menunggu store selesai mengolahnya. */
async function answer(reply: Reply, index = 0): Promise<Sent> {
  const [request] = waiting.splice(index, 1);
  assert.ok(request, "tidak ada permintaan yang ditunggu");
  request.reply(reply);
  await new Promise((done) => setTimeout(done, 5));
  return request.sent;
}

const message = (id: string, text = "halo"): Message => ({
  ...{ id, text, fromAdmin: false },
  createdAt: "2026-12-26T00:00:00Z",
});
const chat = (...messages: Message[]): MyChat => ({ messages, older: false, unread: 0 });
const inbox = (...messages: Message[]): Inbox => ({
  ...{ conversations: [], older: false },
  thread: { messages, older: false },
});

// ACCOUNTS_ENABLED dibaca sekali saat file-nya dimuat.
process.env.NEXT_PUBLIC_ACCOUNTS = "1";
let support: typeof import("@/stores/supportStore").useSupportStore;
let admin: typeof import("@/stores/inboxStore").useInboxStore;
let ariya: typeof import("@/stores/assistantStore").useAssistantStore;
let ownedBy: typeof import("@/stores/assistantStore").ownedBy;
before(async () => {
  ({ useSupportStore: support } = await import("@/stores/supportStore"));
  ({ useInboxStore: admin } = await import("@/stores/inboxStore"));
  ({ useAssistantStore: ariya, ownedBy } = await import("@/stores/assistantStore"));
});
beforeEach(() => {
  ownedBy(null);
  support.getState().reset();
  ariya.getState().reset();
  admin.setState(admin.getInitialState());
});

test("chat Support: jawaban lama yang datang sesudah pesan terkirim tidak dipakai", async () => {
  void support.getState().load();
  support.getState().setDraft(" halo ");
  void support.getState().send();
  assert.deepEqual([support.getState().pending, support.getState().draft], ["halo", ""]);

  const sent = await answer({ data: chat(message("baru")) }, 1);
  assert.deepEqual([sent.method, sent.body.text], ["POST", "halo"]);
  await answer({ data: chat() });
  assert.deepEqual(support.getState().chat, chat(message("baru")));
  assert.equal(support.getState().pending, null);
});

test("chat Support: jawaban yang hilang di jalan diperiksa dulu, lalu dianggap terkirim", async () => {
  support.getState().setDraft("halo");
  void support.getState().send();
  const { body } = await answer("putus");
  const look = await answer({ data: chat(message(body.key!)) });
  assert.equal(look.method, "GET");
  const { failed, draft, pending } = support.getState();
  assert.deepEqual({ failed, draft, pending }, { failed: null, draft: "", pending: null });
});

test("chat Support: yang gagal kembali ke kotaknya dan dikirim ulang dengan kunci yang sama", async () => {
  support.getState().setDraft("halo");
  void support.getState().send();
  const first = await answer("putus");
  await answer("putus");
  assert.equal(support.getState().draft, "halo");
  assert.equal(support.getState().failed?.key, first.body.key);

  void support.getState().send();
  const second = await answer({ data: chat(message(first.body.key!)) });
  assert.equal(second.body.key, first.body.key);
  assert.equal(support.getState().failed, null);
});

test("chat Support: sesudah keluar, jawaban yang terlambat tidak tampil untuk orang berikutnya", async () => {
  support.getState().setDraft("rahasia");
  void support.getState().send();
  support.getState().reset();
  await answer({ data: chat(message("lama", "rahasia")) });
  const { chat: seen, draft, pending, failed } = support.getState();
  assert.deepEqual(
    { seen, draft, pending, failed },
    { seen: null, draft: "", pending: null, failed: null },
  );
});

test("kotak masuk admin: balasan yang gagal kembali ke percakapannya sendiri", async () => {
  const { open, setDraft, send } = admin.getState();
  open(1);
  setDraft("untuk nomor satu");
  void send();
  open(2);
  admin.getState().setDraft("untuk nomor dua");

  const sent = await answer({ status: 400, error: { code: "INVALID_INPUT", requestId: "x" } });
  assert.deepEqual([sent.body.id, sent.body.text], ["1", "untuk nomor satu"]);
  assert.deepEqual(admin.getState().drafts, { 1: "untuk nomor satu", 2: "untuk nomor dua" });
  assert.equal(admin.getState().failed[1]?.text, "untuk nomor satu");

  // Percakapan yang dibuka selagi mengirim langsung dimuat.
  const next = await answer({ data: inbox(message("dua")) });
  assert.equal(next.path, "/api/admin/visitors?id=2");
  assert.equal(admin.getState().loaded, 2);
});

test("Ariya: jawaban untuk akun sebelumnya dibuang saat yang login berganti", async () => {
  ownedBy("akun-a");
  ariya.getState().setDraft("jurusan apa saja?");
  void ariya.getState().ask("id");
  support.getState().setDraft("pesan akun a");
  ownedBy("akun-b");
  await answer({ data: { kind: "none" } });
  const { talk, pending, draft, view } = ariya.getState();
  assert.deepEqual(
    { talk, pending, draft, view },
    { talk: [], pending: null, draft: "", view: "menu" },
  );
  assert.equal(support.getState().draft, "");
});

test("Ariya: pertanyaan yang gagal kembali ke kotaknya, kecuali sudah mengetik yang baru", async () => {
  ariya.getState().setDraft("perpustakaan di mana?");
  void ariya.getState().ask("id");
  await answer("putus");
  assert.equal(ariya.getState().problem, "offline");
  assert.equal(ariya.getState().draft, "perpustakaan di mana?");

  void ariya.getState().ask("id");
  ariya.getState().setDraft("yang baru");
  await answer({ status: 429 });
  assert.equal(ariya.getState().problem, "crowded");
  assert.equal(ariya.getState().draft, "yang baru");
});
