# Circular progress di loading kampus 3D

Layar loading di `/explore` menampilkan progres muat kampus sebagai lingkaran dengan persen di tengah. Sebelumnya progres berbentuk bar mendatar. Dibuat 22 Desember 2026, bagian dari F-01.

## Yang dilihat pengguna

1. Nama BINUSVERSE diketik huruf demi huruf dengan kursor oranye. BINUS berwarna putih, VERSE oranye.
2. Setelah nama selesai diketik, kursor hilang dan deskripsi (tips) memudar masuk. Deskripsi berganti tiap 7 detik.
3. Lingkaran oranye terisi searah jarum jam sejak awal, mulai dari atas. Angka persen ada di tengahnya dan tahap yang sedang berjalan ada di bawahnya.
4. Cahaya putih tipis berputar sepanjang lingkaran, sebagai tanda kampus masih dimuat.
5. Setelah 100%, layar memudar selama 0,45 detik dan kampus tampil. Efek ketik dan deskripsi tidak menahan kampus: kalau muatnya cepat, layar langsung memudar.

Kalau memuat lebih dari 15 detik, pada pergantian berikutnya muncul pesan "Koneksi agak lambat" dan pilihan melihat kampus tanpa 3D. Setelah 7 detik pesannya bergantian lagi dengan tips. Tautan "Kembali ke halaman utama" selalu ada.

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
| `src/components/explorer/LoadingScreen.tsx` | Layar loading: menghitung persen dan tahap, efek ketik, deskripsi bergilir, pesan lambat, efek memudar. |
| `src/scene/LoadingTracker.tsx` | Melaporkan progres unduhan dan tanda kampus siap ke store. |
| `src/stores/explorerStore.ts` | Menyimpan `engineLoaded`, `assetProgress`, `glbProgress`, `sceneReady`. |
| `src/config/experience.ts` (`LOADING`) | Angka pengaturan: bagian tiap tahap, kecepatan ketik, lama tiap deskripsi, lama memudar, batas lambat. |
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
| Warna VERSE | `text-orange-400` di `brandPart`, `LoadingScreen.tsx` |
| Kecepatan ketik | `LOADING.typeEveryMs` (120 ms per huruf) |
| Jeda sebelum deskripsi pertama | `LOADING.tipDelayMs` (300 ms) |
| Lama tiap deskripsi | `LOADING.tipEveryMs` (7000 ms) |
| Isi deskripsi dan teks lain | `src/content/explorer.ts`, bagian `loading` |

## Keputusan teknis

- **SVG, tanpa library baru.** Lingkaran memakai `pathLength={100}`, jadi panjang garis sama dengan nilai persen dan keliling lingkaran tidak perlu dihitung.
- **Cahaya berputar ada di SVG terpisah.** Browser sibuk saat menyiapkan kampus, sehingga angka bisa berhenti sebentar. Animasi putar pada elemen sendiri bisa dijalankan GPU, jadi lebih tahan terhadap jeda itu.
- **Waktu ketik dihitung dari huruf sebelumnya.** Kalau browser tersendat, ketikan melambat dan tidak ada huruf yang terlewat. Deskripsi memakai cara yang sama, jadi tiap deskripsi tampil penuh 7 detik.
- **Huruf yang belum diketik tetap memakan tempat.** Tulisan muncul di posisi akhirnya dan tidak bergeser saat diketik.
- **Tanpa efek menyala (glow).** Bar lama memakai bayangan oranye. Bayangan pada garis yang berubah tiap frame harus digambar ulang terus.

## Aksesibilitas

- `role="progressbar"` dengan `aria-valuenow` dan `aria-valuetext`, misalnya "43% · Memuat gedung dan ruangan…".
- Perubahan tahap dibacakan pembaca layar lewat `aria-live="polite"`.
- Pembaca layar membaca BINUSVERSE sekali secara utuh, bukan per huruf.
- Dengan pengurangan gerak, nama dan deskripsi langsung tampil tanpa efek ketik.
- Cahaya berputar disembunyikan bila pengguna mengaktifkan pengurangan gerak (`prefers-reduced-motion`). Lingkaran dan angkanya tetap berjalan.

## Batasan

- Tahap 0 sampai 30% adalah perkiraan, bukan ukuran unduhan.
- Di antara unduhan selesai dan kampus tampil, angka bisa diam beberapa saat, terutama di perangkat tanpa kartu grafis.
- Pada saat yang sama, pergantian deskripsi juga bisa terlambat dari 7 detik.
