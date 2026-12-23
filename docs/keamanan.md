# Pengamanan website

Kondisi per 23 Desember 2026. Semua halaman BINUSVERSE statis: belum ada login, database, API, maupun data pengunjung yang dikirim ke server. Yang tersimpan hanya pilihan tampilan (tema, kualitas grafis) di browser pengunjung sendiri.

## Yang sudah terpasang

| Pengamanan | Isi | Tempat |
| --- | --- | --- |
| Content Security Policy | Browser hanya memuat skrip, gambar, font, dan data dari situs ini sendiri. Atribut seperti `onerror` tidak dijalankan | `next.config.ts` |
| Header lain | Anti-iframe, nosniff, referrer, izin kamera/mikrofon/lokasi/pembayaran ditutup, situs lain tidak bisa memegang jendela atau menempelkan foto langsung (COOP, CORP). HTTPS wajib (HSTS) dari Vercel | `next.config.ts` |
| Endpoint gambar | `/_next/image` hanya mengolah foto di `public/images` | `next.config.ts` |
| Validasi input | Parameter URL `/explore` (`pos`, `cam`, `denah`), isi localStorage, dan kotak pencarian jurusan | `src/lib/validate.ts` dan pemakainya |
| Cek otomatis | File rahasia, kunci, dan `NEXT_PUBLIC_*` yang berisi rahasia; header pada hasil build; celah di paket npm | `scripts/cek-keamanan.mjs`, `.github/workflows/ci.yml` |

Cek sendiri: `npm run security -- https://binusverse-ariya.vercel.app`

## Batas yang perlu diketahui

- CSP masih memakai `'unsafe-inline'` untuk skrip. Next.js menaruh data halaman statis sebagai skrip inline, dan cara menghapusnya (nonce) mewajibkan setiap halaman dirender di server per kunjungan, jadi lebih lambat dan tidak bisa disimpan di CDN. Risikonya kecil selama tidak ada teks dari pengunjung yang ditampilkan. Tinjau lagi kalau situs mulai menampilkan isi kiriman pengguna.
- Domain luar (analytics, penyimpanan model, video) akan ditolak browser sampai ditambahkan ke `CSP` di `next.config.ts` dan ke daftar yang sama di `scripts/cek-keamanan.mjs`. Toolbar komentar Vercel di alamat preview ikut ditolak.
- Semua berkas di `public/` dan isi repo ini bisa diunduh siapa saja. Header di atas tidak menyembunyikannya.
- Cek rahasia hanya membaca isi file sekarang, bukan riwayat Git. Kunci yang pernah ter-commit harus dicabut dan diganti, bukan sekadar dihapus. Secret scanning dan push protection GitHub juga aktif di repo ini.
- Tidak ada pembatasan jumlah permintaan (rate limit) karena belum ada API.

## Wajib saat backend (F-17) dibuat

1. Setiap Route Handler memvalidasi isi, parameter, dan ukuran permintaan dengan Zod sebelum menyentuh database.
2. Rate limit untuk semua endpoint publik, terutama yang menulis data. Penghitungnya disimpan di luar proses, sebab memori fungsi Vercel tidak dipakai bersama.
3. `DATABASE_URL` dan rahasia lain hanya di Environment Variables Vercel, dibaca dari modul `server-only`, tidak pernah berawalan `NEXT_PUBLIC_`.
4. Akun database memakai hak seperlunya, bukan root.
5. Pesan galat ke pengunjung umum saja; rinciannya hanya di log server, tanpa data pribadi.
6. Sesi pengunjung anonim dan tidak berisi nama, NIM, email, atau alamat IP.
