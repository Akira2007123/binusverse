# Circular progress di loading kampus 3D

Layar loading di `/explore` menampilkan progres muat kampus sebagai lingkaran dengan persen di tengah. Sebelumnya progres berbentuk bar mendatar. Dibuat 22 Desember 2026, bagian dari F-01.

## Yang dilihat pengguna

1. Lingkaran oranye terisi searah jarum jam, mulai dari atas. Angka persen ada di tengahnya.
2. Di bawahnya ada tahap yang sedang berjalan, lalu tips kontrol yang berganti tiap 4 detik.
3. Cahaya putih tipis berputar sepanjang lingkaran, sebagai tanda kampus masih dimuat.
4. Setelah 100%, layar memudar selama 0,45 detik dan kampus tampil.

Kalau memuat lebih dari 15 detik, tips diganti pesan "Koneksi agak lambat" dan muncul pilihan melihat kampus tanpa 3D. Tautan "Kembali ke halaman utama" selalu ada.

Di HP yang dimiringkan (tinggi layar paling banyak 520 px), lingkaran pindah ke kiri dan teks ke kanan supaya semuanya muat.

## Dari mana angka persennya

| Rentang | Tahap | Teks di layar | Sumber angka |
| --- | --- | --- | --- |
| 0 sampai 30% | `engine` | Menyiapkan mesin 3D… | Perkiraan waktu, karena ukuran unduhan kode tidak diketahui. Angka mendekati 28,5% dan tidak melewatinya sebelum kode selesai. |
| 30 sampai 90% | `assets` | Memuat gedung dan ruangan… | Unduhan sebenarnya. `campus.glb` (sekitar 17 MB) dihitung per byte dengan bobot 75%, lightmap dan tekstur dihitung per file dengan bobot 25%. |
| 90 sampai 100% | `finishing` | Hampir siap… | Menunggu kampus benar-benar tergambar (frame kedua). |
| 100% | `done` | Selamat datang di kampus! | Kampus sudah tampil. |

Lingkaran bergerak halus menuju angka itu dan tidak pernah mundur. Karena gerakannya halus, "Hampir siap…" bisa muncul mulai 85%.

## File

| File | Isi |
| --- | --- |
| `src/components/explorer/CircularProgress.tsx` | Lingkarannya. Hanya menggambar dari angka yang diberikan dan tidak tahu soal loading, jadi bisa dipakai di tempat lain. |
| `src/components/explorer/LoadingScreen.tsx` | Layar loading: menghitung persen dan tahap, tips, pesan lambat, efek memudar. |
| `src/scene/LoadingTracker.tsx` | Melaporkan progres unduhan dan tanda kampus siap ke store. |
| `src/stores/explorerStore.ts` | Menyimpan `engineLoaded`, `assetProgress`, `glbProgress`, `sceneReady`. |
| `src/config/experience.ts` (`LOADING`) | Angka pengaturan: bagian tiap tahap, lama memudar, batas lambat, selang tips. |
| `src/content/explorer.ts` (`loading`) | Semua teks layar loading. |

## Memakai komponennya

```tsx
<CircularProgress
  value={progress} // 0 sampai 100
  label="Memuat kampus" // nama untuk pembaca layar
  status="Hampir siap…" // tahap, dibacakan setelah persen
  busy={progress < 100} // cahaya berputar
  className="h-44 w-44" // ukuran lingkaran
/>
```

Ukuran diatur lewat `className`. Tebal garis ikut membesar atau mengecil karena digambar dengan SVG. Ukuran angka di tengah tetap (`text-4xl`, atau `text-2xl` di HP miring), jadi sesuaikan juga kalau lingkarannya dibuat jauh lebih kecil.

## Mengubah tampilan

| Yang diubah | Tempatnya |
| --- | --- |
| Tebal garis | `strokeWidth` di `ring`, `CircularProgress.tsx`. Jaga `r + strokeWidth / 2` tidak lebih dari 60. |
| Warna isi | `stroke-orange-500` |
| Warna jalur | `stroke-white/15` |
| Kecepatan cahaya | `[animation-duration:1.8s]` |
| Ukuran lingkaran | `className` pada `<CircularProgress>` di `LoadingScreen.tsx` |
| Teks | `src/content/explorer.ts` |

## Keputusan teknis

- **SVG, tanpa library baru.** Lingkaran memakai `pathLength={100}`, jadi panjang garis sama dengan nilai persen dan keliling lingkaran tidak perlu dihitung.
- **Cahaya berputar ada di SVG terpisah.** Browser sibuk saat menyiapkan kampus, sehingga angka bisa berhenti sebentar. Animasi putar pada elemen sendiri bisa dijalankan GPU, jadi lebih tahan terhadap jeda itu.
- **Tanpa efek menyala (glow).** Bar lama memakai bayangan oranye. Bayangan pada garis yang berubah tiap frame harus digambar ulang terus.

## Aksesibilitas

- `role="progressbar"` dengan `aria-valuenow` dan `aria-valuetext`, misalnya "43% · Memuat gedung dan ruangan…".
- Perubahan tahap dibacakan pembaca layar lewat `aria-live="polite"`.
- Cahaya berputar disembunyikan bila pengguna mengaktifkan pengurangan gerak (`prefers-reduced-motion`). Lingkaran dan angkanya tetap berjalan.

## Batasan

- Tahap 0 sampai 30% adalah perkiraan, bukan ukuran unduhan.
- Di antara unduhan selesai dan kampus tampil, angka bisa diam beberapa saat, terutama di perangkat tanpa kartu grafis.
