import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";

const SCAN = resolve("scripts/cek-keamanan.mjs");
const INSTALL = resolve("scripts/pasang-hook.mjs");

/** Repo kosong sementara yang berisi file-file ini, sudah di-`git add`. */
function repo(files: Record<string, string>) {
  const cwd = mkdtempSync(join(tmpdir(), "bv-cek-"));
  const git = (...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe" });
  git("init", "--quiet");
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(cwd, dirname(name)), { recursive: true });
    writeFileSync(join(cwd, name), text);
  }
  git("add", "--force", "--all");
  const run = (script: string) => spawnSync(process.execPath, [script], { cwd, encoding: "utf8" });
  return { cwd, git, run };
}

/** Yang dilaporkan, tanpa alasannya: "catatan.md:3" atau "data.csv". */
const reported = (files: Record<string, string>) =>
  [
    ...repo(files)
      .run(SCAN)
      .stderr.matchAll(/^GAGAL {2}(.+?): /gm),
  ].map((match) => match[1]);

test("rahasia yang ikut ke Git ketahuan, dan isinya tidak dicetak", () => {
  // Disusun saat tes jalan, supaya file ini sendiri lulus pemeriksaan.
  const value = ["Rahasia", "Sungguhan", "99"].join("-");
  const lines = [
    `postgresql://bv_web.abc:${value}@db.example.com/postgres`,
    `ALTER ROLE bv_web ${"PASS"}WORD '${value}'`,
    `set PG${"PASS"}WORD=${value}`,
    `psql "host=x user=postgres.abc dbname=postgres pass${"word"}=${value}"`,
    `MAIL_PASS${"WORD"}="${["abcd", "efgh", "ijkl", "mnop"].join(" ")}"`,
    `Sandi aplikasi: ${["abcd", "efgh", "ijkl", "mnop"].join("\u00a0")}`,
    ["sb", "secret", "a1B2c3D4e5F6g7H8i9"].join("_"),
    ["cfut", "a1B2c3D4".repeat(5)].join("_"),
    `ASSISTANT_API_${"KEY"}=${"a1B2c3D4".repeat(5)}`,
    ["eyJhbGciOiJIUzI1NiJ9", "eyJyb2xlIjoieCJ9abc", "c2lnbmF0dXJlMTIz"].join("."),
    `otpauth://totp/x?${"secret"}=${"ABCDEFGH".repeat(4)}`,
    // Contoh di depan tidak boleh menyembunyikan yang sungguhan di belakangnya.
    `postgresql://a:password@x atau postgresql://a:${value}@x`,
  ];
  const { stderr, status } = repo({ "catatan.md": lines.join("\n") }).run(SCAN);
  assert.equal(status, 1);
  assert.ok(!stderr.includes(value));
  const found = stderr.matchAll(/^GAGAL {2}catatan\.md:(\d+)/gm);
  assert.deepEqual(
    [...new Set([...found].map((match) => Number(match[1])))],
    lines.map((_, i) => i + 1),
    stderr,
  );
});

test("salinan data, file rahasia, dan file aneh di public/ ditolak; yang biasa lulus", () => {
  const bad = [
    ...[".env.local", "ekspor/Visitor_rows.csv", "x.cadangan", "x.cadangan.sementara"],
    ...["binusverse.dump", "data.sql", "docs/prisma/data.sql", "public/a.html", "public/b.svg"],
  ];
  const files = Object.fromEntries(bad.map((name) => [name, "x"]));
  assert.deepEqual(reported(files).sort(), [...bad].sort());
  assert.deepEqual(
    reported({
      "prisma/migrations/1/migration.sql": "CREATE TABLE x (password TEXT)",
      "public/images/a.jpg": "x",
      "docs/b.md":
        "Masukkan kata sandi yang kamu buat saat mendaftar.\nSandi baru: yang kamu buat saja",
      "src/a.tsx": "<Form user={user} password={password} /> // user=x, password=settings.password",
      "docs/a.md": 'DATABASE_URL="postgresql://postgres:<kata-sandi>@localhost:5432/x"',
    }),
    [],
  );
});

test("commit yang berisi rahasia ditolak sebelum tersimpan, hook sendiri tidak ditimpa", () => {
  const { cwd, git, run } = repo({ "a.txt": "aman" });
  const commit = () =>
    spawnSync("git", ["-c", "user.name=x", "-c", "user.email=x@x", "commit", "-m", "x"], { cwd });
  mkdirSync(join(cwd, "scripts"));
  writeFileSync(join(cwd, "scripts/cek-keamanan.mjs"), readFileSync(SCAN));
  assert.equal(run(INSTALL).status, 0);
  assert.equal(commit().status, 0);
  writeFileSync(join(cwd, "data.csv"), "x");
  git("add", "--force", "data.csv");
  assert.notEqual(commit().status, 0);
  // Yang diperiksa adalah isi yang akan masuk commit, bukan yang sudah dibersihkan di foldernya.
  unlinkSync(join(cwd, "data.csv"));
  assert.notEqual(commit().status, 0);
  git("rm", "--quiet", "--cached", "data.csv");
  writeFileSync(join(cwd, "a.txt"), `PG${"PASS"}WORD=rahasia-sungguhan`);
  git("add", "a.txt");
  writeFileSync(join(cwd, "a.txt"), "aman");
  assert.notEqual(commit().status, 0);
  git("add", "a.txt");
  writeFileSync(join(cwd, "b.txt"), "x");
  git("add", "b.txt");
  assert.equal(commit().status, 0);

  const hook = join(cwd, ".git/hooks/pre-commit");
  writeFileSync(hook, "#!/bin/sh\nexit 0\n");
  run(INSTALL);
  assert.equal(readFileSync(hook, "utf8"), "#!/bin/sh\nexit 0\n");
});

test("npm install di folder tanpa Git tetap jalan", () => {
  const cwd = mkdtempSync(join(tmpdir(), "bv-cek-"));
  assert.equal(spawnSync(process.execPath, [INSTALL], { cwd }).status, 0);
  assert.ok(!existsSync(join(cwd, "pre-commit")));
});
