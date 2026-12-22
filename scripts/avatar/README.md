# Karakter 3D Ariya

Membuat `public/models/ariya/ariya.glb` (sekitar 250 KB): badan, baju, sepatu, 54 tulang, dan tiga
gerakan (`Idle`, `Wave`, `Talk`). Dipakai oleh `src/scene/guide/AriyaCharacter.tsx`.

## Langkah

1. Ambil data MakeHuman (sekitar 260 MB, tidak disimpan di repo) ke folder baru di luar repo:

   ```bash
   mkdir -p /tmp/mh && cd /tmp/mh && npm pack makehuman-data@0.0.2 && mkdir x && tar xzf *.tgz -C x
   ```

2. Bangun karakter dengan Blender sebagai modul Python (`pip install bpy pillow`, Python 3.13):

   ```bash
   cd /tmp && python3 -I <repo>/scripts/avatar/build_ariya.py /tmp/mh/x/package /tmp/ariya/ariya-src.glb --render /tmp/ariya/r
   ```

   `--render` opsional: menyimpan gambar tiap pose untuk diperiksa.

3. Kompres dan pasang ke situs, dari folder repo:

   ```bash
   node scripts/avatar/pack.mjs /tmp/ariya/ariya-src.glb
   ```

## Mengubah bentuk

Semua ukuran dan warna ada di `ariya.json`:

- `tinggi_m`, `warna`: tinggi badan dan warna kulit, kaus, celana, sepatu.
- `makro`: proporsi umum. Nilainya netral sampai foto ari dipakai.
- `target`: bentuk rinci MakeHuman, misalnya `"nose/nose-width-incr": 0.3`. Daftar namanya ada di
  `src/json/targets/target-list.json` pada data MakeHuman.
- `kepala`: `"manekin"` = kepala polos tanpa wajah. Nilai lain memakai kepala MakeHuman.

Gerakan ditulis di fungsi `stand`, `wave`, dan `talk` di `build_ariya.py`.

## Lisensi

Mesh dasar, target, rangka, baju `male_casualsuit06`, dan sepatu `shoes02` adalah aset inti MakeHuman.
Tim MakeHuman melepas aset inti dengan lisensi CC0 sejak 2020
(<https://static.makehumancommunity.org/about/license.html>), jadi boleh dipakai tanpa atribusi. Berkas
di paket npm masih bertuliskan AGPL karena dibuat pada 2016. Jangan memakai aset kiriman pengguna di
paket itu (misalnya `glasses`, CC BY 3.0) tanpa mencantumkan atribusinya. Logo di tekstur kaus asli
tidak dipakai: warnanya dibuat ulang dari peta bayangan.
