import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

/** Pengaturan Next.js dengan SITE_MODE tertentu. Proses baru, karena variabelnya dibaca sekali. */
function redirects(mode?: string): { source: string; destination: string }[] {
  const script = `import config from "./next.config";
    console.log(JSON.stringify(await (config.default ?? config).redirects()));`;
  const output = execFileSync(
    process.execPath,
    ["--import", "tsx", "--input-type=module", "-e", script],
    { env: { ...process.env, SITE_MODE: mode }, encoding: "utf8", stdio: "pipe" },
  );
  return JSON.parse(output);
}

test("website admin mengalihkan semua alamat selain admin", () => {
  const [rule, ...rest] = redirects("admin");
  assert.equal(rest.length, 0);
  assert.equal(rule!.destination, "/admin");
  const moved = new RegExp(`^${rule!.source}$`);
  const publicPaths = [
    ...["/", "/explore", "/daftar", "/masuk", "/akun", "/privasi", "/administrator", "/adminx"],
    ...["/api/account", "/api/account/register", "/api/v1/health", "/api/adminx/visitors"],
    ...["/models/campus/campus.glb", "/images/foto.jpg", "/faviconXico"],
  ];
  for (const path of publicPaths) assert.match(path, moved);
  const adminPaths = [
    ...["/admin", "/admin/", "/admin/login", "/api/admin/session", "/api/admin/visitors"],
    ...["/_next/static/chunks/a.js", "/favicon.ico"],
  ];
  for (const path of adminPaths) assert.doesNotMatch(path, moved);
});

test("situs publik tidak mengalihkan apa pun, dan SITE_MODE yang salah ketik ditolak", () => {
  assert.deepEqual(redirects("publik"), []);
  assert.deepEqual(redirects(""), []);
  assert.throws(() => redirects("Admin"), /SITE_MODE harus/);
});
