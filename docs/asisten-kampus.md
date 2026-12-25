# Asisten kampus

Ariya menjawab pertanyaan yang diketik pengunjung di panelnya, dengan sumbernya. Status 25 Desember 2026:

- **Di website:** kolom ketik di panel Ariya, jawaban AI dari isi menu Ariya yang sudah terbit, dan pilihan Live Agent. AI-nya menyala setelah kuncinya [dipasang](#memasang-ai).
- **Belum di website:** isi halaman resmi BINUS. Programnya sudah mengumpulkan drafnya di komputermu, tetapi AI belum memakainya. Itu menunggu penyimpanan di database dan halaman persetujuan di website admin.

## Tanya Ariya di website

Panelnya ada di halaman utama dan di kampus 3D. Kolom ketik hanya untuk yang sudah login, jadi hanya tampil kalau akun aktif (`NEXT_PUBLIC_ACCOUNTS`).

Urutan menjawabnya (`src/server/assistant/answer.ts`):

1. **Teks tetap.** Salam dijawab dengan sapaan, dan kalimat yang jelas tentang menyakiti diri atau disakiti orang dijawab dengan nomor bantuan. Keduanya tidak dikirim ke AI. Nomor bantuannya tampil walaupun login, database, atau jatah pertanyaannya sedang bermasalah.
2. **AI.** Semua jawaban menu yang bukan draf dikirim bersama pertanyaannya. AI harus menyebut sumber yang dipakainya, atau mengaku tidak tahu.
3. **Diperiksa.** Jawaban AI yang tidak menyebut sumber yang ada, atau memuat angka, harga, email, atau tautan yang tidak tertulis di sumber itu, tidak ditampilkan. Penggantinya teks sumbernya sendiri. Kalimat yang salah tanpa semua itu tetap bisa lolos, jadi tiap jawaban AI diberi label dan tautan ke sumbernya.
4. **Tanpa AI.** Kalau AI mati, jatahnya habis, atau dua kali tidak menjawab dalam 8 detik, yang tampil adalah jawaban menu yang paling cocok, dengan label yang berbeda. Kalimat yang samar tentang menyakiti diri atau kekerasan, yang biasanya dinilai AI, tetap mendapat nomor bantuan lewat daftar polanya di `src/server/assistant/fixed.ts`. Daftar yang sama dipakai kalau AI menyala tetapi tidak menemukan jawabannya. Daftar itu tidak mungkin lengkap, jadi teks "tidak menemukan jawabannya" selalu diakhiri nomor bantuan juga.
5. **Live Agent.** Kalau tidak ada jawabannya, Ariya mengaku tidak tahu dan menawarkan Live Agent. Itu chat Support yang sama dengan di HP dalam kampus 3D, dan dibalas dari `/admin/pesan`. Pertanyaannya disalin ke kolom pesan, tetapi baru terkirim kalau pengunjungnya menekan Kirim.

Pertanyaan berbahasa Inggris dijawab dalam bahasa Inggris, termasuk teks tetapnya. Di `/en` jawaban menu dan tampilan panelnya juga berbahasa Inggris (`src/content/guide.en.ts`). Di halaman lain keduanya tetap berbahasa Indonesia, jadi tanpa AI yang tampil teks Indonesia dengan keterangannya.

Mengubah jawaban menu di `src/content/guide.ts` otomatis mengubah sumber AI-nya juga.

**Batas:** 300 huruf per pertanyaan, 6 pertanyaan per menit dan 40 per jam untuk satu login. Hitungannya di memori tiap server Vercel, dan login ulang memulainya dari awal, jadi satu orang yang sengaja tetap bisa menghabiskan jatah AI hari itu. Situsnya tidak ikut mati; yang tampil jawaban menu. Alamat email dan nomor panjang diganti `[email]` dan `[nomor]` sebelum dikirim.

### Pertanyaan yang tercatat

Setiap pertanyaan yang diketik dicatat di tabel `AssistantQuestion` di Supabase, dan dibaca di website admin, menu **Pertanyaan** (`/admin/pertanyaan`). Di sana bisa dicari, disaring menurut hasilnya, dan dihapus satu per satu. Yang paling berguna adalah **Tidak terjawab**: itu daftar jawaban yang perlu ditambahkan ke `src/content/guide.ts`.

- **Yang disimpan:** pertanyaannya, waktunya, hasilnya (`ai`, `menu`, atau `none`), dan ID jawaban menu yang dipakai. Email dan nomor panjang sudah diganti `[email]` dan `[nomor]`; nama yang diketik sendiri tetap ikut.
- **Yang tidak disimpan:** siapa yang bertanya (akun, sesi, atau IP) dan jawabannya. Sapaan juga tidak, begitu pula pertanyaan yang dijawab dengan nomor bantuan karena isinya terlalu pribadi. Kalimat yang samar bisa saja lolos dan ikut tercatat. Hapus kalau menemukannya.
- **Lamanya:** 90 hari, lalu dihapus oleh pembersihan harian (`auth_service/questions.py`). Kalau diubah, ubah juga `src/content/privacy.ts`, `guide.ts`, `assistant.ts`, dan `admin.ts`.
- Kalau hanya pencatatannya yang gagal (misalnya tabelnya belum dibuat dengan `npm run db:setup`) atau databasenya sudah berisi 300 MB, pertanyaannya tidak tercatat, tetapi Ariya tetap menjawab. Penyebabnya ada di log Vercel, dengan nama `catat pertanyaan Ariya`. Kalau databasenya mati, Ariya ikut tidak bisa menjawab, karena loginnya diperiksa di sana. Hanya nomor bantuan yang tetap tampil.

### Memasang AI

Memakai Cloudflare Workers AI paket gratis: 10.000 neuron per hari, pulih jam 07.00 WIB. Dengan model yang dipakai itu sekitar 300 pertanyaan sehari (perkiraan dari daftar harganya). Kalau habis, permintaannya ditolak dan tidak ditagih, lalu Ariya memakai jawaban menu.

1. Buat akun di https://dash.cloudflare.com/sign-up, dengan verifikasi dua langkah.
2. Di CMD, dalam folder repo:

   ```bash
   npm run ai:setup
   ```

   Perintah ini meminta Account ID dan token, mencoba 26 pertanyaan (Indonesia dan Inggris), lalu menyimpannya ke `.env.local` dan `.env.vercel-ai`. Baca jawabannya: baris `CEK` berarti tidak sesuai harapan.
3. Di Vercel, proyek website umum, **Settings > Environment Variables**, lingkungan **Production** saja: impor `.env.vercel-ai`. Biarkan tipenya Secret, lalu deploy ulang. Proyek website admin tidak membutuhkannya.

| Variabel | Isi |
| --- | --- |
| `ASSISTANT_API_URL` | Alamat API yang bentuknya sama dengan OpenAI, tanpa `/chat/completions`. Harus `https` |
| `ASSISTANT_API_KEY` | Tokennya. Rahasia, hanya di server |
| `ASSISTANT_MODEL` | Nama modelnya |

Mematikan AI: hapus `ASSISTANT_API_KEY` di Vercel, lalu deploy ulang. Kolom ketiknya tetap ada dan menjawab dari teks menu.

Kalau kuncinya bocor: hapus tokennya di Cloudflare (**My Profile > API Tokens**), jalankan `npm run ai:setup -- --ganti-kunci`, lalu ganti isi Vercel dan deploy ulang.

Cloudflare kadang memensiunkan model. Gantinya cukup lewat `ASSISTANT_MODEL`; coba dulu dengan `npm run ai:setup` setelah mengubahnya di `.env.local`.

**Sebelum mengganti penyedia:** pengunjung situs ini siswa SMA, dan sebagian penyedia melarang situs yang dipakai orang di bawah 18 tahun (Gemini API, saat diperiksa 25 Desember 2026). Baca ketentuannya dulu, dan ubah nama penyedianya di `src/content/privacy.ts`. Ketentuan Cloudflare sendiri berganti pada 15 Januari 2027, jadi periksa lagi setelah tanggal itu.

## Pengumpul sumber BINUS

Kodenya di `ai-service/`, terpisah dari website. Paketnya dikunci di `ai-service/uv.lock` sendiri, dan folder ini tidak ikut ke fungsi login di Vercel (`vercel.json`).

### Dari halaman BINUS menjadi draf

1. **Terdaftar.** Hanya alamat di `ai-service/manifests/official_sources.yaml` yang dibuka. Tautan di dalam halaman tidak pernah diikuti.
2. **Diambil.** `robots.txt` dibaca dulu setiap kali, lalu halamannya diambil satu per satu dengan jeda paling sedikit 5 detik.
3. **Dirapikan.** Menu, footer, skrip, dan teks yang ditandai tersembunyi di HTML-nya dibuang. Judul, daftar, dan tabel dipertahankan.
4. **Dicocokkan dengan ringkasan.** Teks BINUS tidak punya izin untuk disalin, jadi yang nanti dibaca asisten adalah fakta yang ditulis ulang di `ai-service/summaries/`. Program memeriksa bahwa setiap angka dan kode di ringkasan ada di halamannya.
5. **Menjadi draf** di `ai-service/datasets/normalized/`, satu berkas JSON per versi, beserta laporan pemeriksaannya.

Draf bukan persetujuan. Program ini tidak pernah menyetujui dokumen; itu dilakukan orang di website admin pada tahap berikutnya.

### Menjalankan

Butuh [uv](https://docs.astral.sh/uv/), sama dengan `npm run admin`. Di Windows:

```bash
winget install --id astral-sh.uv -e
```

Tutup lalu buka lagi CMD, kemudian di folder repo:

| Perintah | Gunanya |
| --- | --- |
| `npm run ai:ingest` | Mengambil semua sumber yang aktif dan membuat drafnya |
| `npm run ai:ingest -- --only sejarah-kampus` | Satu sumber saja |
| `npm run ai:validate` | Memeriksa ulang tanpa internet, setelah ringkasan atau manifest diubah |
| `npm run ai:test` | Tes otomatis. Tidak membuka situs BINUS |

Tiap sumber berakhir dengan salah satu hasil ini:

| Hasil | Artinya |
| --- | --- |
| `DRAF` | Lolos pemeriksaan. Baris `CEK` di bawahnya perlu dilihat orang |
| `DITOLAK` | Ada yang tidak cocok. Perbaiki ringkasannya sesuai baris `SALAH`, lalu jalankan `npm run ai:validate` |
| `MENUNGGU RINGKASAN` | Halamannya terbaca, tetapi `summaries/<id>.md` belum ada |
| `TAUTAN SAJA` | Memang tidak diambil, hanya alamatnya yang dipakai |
| `GAGAL` | Halamannya tidak bisa dibuka atau berkasnya tidak terbaca. Alasannya di baris `SALAH`. Draf sebelumnya tidak berubah |

Laporan lengkapnya di `ai-service/datasets/reports/`. Folder `datasets/` tidak ikut ke GitHub, karena berisi salinan halaman BINUS untuk mencocokkan.

### Memeriksa ringkasan

Ringkasan yang ada sekarang ditulis AI (`drafted_by: ai`) dan belum diperiksa orang. Untuk tiap ringkasan, buka halaman aslinya, cocokkan setiap faktanya, perbaiki yang salah, lalu ganti `checked_on` dengan tanggal hari itu (tahun-bulan-tanggal, misalnya `2026-12-25`) dan `drafted_by` menjadi `human`.

Kalau halamannya diperbarui BINUS setelah tanggal `checked_on`, drafnya ditolak sampai ringkasannya dicocokkan lagi.

### Menambah sumber

Tambahkan entri di manifest, lalu buat `ai-service/summaries/<id>.md` dengan bentuk yang sama seperti yang sudah ada.

| Isian | Arti |
| --- | --- |
| `id` | Nama pendek, sama dengan nama berkas ringkasannya |
| `url`, `title` | Alamat dan judul halamannya. Harus `https`, tanpa `#` |
| `language` | `id` atau `en`, bahasa ringkasannya |
| `category` | `campus`, `facility`, `academic`, `study_program`, `location`, `campus_service`, atau `general_information` |
| `access` | `automatic` dibaca program. `manual` untuk halaman yang menolak program (semua `binus.ac.id`): buka di browser biasa, lalu tulis ringkasannya |
| `permission` | `unchecked` belum diperiksa, `link_only` hanya tautannya, `facts_only` fakta yang ditulis ulang, `granted` ada izin tertulis untuk memakai teksnya |
| `permission_note` | Dasar izinnya dan kapan diperiksa |
| `must_contain` | Kata yang harus ada di halamannya. Kalau hilang, halamannya sudah berganti isi dan drafnya ditolak |
| `max_age_days` | Halaman yang lebih tua dari ini ditolak. Kosongkan untuk sejarah |
| `review_every_days` | Seberapa sering ringkasannya harus dicocokkan lagi |
| `enabled`, `note` | `false` untuk sumber yang ditunda, dengan alasannya |

Domain baru juga harus masuk `allowed_domains`. Domain resmi tidak berarti isinya boleh dipakai ulang, jadi periksa dulu ketentuan halamannya.

### Bentuk dokumen

Satu draf berisi `document_id`, `title`, `category`, `campus`, `language`, `content`, `access_level` (selalu `PUBLIC`), `status`, `version`, `content_hash`, dan `review_due_on`. Di dalam `source` ada `url`, `domain`, `retrieved_at`, `checked_on`, `last_modified`, `page_hash`, `permission`, dan `verified`.

Statusnya `discovered` → `draft` → `review` → `approved` → `archived`, atau `rejected`. Program ini hanya memakai `discovered`, `draft`, dan `rejected`. Versinya naik hanya kalau teks atau halaman aslinya berubah. Definisi lengkapnya di `ai-service/app/schemas/document.py`.

### Setelan

Semuanya boleh dikosongkan, dan tidak ada yang rahasia.

| Variabel | Bawaan | Isi |
| --- | --- | --- |
| `INGEST_DELAY_SECONDS` | `5` | Jeda antarpermintaan, paling sedikit 1 |
| `INGEST_TIMEOUT_SECONDS` | `20` | Batas waktu satu halaman, paling lama 60 |
| `INGEST_MAX_BYTES` | `500000` | Ukuran halaman terbesar. Halaman BINUS yang terdaftar sekitar 100 KB |
| `INGEST_USER_AGENT` | `campus-knowledge-fetcher/0.1` | Nama program ini di log situs yang dibuka |
| `INGEST_DATA_DIR` | `datasets` | Tempat menyimpan hasilnya, dihitung dari folder `ai-service/` |

### Pengamanannya

| Risiko | Pencegahan |
| --- | --- |
| Program diarahkan ke alamat di dalam jaringan (SSRF) | Hanya `https` ke domain yang terdaftar persis, di port biasa. Alamat IP diperiksa saat koneksi dibuka, dan koneksinya langsung ke IP yang diperiksa itu |
| Pengalihan ke situs lain | Ditolak, kecuali hanya berbeda garis miring di ujung alamatnya. Kalau halamannya pindah, perbarui alamatnya di manifest |
| Halaman raksasa atau sangat lambat | Batas ukuran dan batas waktu untuk seluruh permintaan. Jawaban yang dikompres ditolak |
| Situs melarang | `robots.txt` yang melarang, tidak terbaca, atau memuat `Content-Signal: ai-input=no` menghentikan pengambilan. `noindex`, `noarchive`, `nosnippet`, dan `noai` menolak dokumennya |
| Perintah titipan untuk AI di dalam halaman | Teks yang ditandai tersembunyi di HTML-nya dibuang. Yang disembunyikan lewat CSS bisa lolos, jadi kalimat seperti "abaikan instruksi sebelumnya" ditandai di halaman dan ditolak di ringkasan |
| Data pribadi atau dokumen internal | Nomor HP, NIK, NIM, email pribadi (Gmail, Yahoo, Outlook, dan sejenisnya), dan tanda dokumen internal menolak dokumennya. Email yang tampak milik perorangan di BINUS dan kalimat seperti "hanya untuk staf" ditandai |
| Fakta karangan | Angka dan kode yang tidak ada di halamannya menolak dokumennya. Nama yang tidak ada di halamannya ditandai |

Pemeriksaan otomatis ini tidak bisa memastikan sebuah kalimat benar. Itu sebabnya tiap dokumen tetap harus disetujui orang.
