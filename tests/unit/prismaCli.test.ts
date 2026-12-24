import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assertSafeCommand, cliDatabaseUrl } from "../../prisma/env";

const LOCAL = "postgresql://postgres:password@localhost:5432/binusverse";
const REMOTE =
  "postgresql://postgres:password@db.example.com:5432/postgres?sslmode=disable&schema=public";

test("perintah yang bisa mengosongkan database hanya jalan di komputer sendiri", () => {
  for (const args of [
    ["migrate", "dev", "--name", "x"],
    ["migrate", "reset"],
    ["db", "push"],
  ]) {
    assert.throws(() => assertSafeCommand(args, REMOTE), /db\.example\.com/);
    assertSafeCommand(args, LOCAL);
  }
  assertSafeCommand(["migrate", "deploy"], REMOTE);
  assertSafeCommand(["generate"], REMOTE);

  const pooled = REMOTE.replace("5432", "6543");
  assert.throws(() => assertSafeCommand(["migrate", "deploy"], pooled), /5432/);
  assertSafeCommand(["generate"], pooled);
});

test("migrasi ke luar komputer sendiri selalu lewat TLS yang diperiksa", () => {
  const plain = new URL(cliDatabaseUrl(REMOTE, ""));
  assert.equal(plain.search, "?sslmode=require&schema=binusverse&sslaccept=strict");
  const custom = new URL(cliDatabaseUrl(REMOTE, "baris 1\\nbaris 2"));
  assert.equal(readFileSync(custom.searchParams.get("sslcert")!, "utf8"), "baris 1\nbaris 2");
  assert.equal(cliDatabaseUrl(LOCAL, ""), `${LOCAL}?schema=binusverse`);
});
