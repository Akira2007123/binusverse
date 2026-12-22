# Struktur folder

Kode dikelompokkan menurut bagian pengalaman di dokumen requirement MVP. Kode ID (F-xx) merujuk ke requirement fungsional.

| Folder | Isi | Requirement |
| --- | --- | --- |
| `src/app/` | Route Next.js: landing page (`/`) dan halaman Campus Explorer | F-01, F-02 |
| `src/components/landing/` | Bagian-bagian landing page | F-01 |
| `src/components/ui/` | UI 2D di atas scene: HUD nama zona, minimap, panel info, layar absen, menu pengaturan, ringkasan tur | F-07 sampai F-11 |
| `src/components/controls/` | UI kontrol: joystick mobile, area geser kamera, tips kontrol | F-02, F-03 |
| `src/scene/campus/` | Isi kampus 3D: model gedung dari file Blender, denah area jalan, kotak tabrakan, titik Teleport | Week 2 |
| `src/scene/player/` | Kamera first-person, gerak WASD/joystick, point-to-move, collision | F-03 sampai F-05 |
| `src/scene/guide/` | Karakter 3D Ariya, titik tur, panah penunjuk jalan ke titik berikutnya | F-06 |
| `src/components/guide/` | Panduan Ariya (menu), kartu ucapan Ariya, bar tur | F-06, F-11, F-18 |
| `src/scene/interactions/` | Hotspot info, trigger zona WiFi | F-07, F-08 |
| `src/stores/` | State Zustand: posisi dan zona pemain, progres tur, status absen, pengaturan | F-06, F-08, F-10 |
| `src/content/` | Semua teks yang tampil ke pengguna (nama zona, narasi tur, info fasilitas), dalam satu tempat supaya mudah diubah atau diterjemahkan | F-06, F-07, F-14 |
| `src/config/` | Angka pengalaman: tinggi mata, FOV, kecepatan jalan, radius checkpoint | F-03, F-04, F-06 |
| `src/hooks/` | React hooks bersama, misalnya deteksi perangkat | F-01, F-15 |
| `src/lib/` | Utilitas tanpa React, misalnya cek WebGL2 | F-01, N-10 |
| `src/types/` | Tipe TypeScript bersama | |
| `public/models/campus/` | Model gedung kampus (`campus.glb`) dan manifest-nya, dibuat oleh `scripts/blend/` | N-03, F-15 |
| `scripts/blend/` | Skrip dari file Blender ke model website | Week 2 |
| `public/models/ariya/` | Karakter Ariya (`ariya.glb`) dan manifest-nya, dibuat oleh `scripts/avatar/` | F-06 |
| `scripts/avatar/` | Skrip pembuat karakter Ariya di Blender | F-06 |
| `public/images/facilities/` | Foto fasilitas milik tim | F-07 |
| `public/audio/` | Suara ambient dan efek UI | A-05 |

Folder yang masih kosong berisi `.gitkeep` supaya ikut tersimpan di Git. Hapus file itu begitu folder punya isi.
