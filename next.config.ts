import type { NextConfig } from "next";

/**
 * Header keamanan dasar. Situs tidak memakai kamera, mikrofon, lokasi, atau
 * pembayaran, dan tidak perlu ditampilkan di dalam iframe situs lain.
 */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // Model dan lightmap kampus selalu diminta dengan ?v=<versi bake>
        // (src/scene/baked/manifest.ts), jadi aman disimpan lama di browser:
        // kunjungan berikutnya tidak mengunduh ulang ~20 MB atau bertanya ke server.
        source: "/models/campus/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Karakter Ariya, versinya dari isi file (scripts/avatar/pack.mjs).
        source: "/models/ariya/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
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
