# Dari file Blender ke kampus 3D

Kampus di `/explore` diambil langsung dari file Blender. Sumber yang sekarang:
`denah-baru-dari-awal.blend` (22 Desember 2026), koleksi
**Gedung tertinggi sesuai foto**. File `.blend` tidak disimpan di repo ini.

## Mengganti atau memperbarui model

1. Siapkan Blender sebagai modul Python (sekali saja, butuh Python 3.13):

   ```bash
   pip install bpy==5.3.1
   ```

2. Ekspor gedung dan kotak tabrakannya:

   ```bash
   python3 -I scripts/blend/export_blend.py <file.blend> scripts/blend/build
   ```

   Hanya objek yang terlihat yang ikut. Koleksi yang disembunyikan di Blender
   (tanaman rambat, versi lama) dilewati. Koleksi lain: `--collection "Nama"`.

3. Pasang ke website:

   ```bash
   node scripts/blend/pack.mjs scripts/blend/build
   ```

   Ini menulis `public/models/campus/` (GLB terkompres dan manifest) dan
   `src/scene/campus/colliders.json` (dinding yang tidak bisa ditembus).

4. Kalau ada gedung yang pindah, sesuaikan nama area, titik mulai, dan titik
   Teleport di `src/scene/campus/layout.ts`.

## Yang perlu diketahui

- Koordinat: X Blender = x website, Y Blender (utara) = -z, Z Blender = y. Titik
  nol sama, yaitu tengah pintu masuk lobi utama.
- Warna diambil dari Principled BSDF. Tekstur gambar belum didukung.
- Cahaya dan bayangan dihitung di browser (`CampusScene.tsx`), jadi tidak ada
  langkah bake. Bayangan gedung digambar sekali saat kampus dimuat.
- Kotak tabrakan mengikuti sumbu X/Y. Bagian miring diberi tahu saat ekspor.
