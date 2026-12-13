# Pipeline bake kampus 3D (Blender)

Kampus di `/explore` memakai **cahaya hasil bake**: Blender (Cycles) menghitung
cahaya matahari, langit, lampu plafon, dan pantulan antar permukaan (global
illumination), lalu hasilnya disimpan sebagai lightmap. Di browser cahaya itu
tinggal ditempel, jadi tampilan realistis tetapi tetap ringan (Low di HP tidak
perlu bayangan real-time).

Sumber bentuk gedung tetap kode di `src/scene/campus/` (layout, ruangan,
perabot). Setelah mengubah bentuk/perabot, jalankan ulang pipeline ini.

## Langkah

1. Siapkan Blender sebagai modul Python (sekali saja, butuh Python 3.13):

   ```bash
   pip install bpy==5.3.1
   ```

2. Jalankan `npm run dev`, lalu ekspor kampus dari kode ke GLB:

   ```bash
   node scripts/bake/export.mjs http://localhost:3000 scripts/bake/build/campus-src.glb
   ```

   Ini membuka `/explore?bake=export` di Chromium (Playwright) dan menyimpan
   semua mesh dalam koordinat dunia, dikelompokkan per zona bake
   (`src/scene/bake/zones.ts`) dan per material.

3. Bake di Blender (sekitar 30-45 menit di CPU 4 inti untuk kualitas final):

   ```bash
   python3 -I scripts/bake/bake_campus.py scripts/bake/build/campus-src.glb scripts/bake/build --samples 64
   ```

   Uji cepat: tambahkan `--samples 16 --res-scale 0.25` (sekitar 3 menit), atau
   `--zones kelas` untuk satu zona saja.

   Kalau hanya benda kecil atau satu-dua zona yang berubah, pakai lagi lightmap
   bake sebelumnya (UV kedua selalu sama untuk geometri yang sama):
   `--reuse-lightmaps <folder bake lama> --rebake lift,koridor` (sekitar 5-12
   menit, bukan 45). Tanpa `--rebake` hanya cahaya per vertex yang dihitung ulang.

   - Permukaan besar (lantai, dinding, plafon) mendapat UV kedua dan lightmap
     per zona (`lm/<zona>-<ukuran>.webp`, 8-bit sRGB, rentang 0..4).
   - Benda kecil (kursi, buku, kaki meja, semak) dan benda tipis (poster, TV,
     pita dinding, plint, garis lantai, kusen kaca) mendapat cahaya per vertex.
   - Benda panjang yang belang di lightmap (duct, pipa, balok plafon, ubin
     lepas, panel meja cincin) diberi `userData={VLIGHT}` pada materialnya
     supaya selalu memakai cahaya per vertex.
   - Benda tipis yang jumlahnya ribuan (tirai dan helai tanaman gantung)
     memakai `userData={VLIGHT_FLAT}`: cahaya per vertex tanpa pembagian sisi,
     supaya GLB tidak membengkak.
   - Kaca dan lampu tidak di-bake (FX).
   - Zona bake ada di `src/scene/bake/zones.ts` (urutan penting: zona yang
     dicek lebih dulu menang). Benda lebih dari 40 m masuk zona `luar`,
     kecuali seluruhnya di dalam satu area (lantai dan plafon koridor utama
     yang 46 m). Sebelum bake, bandingkan ekspor lama dan baru per zona
     dengan `python3 -I scripts/bake/zone_diff.py <lama.glb> <baru.glb>`:
     zona yang geometri atau daftar materialnya berubah wajib ikut
     `--rebake`, kalau tidak lightmap lama jatuh di tempat yang salah.
     Ukuran atlas per zona ada di `ATLAS`
     (`bake_campus.py`); zona baru juga butuh probe pantulan di
     `BakedCampus.tsx` (`PROBES`).
   - Denoise memakai OpenImageDenoise yang ikut dalam paket bpy.

4. Salin hasil ke `public/models/campus` (GLB dikompres meshopt):

   ```bash
   node scripts/bake/pack.mjs scripts/bake/build
   ```

   Sebelum dikompres, `smooth_props.py` menghaluskan cahaya per vertex (titik
   yang terjepit benda lain dan sisa noise), lalu UV pertama dibuang dari benda
   kecil yang tidak bertekstur supaya unduhan di HP lebih kecil.

## Tekstur HD

`public/textures/<jenis>/{albedo,rough,normal}-{1024,512}.webp` dibuat oleh
Blender dari pola prosedural yang berulang tanpa sambungan (tanpa unduhan,
bebas lisensi):

```bash
python3 -I scripts/bake/make_textures.py public/textures
```

Daun semak (`foliage`) dilukis daun per daun dengan numpy (pola Voronoi
Blender terlihat seperti batu). Teksturnya abu-abu; warna tiap rumpun datang
dari material, jadi warna di `layout.ts` sengaja terang (rata-rata tekstur
sekitar 0.36 linear).

## Menyetel cahaya

Konstanta di atas `bake_campus.py`: `LAMP_WHITE` (terang lampu plafon pada
`emissiveIntensity` 1.6 = `LAMP_BASE`; lampu dengan intensitas lebih tinggi,
misalnya downlight kecil, ikut lebih terang secara sebanding),
`SUN_STRENGTH`, `SKY_STRENGTH`, `SKY_COLOR`, dan arah matahari
`SUN_POS_THREE` (sama dengan `directionalLight` di `CampusScene.tsx`).

Versi lama dengan cahaya real-time masih bisa dibuka lewat `/explore?live=1`.
