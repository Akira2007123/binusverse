// Langkah 2: pasang hasil export_blend.py ke website (GLB dikompres meshopt).
// Pakai: node scripts/blend/pack.mjs <folderKeluaran export_blend.py>
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const src = process.argv[2];
if (!src) throw new Error("Pakai: node scripts/blend/pack.mjs <folder hasil export_blend.py>");
const out = "public/models/campus";
const glb = join(out, "campus.glb");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
execFileSync(
  "npx",
  ["--yes", "@gltf-transform/cli@4", "meshopt", join(src, "campus-src.glb"), glb],
  {
    stdio: "inherit",
  },
);
copyFileSync(join(src, "colliders.json"), "src/scene/campus/colliders.json");

const data = readFileSync(glb);
// Versi = sidik isi file: alamat GLB berganti hanya kalau modelnya berubah, jadi
// boleh disimpan lama di browser (Cache-Control immutable di next.config.ts).
const version = createHash("sha256").update(data).digest("hex").slice(0, 10);
writeFileSync(
  join(out, "manifest.json"),
  JSON.stringify({ version, glbBytes: data.length }, null, 2) + "\n",
);
console.log(`campus.glb ${(data.length / 1024).toFixed(0)} KB, versi ${version}`);
