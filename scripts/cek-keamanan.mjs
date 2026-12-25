/**
 * Cek keamanan yang jalan di CI dan bisa dipakai sendiri:
 *
 *   npm run security                                   cek isi repo
 *   npm run security -- https://alamat-situs           cek juga header situs itu
 *
 * Juga jalan sebelum setiap `git commit` (scripts/pasang-hook.mjs).
 *
 * Isi repo: mencari file rahasia, salinan data, kunci, dan kata sandi berpola umum yang
 * ikut di-commit, serta rahasia di variabel NEXT_PUBLIC_* (isinya terkirim ke
 * browser). Hanya isi file sekarang, bukan riwayat Git. Nilai yang ditemukan
 * tidak pernah dicetak, hanya nama file dan barisnya.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const SECRET_FILE =
  /(^|\/)(\.env(\.(?!example$)[^/]*)?|\.envrc|id_(rsa|dsa|ecdsa|ed25519)|[^/]+\.(pem|key|p12|pfx))$/i;
/** Salinan atau ekspor data pendaftar. SQL hanya boleh ada di prisma/ (migrasi dan hak akun). */
const DATA_FILE = /\.(cadangan(\..*)?|dump|backup|csv|tsv|sql\.gz)$|^(?!prisma\/).*\.sql$/i;
/** Semua isi public/ bisa dibuka siapa saja. SVG dan HTML tidak termasuk, karena bisa memuat skrip. */
const PUBLIC_FILE = /\.(jpe?g|png|webp|avif|ico|glb|json|woff2|mp3|ogg|gitkeep)$/i;
const BINARY = /\.(jpe?g|png|webp|avif|gif|ico|glb|bin|woff2?|ttf|mp3|ogg|mp4|pdf|blend)$/i;

/** Contoh di dokumentasi dan jendela Connect Supabase, bukan kata sandi sungguhan. */
const PLACEHOLDER =
  /^(password|pass|secret|token|kata-?sandi|x{3,}|\*+|\.{3}|<.*>|\[your-password\]|\$\{?.*\}?)$/i;

/** Pola dengan grup `value` dilewati bila isinya hanya contoh (PLACEHOLDER). */
const SECRETS = [
  ["kunci privat", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  [
    "alamat database berisi kata sandi",
    /\b(mysql|mariadb|postgres(ql)?|mongodb(\+srv)?|rediss?):\/\/[^\s:@/]*:(?<value>[^\s@/]+)@/,
  ],
  ["token GitHub", /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ["kunci AWS", /\b(AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["kunci Google", /\bAIza[0-9A-Za-z_-]{35}/],
  ["kunci API", /\bsk[-_](live|test|proj|ant|or)[-_][A-Za-z0-9_-]{16,}|\bsk-[A-Za-z0-9]{40,}/],
  ["kunci Cloudflare", /\bcf(k|ut|at)_[A-Za-z0-9_-]{30,}/],
  ["kunci Supabase", /\bsb_secret_[A-Za-z0-9_-]{16,}|\bsbp_[a-f0-9]{32,}/],
  ["token JWT", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["kunci verifikasi dua langkah", /\botpauth:\/\/\S*[?&]secret=[A-Z2-7]{16,}/i],
  [
    "sandi aplikasi Gmail",
    /(password|sandi( aplikasi)?( gmail)?)\W{0,3}[:=|]\W{0,3}[a-z]{4}([ \u00a0][a-z]{4}){3}(?![ \u00a0]?\w)/i,
  ],
  ["kata sandi database", /\bPASSWORD\s+'(?<value>[^']+)'/i],
  ["kata sandi database", /\bPGPASSWORD=["']?(?<value>[^\s"']+)/],
  ["kata sandi database", /\buser=[^\s,{]+\s(.*\s)?password=["']?(?<value>[^\s"']+)/i],
  ["token layanan", /\b(vercel_blob_rw_|npm_|hf_)[A-Za-z0-9_]{24,}|\bxox[abpr]-[A-Za-z0-9-]{10,}/],
  [
    "kata sandi atau token tertulis langsung",
    /(password|passwd|secret|token|api_?key)["']?\s*[:=]\s*(["'`])(?<value>[^"'`\s]{8,})\2/i,
  ],
  [
    "kata sandi atau token tertulis langsung",
    /^\s*(export\s+)?[A-Z0-9_]*(PASSWORD|SECRET|TOKEN|API_KEY)[A-Z0-9_]*\s*[:=]\s*(?<value>[^\s"'`]{8,})\s*$/,
  ],
];
const PUBLIC_SECRET =
  /\bNEXT_PUBLIC_[A-Z0-9_]*(SECRET|TOKEN|PASS|PRIVATE|DATABASE|DB_|CREDENTIAL|SERVICE_ROLE)/;

/** CSP pada hasil build. Mengubahnya di next.config.ts berarti mengubah daftar ini juga. */
const CSP = {
  "default-src": "'self'",
  "script-src": "'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "script-src-attr": "'none'",
  "style-src": "'self' 'unsafe-inline'",
  "img-src": "'self' data: blob:",
  "connect-src": "'self' blob:",
  "worker-src": "'self' blob:",
  "frame-src": "'none'",
  "object-src": "'none'",
  "base-uri": "'none'",
  "form-action": "'self'",
  "frame-ancestors": "'self'",
};
const HEADERS = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
};

function checkRepo() {
  const problems = [];
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 2 ** 28 });
  const files = git("ls-files", "-z").split("\0").filter(Boolean);
  // Yang masuk commit adalah isi yang sudah di-`git add`, bukan isi file di foldernya.
  const changed = new Set(git("diff", "--name-only", "-z").split("\0"));
  for (const file of files) {
    if (SECRET_FILE.test(file)) problems.push(`${file}: file rahasia tidak boleh di-commit`);
    if (DATA_FILE.test(file)) problems.push(`${file}: salinan data tidak boleh di-commit`);
    if (file.startsWith("public/") && !PUBLIC_FILE.test(file)) {
      problems.push(`${file}: jenis file ini tidak boleh ada di public/`);
    }
    if (BINARY.test(file)) continue;
    (changed.has(file) ? git("show", `:${file}`) : readFileSync(file, "utf8"))
      .split("\n")
      .forEach((line, i) => {
        for (const [name, pattern] of SECRETS) {
          const found = [...line.matchAll(new RegExp(pattern, `${pattern.flags}g`))];
          if (found.some(({ groups }) => !PLACEHOLDER.test(groups?.value ?? ""))) {
            problems.push(`${file}:${i + 1}: ${name}`);
          }
        }
        if (!file.endsWith(".md") && PUBLIC_SECRET.test(line)) {
          problems.push(`${file}:${i + 1}: rahasia di variabel NEXT_PUBLIC_*`);
        }
      });
  }
  console.log(`Isi repo: ${files.length} file dicek`);
  return problems;
}

/** Server yang baru dinyalakan (CI) butuh beberapa saat sampai menjawab. */
async function get(url, tries = 20) {
  try {
    return await fetch(url);
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((done) => setTimeout(done, 500));
    return get(url, tries - 1);
  }
}

async function checkSite(site) {
  const problems = [];
  for (const path of ["/", "/explore", "/halaman-yang-tidak-ada"]) {
    const { headers } = await get(new URL(path, site));
    for (const [name, value] of Object.entries(HEADERS)) {
      if (headers.get(name) !== value) problems.push(`${path}: header ${name} salah`);
    }
    const csp = new Map(
      (headers.get("content-security-policy") ?? "")
        .split(";")
        .map((part) => part.trim().split(/\s+/))
        .map(([name, ...sources]) => [name, sources.join(" ")]),
    );
    for (const [name, value] of Object.entries(CSP)) {
      if (csp.get(name) !== value) problems.push(`${path}: CSP ${name} bukan ${value}`);
    }
    if (headers.has("x-powered-by")) problems.push(`${path}: header x-powered-by masih ada`);
  }
  // Kode asli tidak boleh bisa disusun lagi dari situsnya.
  const html = await (await get(new URL("/", site))).text();
  const script = /\/_next\/static\/[^"\s]+?\.js/.exec(html)?.[0];
  if (!script) problems.push("/: skripnya tidak ditemukan");
  else {
    const map = await get(new URL(`${script}.map`, site));
    const code = await (await get(new URL(script, site))).text();
    if (map.ok || code.includes("sourceMappingURL")) problems.push("source map ikut terbuka");
  }
  // Gambar sungguhan, tetapi di luar public/images: harus ditolak localPatterns.
  const image = await get(new URL("/_next/image?url=%2Ffavicon.ico&w=640&q=75", site));
  if (image.status !== 400) problems.push("/_next/image: alamat di luar /images masih dilayani");
  console.log(`Situs: header dan endpoint gambar ${site} dicek`);
  return problems;
}

function report(problems) {
  for (const problem of problems) console.error(`GAGAL  ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
  return problems.length;
}

// Hasil repo dicetak dulu, supaya tetap terbaca kalau situsnya tidak bisa dibuka.
if (report(checkRepo()) > 0) {
  console.error("\nPerbaiki filenya, lalu jalankan `git add` lagi sebelum commit.");
}
const site = process.argv[2];
if (site) report(await checkSite(site));
if (!process.exitCode) console.log("Lulus, tidak ada masalah.");
