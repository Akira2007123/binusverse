# Asisten kampus

Asisten yang menjawab pertanyaan tentang BINUS @Alam Sutera dari halaman resmi BINUS, dengan tautan ke sumbernya. Status 25 Desember 2026: baru bagian pertama, yaitu program yang mengumpulkan sumbernya. Belum ada apa pun di website atau di database.

Kodenya di `ai-service/`, terpisah dari website. Paketnya dikunci di `ai-service/uv.lock` sendiri, dan folder ini tidak ikut ke fungsi login di Vercel (`vercel.json`).

## Dari halaman BINUS menjadi draf

1. **Terdaftar.** Hanya alamat di `ai-service/manifests/official_sources.yaml` yang dibuka. Tautan di dalam halaman tidak pernah diikuti.
2. **Diambil.** `robots.txt` dibaca dulu setiap kali, lalu halamannya diambil satu per satu dengan jeda paling sedikit 5 detik.
3. **Dirapikan.** Menu, footer, skrip, dan teks yang ditandai tersembunyi di HTML-nya dibuang. Judul, daftar, dan tabel dipertahankan.
4. **Dicocokkan dengan ringkasan.** Teks BINUS tidak punya izin untuk disalin, jadi yang nanti dibaca asisten adalah fakta yang ditulis ulang di `ai-service/summaries/`. Program memeriksa bahwa setiap angka dan kode di ringkasan ada di halamannya.
5. **Menjadi draf** di `ai-service/datasets/normalized/`, satu berkas JSON per versi, beserta laporan pemeriksaannya.

Draf bukan persetujuan. Program ini tidak pernah menyetujui dokumen; itu dilakukan orang di website admin pada tahap berikutnya.

## Menjalankan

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

## Memeriksa ringkasan

Ringkasan yang ada sekarang ditulis AI (`drafted_by: ai`) dan belum diperiksa orang. Untuk tiap ringkasan, buka halaman aslinya, cocokkan setiap faktanya, perbaiki yang salah, lalu ganti `checked_on` dengan tanggal hari itu (tahun-bulan-tanggal, misalnya `2026-12-25`) dan `drafted_by` menjadi `human`.

Kalau halamannya diperbarui BINUS setelah tanggal `checked_on`, drafnya ditolak sampai ringkasannya dicocokkan lagi.

## Menambah sumber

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

## Bentuk dokumen

Satu draf berisi `document_id`, `title`, `category`, `campus`, `language`, `content`, `access_level` (selalu `PUBLIC`), `status`, `version`, `content_hash`, dan `review_due_on`. Di dalam `source` ada `url`, `domain`, `retrieved_at`, `checked_on`, `last_modified`, `page_hash`, `permission`, dan `verified`.

Statusnya `discovered` → `draft` → `review` → `approved` → `archived`, atau `rejected`. Program ini hanya memakai `discovered`, `draft`, dan `rejected`. Versinya naik hanya kalau teks atau halaman aslinya berubah. Definisi lengkapnya di `ai-service/app/schemas/document.py`.

## Setelan

Semuanya boleh dikosongkan, dan tidak ada yang rahasia.

| Variabel | Bawaan | Isi |
| --- | --- | --- |
| `INGEST_DELAY_SECONDS` | `5` | Jeda antarpermintaan, paling sedikit 1 |
| `INGEST_TIMEOUT_SECONDS` | `20` | Batas waktu satu halaman, paling lama 60 |
| `INGEST_MAX_BYTES` | `500000` | Ukuran halaman terbesar. Halaman BINUS yang terdaftar sekitar 100 KB |
| `INGEST_USER_AGENT` | `campus-knowledge-fetcher/0.1` | Nama program ini di log situs yang dibuka |
| `INGEST_DATA_DIR` | `datasets` | Tempat menyimpan hasilnya, dihitung dari folder `ai-service/` |

## Pengamanannya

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
