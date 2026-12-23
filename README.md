# binusverse
A 3D virtual tour of BINUS Alam Sutera campus for prospective students. Explore in first person, join a guided tour, and try a simulated WiFi attendance check-in. Built with Next.js, React Three Fiber, and Blender.

> Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D bersifat konseptual, bukan denah resmi.

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server development |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript (strict) |
| `npm run security` | Cek rahasia yang ikut di-commit; tambah alamat situs untuk mengecek header keamanannya |

## Struktur folder

Lihat [docs/struktur-folder.md](docs/struktur-folder.md). Pengamanan situs: [docs/keamanan.md](docs/keamanan.md).

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4. Three.js, React Three Fiber, Drei, dan Zustand menyusul sesuai Development Checklist.
