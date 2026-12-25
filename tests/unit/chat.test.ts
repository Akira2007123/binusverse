import assert from "node:assert/strict";
import { test } from "node:test";
import {
  giveBack,
  has,
  messageKey,
  sendOnce,
  settle,
  unchanged,
  type Failed,
  type Thread,
} from "@/lib/chat";

/** Pesan Support yang gagal terkirim: kapan dikirim ulang dengan kunci lama, kapan dilupakan. */

const failed: Failed = { key: "a".repeat(36), text: "halo", problem: { message: "Koneksi putus" } };
const thread = (...ids: string[]): Thread => ({
  messages: ids.map((id) => ({ id, fromAdmin: false, text: "halo", createdAt: "" })),
  older: false,
});

test("teks yang sama dikirim ulang dengan kunci yang sama, teks lain dengan kunci baru", () => {
  assert.equal(messageKey("halo", failed), failed.key);
  const [first, second] = [messageKey("halo juga", failed), messageKey("halo juga", null)];
  assert.notEqual(first, second);
  // Pola yang diterima ID di auth_service/messages.py.
  for (const key of [first, second]) assert.match(key, /^[0-9a-f-]{36}$/);
});

test("pesan yang ternyata sudah tersimpan hilang dari kotaknya, tulisan lain tetap ada", () => {
  assert.deepEqual(settle(failed, "halo ", thread(failed.key)), { failed: null, draft: "" });
  assert.deepEqual(settle(null, "baru", thread(failed.key)), { failed: null, draft: "baru" });
  assert.deepEqual(settle(failed, "halo\nlagi", thread(failed.key)).draft, "halo\nlagi");
  assert.deepEqual(settle(failed, "halo", thread("lain")), { failed, draft: "halo" });
  const signedOut = { ...failed, problem: { message: "", code: "SIGNED_OUT" } };
  assert.deepEqual(settle(signedOut, "halo", thread()), { failed: null, draft: "halo" });
});

test("jawaban yang hilang diperiksa dulu, penolakan server tidak", async () => {
  const offline = { problem: { message: "Koneksi putus" } };
  const refused = { problem: { message: "Terlalu banyak", code: "MESSAGE_LIMIT" } };
  const saved = (chat: Thread) => has(chat, failed.key);
  const [stored, missing] = [{ data: thread(failed.key) }, { data: thread() }];
  const send = (sent: typeof offline | typeof stored, look: () => typeof offline | typeof stored) =>
    sendOnce<Thread>(
      async () => sent,
      async () => look(),
      saved,
    );
  assert.equal(await send(offline, () => stored), stored);
  assert.equal(await send(offline, () => missing), offline);
  assert.equal(await send(offline, () => offline), offline);
  assert.equal(await send(refused, () => assert.fail("tidak perlu diperiksa")), refused);
  assert.equal(await send(stored, () => assert.fail("tidak perlu diperiksa")), stored);
});

test("kegagalan dilupakan begitu teksnya diubah, dan teksnya kembali di depan tulisan baru", () => {
  assert.equal(unchanged(failed, " halo "), failed);
  assert.equal(unchanged(failed, "halo?"), null);
  assert.equal(giveBack("halo", "lagi"), "halo\nlagi");
  assert.equal(giveBack("halo"), "halo");
});
