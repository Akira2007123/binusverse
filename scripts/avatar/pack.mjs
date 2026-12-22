// Kompres GLB karakter Ariya (meshopt, tekstur WebP) ke public/models/ariya/ariya.glb.
// Pakai: node scripts/avatar/pack.mjs <ariya-src.glb>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const src = process.argv[2];
if (!src) throw new Error("Pakai: node scripts/avatar/pack.mjs <ariya-src.glb>");
const out = "public/models/ariya";
mkdirSync(out, { recursive: true });
const glb = join(out, "ariya.glb");
execFileSync(
  "npx",
  [
    "--yes",
    "@gltf-transform/cli@4",
    "optimize",
    src,
    glb,
    "--compress",
    "meshopt",
    "--texture-compress",
    "webp",
    "--simplify-error",
    "0.0004",
    // Nama tulang harus tetap: gerakannya terikat ke tulang lewat nama.
    "--flatten",
    "false",
    "--join",
    "false",
    "--palette",
    "false",
  ],
  { stdio: "inherit" },
);
const bytes = readFileSync(glb);
// Versi dari isi file: dipakai di URL (?v=) karena model di-cache lama.
const version = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
writeFileSync(join(out, "manifest.json"), JSON.stringify({ version }, null, 2) + "\n");
console.log(`${glb}: ${(bytes.length / 1024).toFixed(0)} KB, versi ${version}`);
