# Struktur folder

Kode dikelompokkan menurut bagian pengalaman di dokumen requirement MVP. Kode ID (F-xx) merujuk ke requirement fungsional.

| Folder | Isi | Requirement |
| --- | --- | --- |
| `src/app/` | Route Next.js: landing page (`/`, dan `/en` dalam bahasa Inggris) dan halaman Campus Explorer | F-01, F-02 |
| `src/app/api/v1/` | Endpoint API, lihat [database.md](database.md) | F-17 |
| `src/app/(akun)/`, `src/app/privasi/` | Daftar, masuk, lupa kata sandi, akun pengunjung, dan pemberitahuan privasi, lihat [akun.md](akun.md) | |
| `src/app/admin/` | Halaman login, data pengunjung, chat Support, dan pertanyaan ke Ariya untuk admin, bisa menjadi website tersendiri, lihat [akun.md](akun.md) | |
| `src/server/` | Kode yang hanya jalan di server: koneksi database, validasi, batas permintaan, sesi anonim dan admin | F-17 |
| `api/`, `auth_service/` | Layanan akun dalam Python. `api/` hanya pintu masuk untuk Vercel | |
| `ai-service/` | Asisten kampus: pengumpul sumber resmi BINUS, dalam Python dan dengan paketnya sendiri, lihat [asisten-kampus.md](asisten-kampus.md) | |
| `src/components/landing/` | Landing page. `LandingPage.tsx` menyusun halamannya, isi tiap bagian ada di `sections/` | F-01 |
| `src/components/guide/` | Panel Ariya: menu pertanyaan, pertanyaan yang diketik, dan Live Agent | F-18, F-19 |
| `src/components/account/`, `src/components/admin/` | Formulir akun pengunjung dan isi halaman admin | |
| `src/components/explorer/` | Halaman Campus Explorer di luar kanvas 3D: layar loading, nama zona, menu Teleport, pilihan kualitas grafis, dan halaman pengganti bila 3D tidak bisa dibuka | F-01, F-02, F-15, N-10 |
| `src/components/phone/` | HP di dalam game dengan simulasi BinusMaya dan absen | F-08 |
| `src/components/ui/` | Belum dipakai. Disiapkan untuk panel info dan ringkasan tur | F-07 sampai F-11 |
| `src/components/chat/` | Isi percakapan dan kotak tulis chat Support, dipakai di HP dalam game dan di `/admin/pesan`, lihat [akun.md](akun.md#chat-support) | |
| `src/components/controls/` | UI kontrol: joystick mobile, area geser kamera, tips kontrol | F-02 sampai F-04 |
| `src/scene/` | Kanvas 3D: cahaya, langit, efek pasca-proses, dan laporan progres loading | F-01, F-15 |
| `src/scene/campus/` | Isi kampus 3D: model gedung dari file Blender, denah area jalan, kotak tabrakan, titik Teleport | Week 2 |
| `src/scene/player/` | Kamera first-person, gerak WASD/joystick, lompat, collision | F-03 sampai F-05 |
| `src/scene/interactions/` | Belum dipakai. Disiapkan untuk hotspot info, checkpoint tur, dan zona WiFi | F-06 sampai F-08 |
| `src/stores/` | State Zustand: zona pemain, input kontrol, progres loading, kualitas grafis, Teleport, HP dan status absen, panel Ariya, chat Support | F-04, F-08, F-10, F-15, F-18 |
| `src/content/` | Semua teks yang tampil ke pengguna (nama zona, narasi tur, info fasilitas), dalam satu tempat supaya mudah diubah atau diterjemahkan. Teks bahasa Inggris untuk `/en` ada di `landing.en.ts`, `guide.en.ts`, dan yang namanya diakhiri `_EN` | F-06, F-07, F-14 |
| `src/config/` | Angka pengalaman: tinggi mata, FOV, kecepatan jalan, kualitas grafis, waktu loading | F-01, F-03, F-04, F-15 |
| `src/hooks/` | React hooks bersama, misalnya deteksi perangkat | F-01, F-15 |
| `src/lib/` | Utilitas tanpa tampilan, misalnya cek WebGL2 dan panggilan ke API | F-01, N-10 |
| `src/types/` | Belum dipakai. Tipe TypeScript bersama | |
| `prisma/` | Skema tabel (ERD v1.0), migrasi, data awal, hak akun database, serta cadangan dan pemulihannya | F-17 |
| `tests/` | Tes otomatis: `unit/` tanpa database, `api/` dengan PostgreSQL | N-09 |
| `public/models/campus/` | Model gedung kampus (`campus.glb`) dan manifest-nya, dibuat oleh `scripts/blend/` | N-03, F-15 |
| `scripts/blend/` | Skrip dari file Blender ke model website | Week 2 |
| `scripts/asisten/` | `npm run ai:setup`: memasang dan mencoba AI untuk Ariya, lihat [asisten-kampus.md](asisten-kampus.md) | |
| `public/images/landing/` | Foto kampus di landing page | F-01 |
| `public/images/facilities/` | Belum dipakai. Foto fasilitas milik tim | F-07 |
| `public/audio/` | Belum dipakai. Suara ambient dan efek UI | A-05 |

Folder yang masih kosong berisi `.gitkeep` supaya ikut tersimpan di Git. Hapus file itu begitu folder punya isi.
