import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { after, before, test } from "node:test";
import { POST as selectOption } from "@/app/api/v1/ai-guide/selections/route";
import { POST as ask } from "@/app/api/v1/assistant/route";
import { POST as checkIn } from "@/app/api/v1/attendance-demo/check-in/route";
import { GET as hotspots } from "@/app/api/v1/campus/hotspots/route";
import { GET as zones } from "@/app/api/v1/campus/zones/route";
import { POST as startSession } from "@/app/api/v1/sessions/route";
import { POST as tourEvent } from "@/app/api/v1/tour/events/route";
import { findAdmin } from "@/server/adminSession";
import { recordQuestion } from "@/server/assistant/record";
import { isSignedIn } from "@/server/visitorSession";
import { listHotspots, openGuideOption } from "@/server/contentService";
import { db } from "@/server/db";
import { get, newSession, post, read } from "./client";
import { admin, adminUrl, closeDatabase, loginUrl, prepareDatabase } from "./database";

/**
 * SQL injection: isian pengunjung tidak boleh pernah dibaca database sebagai
 * perintah. Dites berlapis: ditolak validasi, tidak berbahaya kalau validasinya
 * terlewat, dan tidak bisa menumpuk perintah kedua. Login admin dites lewat HTTP
 * di admin.test.ts.
 */

before(prepareDatabase);
after(closeDatabase);

const ATTACKS = [
  "'",
  '"',
  "\\",
  "\\' OR 1=1 -- ",
  "' OR '1'='1",
  "' OR 1=1 -- ",
  "lobby' OR 'a'='a",
  "lobby'/**/OR/**/1=1--",
  "lobby\0' OR 1=1 -- ",
  '\' UNION SELECT admin_id, password_hash FROM binusverse."AdminCredential" -- ',
  '\'; DROP TABLE binusverse."AnonymousSession"; -- ',
  "'; SELECT pg_sleep(3); -- ",
  "' || pg_sleep(3) || '",
  "$$ OR 1=1 -- $$",
  "'; COPY binusverse.\"Visitor\" TO '/tmp/bv'; -- ",
  "1 OR 1=1",
  "%",
  "\u00bf' OR 1=1 -- ",
  "\uff07 OR 1=1 -- ",
];

/** Jumlah baris semua tabel. Harus sama sebelum dan sesudah serangan. */
async function snapshot() {
  const tables = await admin.$queryRaw<{ name: string }[]>`
    SELECT table_name AS name FROM information_schema.tables
    WHERE table_schema = 'binusverse' ORDER BY table_name`;
  const counts: Record<string, number> = {};
  for (const { name } of tables) {
    const [row] = await admin.$queryRawUnsafe<{ n: bigint }[]>(
      `SELECT count(*) AS n FROM binusverse."${name}"`,
    );
    counts[name] = Number(row!.n);
  }
  return counts;
}

test("semua masukan API menolak isian SQL sebelum sampai ke database", async () => {
  const cookie = await newSession();
  const initial = await snapshot();
  const started = Date.now();
  for (const attack of ATTACKS) {
    const query = encodeURIComponent(attack);
    const responses = {
      zone: await hotspots(get(`campus/hotspots?zone=${query}`)),
      "nama parameter": await zones(get(`campus/zones?${query}=1`)),
      optionId: await selectOption(post("ai-guide/selections", { optionId: attack }, { cookie })),
      checkpointId: await tourEvent(
        post("tour/events", { checkpointId: attack, eventType: "reached" }, { cookie }),
      ),
      eventType: await tourEvent(
        post("tour/events", { checkpointId: "lobby", eventType: attack }, { cookie }),
      ),
      status: await checkIn(post("attendance-demo/check-in", { status: attack }, { cookie })),
      lang: await ask(post("assistant", { question: "halo", lang: attack })),
      "nama field": await startSession(post("sessions", { [attack]: 1 }, { cookie })),
      "bentuk objek": await selectOption(
        post("ai-guide/selections", { optionId: { not: attack } }, { cookie }),
      ),
    };
    for (const [input, response] of Object.entries(responses)) {
      const { status, error } = await read(response);
      assert.deepEqual([status, error?.code], [400, "INVALID_INPUT"], `${input}: ${attack}`);
      assert.doesNotMatch(JSON.stringify(error), /SQL|syntax|Postgres|Prisma/i);
    }
  }
  assert.ok(Date.now() - started < 3000, "pg_sleep tidak boleh dijalankan");
  assert.deepEqual(await snapshot(), initial);
});

test("cookie sesi berisi SQL dianggap tidak ada sesi", async () => {
  const name = (await newSession()).split("=")[0];
  const body = { checkpointId: "lobby", eventType: "reached" };
  // Header HTTP tidak bisa memuat NUL atau huruf di luar Latin-1.
  for (const attack of ATTACKS.filter((text) => /^[\x20-\x7e]*$/.test(text))) {
    const response = await tourEvent(post("tour/events", body, { cookie: `${name}=${attack}` }));
    assert.equal(response.status, 401, attack);
  }
});

test("tanpa validasi pun isian hanya dicari sebagai teks biasa", async () => {
  const initial = await snapshot();
  const everything = (await listHotspots()).length;
  assert.ok(everything > 0);
  // PostgreSQL menolak karakter NUL di teks sebelum mencari apa pun.
  await assert.rejects(listHotspots("lobby\0"), /22021/);
  for (const attack of ATTACKS.filter((text) => !text.includes("\0"))) {
    assert.deepEqual(await listHotspots(attack), [], attack);
    await assert.rejects(openGuideOption(attack), { code: "NOT_FOUND" });
    assert.equal(await db().tourCheckpoint.findFirst({ where: { id: attack } }), null);
    assert.equal(await db().anonymousSession.findFirst({ where: { id: attack } }), null);
    assert.equal(await findAdmin(attack), null);
    assert.equal(await isSignedIn(attack), false);
    const [row] = await db().$queryRaw<{ text: string }[]>`SELECT ${attack} AS text`;
    assert.equal(row!.text, attack);
  }
  assert.deepEqual(await snapshot(), initial);
});

test("pertanyaan ke Ariya tersimpan sebagai teks biasa", async () => {
  const initial = await snapshot();
  const attacks = ATTACKS.filter((text) => !text.includes("\0"));
  for (const attack of attacks) await recordQuestion(attack, { kind: "none" });
  const saved = await admin.assistantQuestion.findMany({ orderBy: { id: "asc" } });
  assert.deepEqual(
    saved.map(({ question }) => question),
    attacks,
  );
  await admin.assistantQuestion.deleteMany();
  assert.deepEqual(await snapshot(), initial);
});

test("layanan Python: isian SQL juga hanya teks biasa, perintah kedua ditolak", () => {
  const script = `
import json, os, re, sys
from uuid import uuid4
import psycopg
from auth_service import admins, messages, sessions, visitor_list, visitors
from auth_service.database import connect
from auth_service.errors import ApiError
from auth_service.registration import Registration

attacks = json.loads(sys.stdin.read())

def rejected(action, *codes):
    try:
        action()
    except ApiError as error:
        assert error.code in codes, error.code
    else:
        raise AssertionError("diterima")

with connect(os.environ["ADMIN_URL"]) as connection, connection.cursor() as cursor:
    admins.create_admin(cursor, "korban", "isi bebas untuk tes")
    cursor.execute('SELECT password_hash FROM binusverse."AdminCredential"')
    before = cursor.fetchall()
    for attack in attacks:
        admins.change_password(cursor, attack, "kata sandi milik penyerang")
        admins.delete_admin(cursor, attack)
        cursor.execute("SELECT %s", (attack,))
        assert cursor.fetchone() == (attack,), attack
    cursor.execute('SELECT password_hash FROM binusverse."AdminCredential"')
    assert cursor.fetchall() == before and admins.list_admins(cursor) == ["korban"]
    admins.delete_admin(cursor, "korban")

with connect(os.environ["LOGIN_URL"]) as connection, connection.cursor(binary=True) as cursor:
    for number, attack in enumerate(attacks):
        for accounts in (admins.ADMINS, visitors.VISITORS):
            log_in = lambda: sessions.log_in(cursor, accounts, attack, "x", attack)
            rejected(log_in, "INVALID_CREDENTIALS")
            rejected(lambda: sessions.require(cursor, accounts, attack), "SIGNED_OUT")
        # Pemeriksaan formulir sengaja dilewati: kalau suatu hari longgar, SQL-nya tetap aman.
        form = Registration(attack[:100], attack[:100], f"kunci{number}", attack[:20], attack[:150], "x")
        pending = visitors.start_registration(cursor, form)
        token, code = pending.token, re.search(r"[0-9]{8}", pending.mail.text)[0]
        rejected(lambda: visitors.finish_registration(cursor, token, attack), "INVALID_CODE")
        rejected(lambda: visitors.finish_registration(cursor, attack, code), "CODE_EXPIRED")
        session = visitors.finish_registration(cursor, token, code)
        visitor_id = sessions.require(cursor, visitors.VISITORS, session)
        saved = visitors.profile(cursor, visitor_id)
        assert (saved["name"], saved["school"]) == (form.name, form.school), saved
        for action in (
            lambda: messages.add(cursor, attack, str(uuid4()), "x", from_admin=True),
            lambda: messages.replies(cursor, attack),
        ):
            try:
                action()
            except psycopg.errors.InvalidTextRepresentation:
                pass
            else:
                raise AssertionError("bukan nomor, tapi diterima")
        messages.add(cursor, visitor_id, str(uuid4()), attack, from_admin=False)
        rejected(lambda: messages.add(cursor, visitor_id, attack, "x", False), "INVALID_INPUT")
        rejected(lambda: messages.mark_read(cursor, visitor_id, attack, False), "INVALID_INPUT")
        assert [m["text"] for m in messages.thread(cursor, visitor_id)["messages"]] == [attack]
        try:
            visitors.delete(cursor, attack)
        except psycopg.errors.InvalidTextRepresentation:
            pass
        else:
            raise AssertionError("bukan nomor, tapi diterima")
    everyone = visitor_list.parse({"page": "1", "search": "", "school": "", "since": "", "until": ""})
    assert visitor_list.find(cursor, everyone)["total"] == len(attacks)
    for attack in attacks:
        same = [text for text in attacks if attack.lower() in text.lower()]
        for name, expected in {"search": len(same), "school": 1}.items():
            found = visitor_list.find(cursor, {**everyone, "phone": attack, name: attack})
            assert found["total"] == expected, (name, attack, found["total"])
    cursor.execute('DELETE FROM binusverse."Visitor"')
    try:
        cursor.execute("SELECT 1; SELECT 2")
    except psycopg.errors.SyntaxError:
        print("aman")
`;
  const output = execFileSync("uv", ["run", "python", "-c", script], {
    env: { ...process.env, ADMIN_URL: adminUrl(), LOGIN_URL: loginUrl() },
    // Karakter NUL ditolak formulirnya, dan PostgreSQL tidak bisa menyimpannya.
    input: JSON.stringify(ATTACKS.filter((text) => !text.includes("\0"))),
    encoding: "utf8",
  });
  assert.equal(output.trim(), "aman");
});

test("koneksi website menolak perintah kedua di kiriman yang membawa nilai", async () => {
  await assert.rejects(db().$queryRawUnsafe("SELECT $1::text; SELECT 2", "x"), /42601/);
});
