import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assertSafeCommand, cliDatabaseUrl } from "../../prisma/env";

const LOCAL = "mysql://root:password@localhost:3306/binusverse";
const REMOTE =
  "mysql://root:password@db.example.com:4000/binusverse?sslaccept=accept_invalid_certs";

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
});

test("migrasi ke luar komputer sendiri selalu lewat TLS yang diperiksa", () => {
  const plain = new URL(cliDatabaseUrl(REMOTE, undefined));
  assert.equal(plain.search, "?sslaccept=strict");
  const custom = new URL(cliDatabaseUrl(REMOTE, "baris 1\\nbaris 2"));
  assert.equal(readFileSync(custom.searchParams.get("sslcert")!, "utf8"), "baris 1\nbaris 2");
  assert.equal(cliDatabaseUrl(LOCAL, undefined), LOCAL);
});
