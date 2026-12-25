# binusverse
A 3D virtual tour of BINUS Alam Sutera campus for prospective students. Explore in first person, teleport between campus spots, and try a simulated WiFi attendance check-in. Built with Next.js, React Three Fiber, and Blender.

> Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D bersifat konseptual, bukan denah resmi.

## Menjalankan

Butuh Node.js 22.12, atau 24 ke atas.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Database tidak wajib untuk menjalankan situs; cara memasangnya ada di [docs/database.md](docs/database.md).

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server development, hanya untuk komputer ini. Untuk mencobanya dari HP di WiFi yang sama: `npm run dev -- -H <alamat IPv4 laptop>` (lihat `ipconfig`), lalu buka `http://<alamat itu>:3000` di HP dan di laptop |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build |
| `npm run db:setup` | Menyambungkan Supabase: tabel, isi, akun database, dan file env |
| `npm run db:migrate` | Membuat atau memperbarui tabel database |
| `npm run db:seed` | Mengisi database dari `src/content/` |
| `npm run db:backup` | Menyimpan cadangan data pendaftar dan admin ke satu file yang terkunci kata sandi |
| `npm run db:restore` | Memulihkan yang hilang dari cadangan, lihat [docs/database.md](docs/database.md#backup-dan-pemulihan) |
| `npm run admin -- <perintah>` | Akun admin dan layanan akun, lihat [docs/akun.md](docs/akun.md) |
| `npm test` | Tes tanpa database |
| `npm run test:api` | Tes API dengan PostgreSQL di komputer sendiri |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript (strict) |
| `npm run security` | Cek rahasia yang ikut di-commit; tambah alamat situs untuk mengecek header keamanannya |

## Struktur folder

Lihat [docs/struktur-folder.md](docs/struktur-folder.md). Pengamanan situs: [docs/keamanan.md](docs/keamanan.md).

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, PostgreSQL (Supabase) dengan Prisma 7, Python 3.13 dengan Argon2id untuk kata sandi admin dan pengunjung. Kampus 3D: Three.js, React Three Fiber, dan Drei. State di browser: Zustand.
