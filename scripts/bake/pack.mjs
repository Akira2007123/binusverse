// Langkah 3: salin hasil bake ke public/models/campus (GLB dikompres meshopt).
// Pakai: node scripts/bake/pack.mjs [folderBake]
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const src = process.argv[2] ?? "scripts/bake/build";
const out = "public/models/campus";
const bake = JSON.parse(readFileSync(join(src, "bake.json"), "utf8"));

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "lm"), { recursive: true });

// Benda kecil (P_) dan FX yang tidak memakai tekstur saat runtime tidak butuh
// UV pertama: dibuang supaya GLB lebih kecil (penting untuk HP). Aturannya
// harus sama dengan buildMaterial di src/scene/baked/BakedCampus.tsx.
const WOOD = new Set(["b98a55", "6f4a2c", "8a7a69", "9b8b78"]);
const toSrgbHex = (rgb) =>
  rgb
    .map((c) => {
      const v = c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
      return Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("");

function stripUnusedUv(inPath, outPath) {
  const glb = readFileSync(inPath);
  const jsonLen = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString("utf8"));
  const bin = glb.subarray(20 + jsonLen);
  const textured = (mi) => {
    const m = json.materials?.[mi];
    if (!m) return true;
    const x = m.extras ?? {};
    if (x.surf || x.sign) return true;
    const c = m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
    return WOOD.has(toSrgbHex(c.slice(0, 3)));
  };
  let stripped = 0;
  for (const mesh of json.meshes) {
    if (mesh.name.startsWith("Z_")) continue; // UV kedua (lightmap) harus tetap TEXCOORD_1
    for (const prim of mesh.primitives) {
      if (prim.attributes.TEXCOORD_1 !== undefined) continue;
      if (prim.attributes.TEXCOORD_0 !== undefined && !textured(prim.material)) {
        delete prim.attributes.TEXCOORD_0;
        stripped++;
      }
    }
  }
  let text = JSON.stringify(json);
  while (Buffer.byteLength(text) % 4) text += " ";
  const jsonBuf = Buffer.from(text);
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(20 + jsonBuf.length + bin.length, 8);
  head.writeUInt32LE(jsonBuf.length, 12);
  head.writeUInt32LE(0x4e4f534a, 16);
  writeFileSync(outPath, Buffer.concat([head, jsonBuf, bin]));
  console.log(`UV pertama dibuang dari ${stripped} primitive tanpa tekstur`);
}

// Haluskan cahaya per-vertex benda kecil (titik terjepit dan noise).
const smooth = join(src, "campus-smooth.glb");
execFileSync(
  "python3",
  ["-I", "scripts/bake/smooth_props.py", join(src, "campus-baked.glb"), smooth],
  { stdio: "inherit" },
);
const slim = join(src, "campus-slim.glb");
stripUnusedUv(smooth, slim);

// Kompresi meshopt saja (bukan optimize: itu membuang UV kedua yang dipakai
// lightmap karena material di GLB belum bertekstur).
execFileSync("npx", ["--yes", "@gltf-transform/cli@4", "meshopt", slim, join(out, "campus.glb")], {
  stdio: "inherit",
});

const zones = {};
for (const [zone, z] of Object.entries(bake.zones)) {
  if (!z.baked) continue;
  zones[zone] = { size: z.size };
}
for (const f of readdirSync(join(src, "lm"))) {
  if (f.endsWith(".webp")) copyFileSync(join(src, "lm", f), join(out, "lm", f));
}
const version = Date.now().toString(36);
// Ukuran asli campus.glb: layar loading menghitung progres unduhannya per byte
// (server mengirimnya terkompresi, jadi Content-Length tidak bisa dipakai).
const glbBytes = statSync(join(out, "campus.glb")).size;
writeFileSync(
  join(out, "manifest.json"),
  JSON.stringify({ version, range: bake.range, glbBytes, zones }, null, 2) + "\n",
);
const kb = (p) => (statSync(p).size / 1024).toFixed(0);
console.log(`campus.glb ${kb(join(out, "campus.glb"))} KB, zona: ${Object.keys(zones).join(", ")}`);
