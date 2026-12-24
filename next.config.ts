import type { NextConfig } from "next";
import { ADMIN_SITE } from "./src/lib/siteMode";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content Security Policy: browser hanya boleh memuat skrip, gambar, font, dan
 * data dari situs ini sendiri. Semua aset memang dari sini (font ikut di-build),
 * jadi domain luar baru ditambahkan di sini kalau benar-benar dipakai.
 *
 * - 'unsafe-inline' (script): halaman dibuat statis saat build, dan Next.js
 *   menaruh datanya sebagai skrip inline. Nonce mewajibkan setiap halaman
 *   dirender ulang di server per kunjungan. Lihat docs/keamanan.md.
 * - script-src-attr 'none': atribut seperti onerror="..." tidak pernah jalan, dan
 *   itulah jalur XSS yang paling umum.
 * - 'unsafe-inline' (style): atribut style dari React (posisi, animasi).
 * - 'wasm-unsafe-eval': pembuka kompresi model 3D (meshopt) memakai WebAssembly.
 * - blob: gambar dan worker yang dibuat Three.js saat membuka isi file .glb.
 * - 'unsafe-eval' dan ws: hanya untuk `npm run dev`.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  `connect-src 'self' blob:${isDev ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/**
 * Header keamanan. Situs tidak memakai kamera, mikrofon, lokasi, atau
 * pembayaran, dan tidak perlu ditampilkan di dalam iframe situs lain. HSTS
 * (wajib HTTPS) sudah dipasang Vercel.
 */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Situs lain tidak bisa memegang jendela ini atau menempelkan fotonya langsung.
  // Berkas publik tetap bisa diunduh siapa saja, jadi ini bukan penjaga rahasia.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  images: {
    // /_next/image satu-satunya endpoint yang bekerja per permintaan. Hanya foto
    // di public/images yang boleh diolah, bukan sembarang alamat di situs ini.
    localPatterns: [{ pathname: "/images/**", search: "" }],
  },
  headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // Model kampus selalu diminta dengan ?v=<sidik isi file>
        // (src/scene/campus/model.ts), jadi aman disimpan lama di browser:
        // kunjungan berikutnya tidak mengunduh ulang atau bertanya ke server.
        source: "/models/campus/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  redirects() {
    if (!ADMIN_SITE) return [];
    // Website admin hanya berisi /admin dan layanannya. Yang lain, termasuk model 3D dan API
    // pengunjung, dialihkan sebelum sempat dilayani.
    const own = "admin(?:/|$)|api/admin/|_next/|favicon\\.ico$";
    return [{ source: `/((?!${own}).*)`, destination: "/admin", permanent: false }];
  },
  rewrites() {
    // Di Vercel alamat ini langsung dijalankan dari file Python di api/.
    // Di komputer sendiri layanannya dinyalakan dengan `npm run admin -- server`.
    if (process.env.VERCEL) return [];
    return ["/api/admin/:path*", "/api/account/:path*"].map((source) => ({
      source,
      destination: `http://127.0.0.1:8001${source}`,
    }));
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
