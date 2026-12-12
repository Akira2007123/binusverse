// Langkah 1: ekspor kampus dari kode ke GLB datar untuk Blender.
// Pakai: (jalankan `npm run dev` dulu) node scripts/bake/export.mjs [url] [keluaran]
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const url = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "scripts/bake/build/campus-src.glb";
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on("pageerror", (e) => console.error("pageerror", e));
await page.addInitScript(() => localStorage.setItem("bv-quality", "low"));
await page.goto(`${url}/explore?bake=export&live=1`, { timeout: 180000 });
await page.waitForFunction(
  () => window.__bakeExport && window.__bakeExport.status !== "running",
  null,
  { timeout: 600000, polling: 1000 },
);
const res = await page.evaluate(() => window.__bakeExport);
await browser.close();
if (res.status !== "done") throw new Error(res.error);
const buf = Buffer.from(res.base64, "base64");
writeFileSync(out, buf);
console.log(`GLB ${(buf.length / 1e6).toFixed(1)} MB -> ${out}`);
