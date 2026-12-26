import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseEnv } from "node:util";
import { findPooler, poolerUrl, savedPassword, withValues } from "../../prisma/setup/address";
import { localEnv, saveLocalEnv, saveVercelEnv } from "../../prisma/setup/localEnv";

const REF = "abcdefghijklmnopqrst";
const HOST = "aws-1-ap-southeast-1.pooler.supabase.com";
const POOLER = { host: HOST, ref: REF };
const COPIED = `postgresql://postgres.${REF}:[YOUR-PASSWORD]@${HOST}:5432/postgres`;

test("alamat pooler ditemukan di semua bentuk yang bisa disalin dari jendela Connect", () => {
  for (const text of [
    COPIED,
    `  DATABASE_URL="${COPIED.replace("5432", "6543")}?pgbouncer=true"`,
    `psql -h ${HOST} -p 5432 -d postgres -U postgres.${REF}`,
    `jdbc:postgresql://${HOST}:5432/postgres?user=postgres.${REF}&password=[YOUR-PASSWORD]`,
  ]) {
    assert.deepEqual(findPooler(text), POOLER, text);
  }
});

test("alamat lain ditolak dengan petunjuk", () => {
  const direct = `postgresql://postgres:[YOUR-PASSWORD]@db.${REF}.supabase.co:5432/postgres`;
  assert.throws(() => findPooler(direct), /Session pooler/);
  for (const text of ["", `https://${REF}.supabase.co`, COPIED.replace(".com", ".example")]) {
    assert.throws(() => findPooler(text), /tidak ditemukan/, text);
  }
});

test("kata sandi dengan karakter khusus utuh, dan hanya dipakai lagi di proyek yang sama", () => {
  const password = `a"b'c$d#e\\f/g@h:i?j k%40`;
  const url = poolerUrl(POOLER, "bv_web", password, 6543);
  const saved = parseEnv(withValues("", { DATABASE_URL: url })).DATABASE_URL;
  assert.equal(saved, url);
  assert.equal(savedPassword(saved, POOLER, "bv_web"), password);
  assert.equal(savedPassword(saved, POOLER, "bv_login"), undefined);
  assert.equal(savedPassword(saved, { ...POOLER, ref: REF.toUpperCase() }, "bv_web"), undefined);
  assert.equal(savedPassword(undefined, POOLER, "bv_web"), undefined);
  assert.equal(savedPassword("mysql", POOLER, "bv_web"), undefined);
});

test("file env: nilai lama diganti, baris lain tetap, diulang tidak mengubah apa pun", () => {
  const before = [
    "# DATABASE_URL=catatan",
    'MAIL_USER="a@gmail.com"',
    'export DATABASE_URL = "mysql://lama" # komentar',
    'DATABASE_CA_CERT="baris 1',
    'baris 2"',
    "DATABASE_URL_LAIN=tetap",
    "DATABASE_URL=dobel",
  ].join("\r\n");
  const values = { DATABASE_URL: "baru", DATABASE_CA_CERT: "x\\ny" };
  const after = withValues(before, values);
  assert.equal(
    after,
    '# DATABASE_URL=catatan\r\nMAIL_USER="a@gmail.com"\r\nDATABASE_URL_LAIN=tetap\n\n' +
      'DATABASE_URL="baru"\nDATABASE_CA_CERT="x\\ny"\n',
  );
  assert.equal(withValues(after, values), after);
});

test("menyimpan .env.local: isi lama disalin dulu, dan hanya kalau ada yang berubah", (t) => {
  const repo = process.cwd();
  const folder = mkdtempSync(join(tmpdir(), "bv-env-"));
  process.chdir(folder);
  t.after(() => {
    process.chdir(repo);
    rmSync(folder, { recursive: true });
  });
  assert.deepEqual({ ...localEnv() }, {});
  saveLocalEnv({ KUNCI: "satu" });
  assert.deepEqual(readdirSync("."), [".env.local"], "belum ada isi lama untuk disalin");

  writeFileSync(".env.local", 'MAIL_USER="a@gmail.com"\nKUNCI="satu"\n');
  saveLocalEnv({ KUNCI: "satu", MODEL: "x" });
  assert.deepEqual({ ...localEnv() }, { MAIL_USER: "a@gmail.com", KUNCI: "satu", MODEL: "x" });
  const old = readFileSync(".env.local.lama", "utf8");
  assert.equal(old, 'MAIL_USER="a@gmail.com"\nKUNCI="satu"\n');

  saveLocalEnv({ KUNCI: "satu", MODEL: "x" });
  assert.equal(readFileSync(".env.local.lama", "utf8"), old, "tidak tertimpa oleh isi yang sama");
  saveVercelEnv(".env.vercel", { KUNCI: "satu" });
  assert.equal(readFileSync(".env.vercel", "utf8"), 'KUNCI="satu"\n');
  if (process.platform === "win32") return;
  for (const file of readdirSync(".")) {
    assert.equal(statSync(file).mode & 0o777, 0o600, `${file} hanya boleh dibaca pemiliknya`);
  }
});

test("setiap migrasi satu transaksi, jadi yang terputus bisa diulang", () => {
  const folder = "prisma/migrations";
  const names = readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  assert.ok(names.length > 0);
  for (const { name } of names) {
    const sql = readFileSync(`${folder}/${name}/migration.sql`, "utf8");
    assert.match(sql, /^BEGIN;\s[^]*\sCOMMIT;\s*$/, name);
  }
});
