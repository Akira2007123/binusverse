/**
 * Gagal bila paket yang dipakai situs punya perbaikan baru, dalam rentang versi di package.json.
 * Dijalankan tiap minggu (.github/workflows/berkala.yml), karena perbaikan keamanan kadang terbit
 * sebelum `npm audit` mengenalnya. Butuh `npm ci` lebih dulu.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
const { stdout, stderr } = spawnSync("npm", ["outdated", "--json"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
if (!stdout.trim().startsWith("{")) throw new Error(`npm outdated gagal: ${stderr}`);
const behind = Object.entries(JSON.parse(stdout)).filter(
  ([name, { current, wanted }]) => name in dependencies && current !== wanted,
);
for (const [name, { current, wanted }] of behind) console.log(`${name}: ${current} -> ${wanted}`);
if (behind.length > 0) {
  console.log("\nCara memperbaruinya ada di docs/keamanan.md, bagian Update library.");
  process.exitCode = 1;
} else console.log("Semua paket situs sudah versi terbaru di rentangnya.");
