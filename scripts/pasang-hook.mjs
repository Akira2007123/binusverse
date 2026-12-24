/**
 * Memasang pemeriksaan sebelum `git commit`: commit yang berisi file .env, kata sandi, atau
 * salinan data ditolak di komputer ini, sebelum sempat sampai ke GitHub. Dijalankan otomatis oleh
 * `npm install`. Hook buatan sendiri tidak ditimpa. Tanpa Git (misalnya di Vercel) tidak ada
 * yang dilakukan.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MARK = "# Dipasang oleh scripts/pasang-hook.mjs";
const HOOK = `#!/bin/sh
${MARK}
command -v node >/dev/null || exit 0
exec node scripts/cek-keamanan.mjs
`;

function hooksFolder() {
  try {
    const args = ["rev-parse", "--git-path", "hooks"];
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return "";
  }
}

const folder = hooksFolder().trim();
const file = join(folder, "pre-commit");
if (folder && (!existsSync(file) || readFileSync(file, "utf8").includes(MARK))) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, HOOK, { mode: 0o755 });
}
