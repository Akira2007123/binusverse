# Database dan API

Backend BINUSVERSE (F-17): PostgreSQL di Supabase lewat Prisma 7, dengan API `/api/v1` di aplikasi Next.js yang sama. Tabelnya mengikuti ERD v1.0. API ini anonim. Akun admin dan pengunjung, beserta data pribadinya, dijelaskan di [akun.md](akun.md).

Status 25 Desember 2026: hidup di Supabase paket gratis (K-8). Tanpa variabelnya situs berjalan seperti biasa: API menjawab 503 dan browser pengunjung tidak mengirim apa pun.

Supabase hanya dipakai sebagai database. Login tetap Argon2id di layanan Python, bukan Supabase Auth, dan browser tidak pernah berhubungan langsung dengan Supabase.

## Isi database

| Tabel | Isi | Diisi oleh |
| --- | --- | --- |
| `CampusZone`, `Hotspot`, `TourCheckpoint`, `Asset` | Zona, titik Teleport, titik tur, foto dan model 3D | Seed |
| `GuideCategory`, `GuideOption` | Menu dan jawaban Ariya | Seed |
| `AnonymousSession` | Kode sesi acak (hanya SHA-256-nya) dan masa berlakunya | API |
| `TourEvent`, `AttendanceDemo`, `GuideSelection` | Titik tur, simulasi absen, dan pertanyaan Ariya yang dipilih, beserta waktunya | API |
| `AdminUser`, `AdminCredential`, `AdminSession` | Akun admin, hash kata sandinya, dan sesi | [Layanan akun](akun.md) |
| `Visitor`, `VisitorCredential`, `VisitorConsent`, `VisitorSession`, `VisitorCode` | Data pendaftar, hash kata sandi, persetujuan, sesi, dan kode email | [Layanan akun](akun.md) |
| `SupportMessage` | Chat Support antara pengunjung dan admin, terhapus bersama akunnya | [Layanan akun](akun.md#chat-support) |
| `AssistantQuestion` | Pertanyaan yang diketik ke Ariya, tanpa penanyanya, dihapus setelah 90 hari | API, lihat [asisten-kampus.md](asisten-kampus.md#pertanyaan-yang-tercatat) |
| `AuthAttempt` | Percobaan masuk, pengiriman email, dan pesan Support, untuk membatasi jumlahnya | [Layanan akun](akun.md) |
| `SecurityEvent` | Catatan keamanan di `/admin` dan email pemberitahuannya | [Layanan akun](akun.md) |

Kolom di luar ERD ada di migrasi kedua (`tambah_sumber_foto_posisi`): sumber dan status tinjauan jawaban Ariya, foto hotspot, serta posisi dan radius titik tur. Semuanya boleh kosong atau punya nilai bawaan.

Semua tabel ada di schema `binusverse`, bukan `public`, supaya tidak ikut terbuka lewat Data API Supabase. Untuk melihatnya di dashboard, buka **Table Editor** dan ganti pilihan schema `public` menjadi `binusverse`. Waktu disimpan dalam UTC: tambahkan 7 jam untuk WIB.

`src/content/` tetap sumber isi kampus dan teks Ariya. Database menyimpan salinannya, jadi ubah di sana lalu jalankan seed lagi.

## Variabel lingkungan

| Nama | Isi | Di mana |
| --- | --- | --- |
| `DATABASE_URL` | Akun website `bv_web`, hak minimum, port 6543 | Vercel dan `.env.local` |
| `DATABASE_LOGIN_URL` | Akun layanan akun `bv_login`, hak minimum, port 6543 | Vercel dan `.env.local` |
| `DATABASE_ADMIN_URL` | Pemilik database, untuk migrasi, seed, dan `npm run admin`, port 5432 | `.env.local` saja |
| `DATABASE_CA_CERT` | Sertifikat CA Supabase (`prisma/supabase-ca.crt`, bukan rahasia) dalam satu baris | Vercel dan `.env.local` |
| `DATABASE_SHADOW_URL` | Database bayangan untuk `prisma migrate dev`, bila akunnya tidak boleh membuat database | `.env.local`, opsional |
| `NEXT_PUBLIC_BACKEND` | `1` = browser mengirim pilihan Ariya dan hasil simulasi absen | Vercel, setelah database siap |
| `NEXT_PUBLIC_ACCOUNTS` | `1` = pendaftaran dibuka; `tutup` = hanya akun yang sudah ada; kosong = tidak ada halaman akun | Vercel, paling akhir; `.env.local` |
| `MAIL_USER`, `MAIL_PASSWORD` | Gmail pengirim kode dan sandi aplikasinya | Vercel saja |
| `NOTIFY_EMAIL` | Tujuan pemberitahuan keamanan, kalau bukan `MAIL_USER` | Vercel, opsional |
| `ASSISTANT_API_URL`, `ASSISTANT_API_KEY`, `ASSISTANT_MODEL` | AI yang menjawab di panel Ariya, dari `npm run ai:setup`. Lihat [asisten-kampus.md](asisten-kampus.md) | Vercel dan `.env.local`, opsional |
| `SITE_MODE` | `admin` atau `publik`, kalau website admin dipisah ([akun.md](akun.md#website-khusus-admin)) | Vercel, berbeda di tiap proyek |

Empat yang pertama diisi oleh `npm run db:setup`. File env (`.env.local` dan sejenisnya) tidak pernah ikut ke GitHub, termasuk contohnya; semuanya diabaikan lewat `.gitignore`. Alamat database asli juga tidak boleh ada di file lain yang ikut Git, di chat, atau tangkapan layar, walaupun repo-nya private. Karakter khusus di kata sandi ditulis dengan kode URL, misalnya `@` menjadi `%40`.

## Menyambungkan Supabase

Butuh Node.js 22.12, atau 24 ke atas. Di Windows pakai CMD atau PowerShell.

1. Di https://supabase.com buat organisasi **Free** dan satu proyek di wilayah **Singapore (ap-southeast-1)**. Fungsi Vercel juga berjalan di Singapura (`vercel.json`), supaya dekat. Simpan kata sandi databasenya di pengelola kata sandi, karena hanya tampil sekali. Matikan **Enable Data API**; situs ini tidak memakainya. Tabel tidak perlu dibuat sendiri.
2. Di folder repo:

   ```bash
   npm install
   npm run db:setup
   ```

   Perintah ini meminta alamat **Session pooler** (di dashboard: **Connect**) dan kata sandi database, lalu:

   - membuat tabel dan mengisi data kampus;
   - membuat akun `bv_web` dan `bv_login` dengan kata sandi acak, dan memasang haknya dari `prisma/sql/`;
   - menulis `.env.local` untuk komputer ini dan `.env.vercel` untuk Vercel. Isi `.env.local` yang lama disalin ke `.env.local.lama`;
   - memeriksa bahwa kedua akun bisa masuk dan `bv_web` tidak bisa membaca data pengunjung.

3. Di Vercel, **Settings > Environment Variables**, lingkungan **Production** saja: impor file `.env.vercel`, atau tempel isinya. Biarkan tipenya Secret.
4. Deploy ulang, lalu buka `/api/v1/campus/zones`. Kalau zona kampusnya tampil, tambahkan `NEXT_PUBLIC_BACKEND` berisi `1` dan deploy sekali lagi. Nilainya ditanam saat build, jadi mengubahnya selalu butuh deploy baru.

`npm run db:setup` aman diulang, juga kalau sebelumnya terputus. Tabel baru dan perubahan hak ikut terpasang, sedangkan isi yang sudah ada dan kata sandi kedua akun tidak berubah.

Kalau isi `.env.local` atau `.env.vercel` bocor:

1. Ganti kata sandi database di dashboard (**Connect > Reset database password**).
2. Jalankan `npm run db:setup -- --sandi-baru` dan masukkan kata sandi yang baru. Kata sandi kedua akun ikut diganti, dan semua admin serta pengunjung dikeluarkan.
3. Ganti isi Vercel dari `.env.vercel` dan deploy ulang, juga di proyek website admin kalau ada. Sampai itu selesai, situs tidak bisa membaca database.
4. Ganti kata sandi setiap admin dengan `npm run admin -- sandi <nama>`, karena `bv_login` bisa membaca dan mengganti hash-nya. Anggap data pendaftar sudah dilihat orang lain.

Koneksi ke luar komputer sendiri selalu memakai TLS dan sertifikatnya diperiksa, baik dari website, seed, maupun migrasi. Port 5432 memberi satu koneksi tetap dan dipakai untuk migrasi. Port 6543 membagi koneksi per transaksi, cocok untuk fungsi Vercel yang bisa banyak sekaligus.

### Batas paket gratis

Per Desember 2026: database 500 MB untuk semua proyek di organisasi (kalau lewat, Supabase bisa membatasi layanannya), 5 GB data keluar per bulan, dan **tidak ada backup otomatis** (lihat [Backup](#backup-dan-pemulihan)). Proyek yang hampir tidak dipakai selama 7 hari bisa dijeda, didahului email peringatan. Selama dijeda, API menjawab 503 dan `/explore` tertutup kalau akun aktif. Buka dashboard, tekan **Resume project**, lalu jalankan `npm run db:setup` sekali: proyek yang dijeda bisa kehilangan kata sandi `bv_web` dan `bv_login`, dan perintah itu memasangnya lagi. Proyek yang dijeda lebih dari satu tahun tidak bisa dilanjutkan.

### PostgreSQL di komputer sendiri

Tidak wajib, tetapi berguna untuk mengubah tabel tanpa menyentuh database website. Butuh PostgreSQL 17 dengan database kosong bernama `binusverse`. Kalau `.env.local` sudah dibuat oleh `npm run db:setup`, simpan dulu dengan nama lain (di CMD: `ren .env.local .env.supabase`). Kalau tidak, migrasi, seed, dan `npm run admin` tetap menuju Supabase. Satu akun cukup, jadi isi `.env.local` yang baru hanya:

```bash
DATABASE_URL="postgresql://postgres:<kata-sandi>@localhost:5432/binusverse"
```

Jalankan `npm run db:migrate`, `npm run db:seed`, lalu `npm run dev`. Baris `Database:` dari seed harus menyebut `localhost`, dan http://localhost:3000/api/v1/campus/zones harus menampilkan zona kampus.

### Preview dan mematikan pencatatan

Untuk Preview, biarkan `DATABASE_URL` kosong atau pakai database lain, supaya percobaan tidak tercampur dengan data asli.

Untuk mematikan pencatatan, hapus `NEXT_PUBLIC_BACKEND` dan `DATABASE_URL` di Vercel (juga `DATABASE_LOGIN_URL`, `NEXT_PUBLIC_ACCOUNTS`, dan `MAIL_USER`, karena akun ikut mati), lalu deploy ulang. Setelah itu tidak ada lagi sesi baru yang memicu penghapusan otomatis, dan pembersihan harian yang menghapus pertanyaan ke Ariya juga berhenti, jadi hapus sendiri catatan pengunjung di **SQL Editor** Supabase. Kejadiannya ikut terhapus:

```sql
DELETE FROM binusverse."AnonymousSession";
DELETE FROM binusverse."VisitorCode";
DELETE FROM binusverse."AssistantQuestion";
```

Akun yang sudah terdaftar ada di tabel `Visitor`. Tanpa layanan akun, pemiliknya tidak bisa lagi melihat datanya, dan admin tidak bisa menghapusnya di `/admin`. Kalau layanannya dimatikan untuk seterusnya, hapus juga dengan `DELETE FROM binusverse."Visitor";`. Ini tidak bisa dibatalkan. Kalau hanya ingin menutup pendaftaran, isi `NEXT_PUBLIC_ACCOUNTS` dengan `tutup`.

## Mengubah tabel atau isi

Jalankan `npm run db:backup` **sebelum** mengubah `schema.prisma` atau memasang patch yang membawa migrasi baru. Sesudahnya perintah itu baru bisa jalan lagi setelah `npx prisma generate` dan `npm run db:setup`.

- **Tabel:** ubah `prisma/schema.prisma`, lalu dengan database di komputer sendiri jalankan `npx prisma migrate dev --create-only --name <nama>`. Bungkus isi `migration.sql` yang baru dengan `BEGIN;` di baris pertama dan `COMMIT;` di baris terakhir, supaya yang terputus di tengah tidak meninggalkan setengah tabel. Pasang dengan `npx prisma migrate dev`, jalankan `npx prisma generate`, dan commit foldernya. Setelah itu kembalikan `.env.local` milik Supabase dan jalankan `npm run db:setup`, **sebelum** kode barunya di-deploy, dan langsung push sesudahnya kalau migrasinya mengubah kolom yang masih dipakai kode lama. Kalau migrasinya menghapus tabel atau kolom, urutannya dibalik: push dulu, tunggu kedua proyek Vercel selesai deploy, baru `npm run db:setup`. Kecuali kolomnya wajib diisi: kode baru tidak bisa menambah baris selama kolom itu masih ada, jadi jalankan `npm run db:setup && git push`. Migrasi yang sudah dijalankan tidak diubah lagi.
- **Tabel baru:** tambahkan juga baris `GRANT`-nya di `prisma/sql/akun-website.sql` (atau `akun-login.sql` untuk tabel akun), lengkap dengan `binusverse.`. `npm run db:setup` memasangnya. Tanpa itu API menjawab 503. Tentukan juga di `prisma/backup/data.ts` apakah isinya ikut dicadangkan; tesnya gagal kalau terlewat.
- **Isi kampus dan Ariya:** ubah `src/content/`, lalu `npm run db:seed`. Perintah ini hanya menambah yang belum ada dan melaporkan yang berbeda. `npm run db:seed -- --perbarui` menimpa yang berbeda dan menyembunyikan yang sudah tidak ada. Seed tidak pernah menghapus baris atau menyentuh data pengunjung.

`migrate dev`, `migrate reset`, dan `db push` bisa mengosongkan database, jadi ketiganya ditolak bila alamatnya bukan komputer sendiri.

Prisma dikunci di versi 7, yang mendapat perbaikan sampai 22 Juni 2028. Prisma 8 belum dicoba di proyek ini.

## API

Jawaban berhasil: `{ "data": ... }`. Galat: `{ "error": { "code", "message", "requestId", "fields"? } }`. `requestId` juga tercatat di log server.

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/v1/campus/zones` | Zona kampus |
| `GET /api/v1/campus/hotspots?zone=` | Hotspot, semua atau per zona |
| `GET /api/v1/tour/checkpoints` | Titik tur berurutan |
| `GET /api/v1/ai-guide/options` | Menu Ariya: kategori dan pertanyaan |
| `POST /api/v1/ai-guide/selections` `{ optionId }` | Mencatat pilihan, mengembalikan jawabannya |
| `POST /api/v1/assistant` `{ question, previous?, lang? }` | Tanya Ariya. `lang` (`id` atau `en`): bahasa halamannya. Wajib login, pertanyaannya dicatat tanpa penanyanya, lihat [asisten-kampus.md](asisten-kampus.md) |
| `POST /api/v1/sessions` `{}` | Membuat atau memakai lagi sesi anonim |
| `POST /api/v1/tour/events` `{ checkpointId, eventType }` | Mencatat kejadian tur |
| `POST /api/v1/attendance-demo/check-in` `{ status }` | Mencatat simulasi absen, selalu berlabel demo |
| `GET /api/v1/health` | Status API dan database |

Dari situs, yang sudah dipakai adalah sesi, pilihan Ariya, dan simulasi absen. Teks yang tampil tetap dari `src/content/`, jadi database yang mati tidak terasa oleh pengunjung. Kecuali selama akun aktif: login dan `/explore` membutuhkan database ([akun.md](akun.md)).

## Privasi dan keamanan

- Sesi berlaku 24 jam lewat satu cookie `HttpOnly`, `Secure`, `SameSite=Strict`, dan baru dibuat saat kejadian pertama. Nama, NIM, email, alamat IP, jenis perangkat, dan nama kelas tidak disimpan.
- Sesi beserta kejadiannya dihapus mulai 30 hari setelah berakhir. Penghapusan berjalan saat ada sesi baru, paling banyak 50 sesi setiap kali. Kalau situs lama tidak dipakai, jalankan `DELETE FROM binusverse."AnonymousSession" WHERE expires_at < timezone('UTC', now()) - INTERVAL '30 days';`.
- Setiap permintaan divalidasi dengan Zod dan dibatasi 2 KB. Permintaan tulis dari situs lain ditolak.
- Batas per menit: 120 baca, 300 tulis, dan 60 sesi per alamat IP, cukup untuk satu kelas di WiFi yang sama. Hitungan ini ada di memori tiap server dan tidak disimpan. Batas yang berlaku di semua server dihitung dari database: 300 sesi baru per menit dari semua pengunjung, dan per sesi 30 kejadian per menit serta 300 seluruhnya untuk tiap jenis. Kalau databasenya sudah berisi 300 MB, kejadian anonim dan pertanyaan ke Ariya tidak dicatat lagi supaya pendaftaran dan login tetap punya tempat. Untuk menyalakannya lagi, kosongkan catatan anonim di SQL Editor: `TRUNCATE binusverse."AnonymousSession" CASCADE;`. Yang ikut kosong hanya `TourEvent`, `AttendanceDemo`, dan `GuideSelection`; pendaftar tidak tersentuh. Permintaan yang datang serentak bisa sedikit melewatinya.
- Akun website hanya bisa membaca isi kampus, menambah sesi, kejadian, dan pertanyaan ke Ariya, menghapus sesi lama, dan memeriksa masa berlaku sesi admin dan pengunjung. Hash kata sandi dan data pengunjung tidak bisa dibacanya.
- Data API Supabase dimatikan. Kalaupun menyala, tabelnya tidak ikut terbuka: akun `anon` dan `authenticated` tidak punya hak atas schema `binusverse`, dan `npm run db:setup` berhenti kalau ternyata punya.
- Orang yang bisa masuk ke dashboard Supabase bisa membaca semua data pendaftar. Pakai verifikasi dua langkah di akun itu, dan jangan membagikannya.

Angka-angka ini ada di `src/server/config.ts`. Kalau lama simpan diubah, ubah juga jawaban "Data apa yang disimpan?" di `src/content/guide.ts`.

Penahan sebelum permintaan sampai ke fungsi dan database dipasang di Vercel Firewall, lihat [keamanan.md](keamanan.md). Satu-satunya aturan rate limit di paket Hobby dipakai untuk login dan pendaftaran.

## Backup dan pemulihan

Paket gratis Supabase tidak menyimpan backup, jadi buat sendiri: sebelum setiap migrasi, dan paling sedikit seminggu sekali selama ada pendaftar. Kalau tujuh hari terlewat, pengingatnya dikirim lewat email. Dijalankan di CMD, dari folder repo di komputer yang pernah menjalankan `npm run db:setup`:

```bash
npm run db:backup
```

Perintah ini meminta kata sandi untuk filenya (minimal 15 karakter), lalu menulis satu file `.cadangan` di folder `binusverse-cadangan`, di sebelah folder repo dan bukan di dalamnya. File itu langsung dibuka lagi untuk memastikan isinya lengkap. Isinya dikunci dengan AES-256-GCM: tanpa kata sandinya tidak bisa dibuka siapa pun, **termasuk pemiliknya**, jadi simpan di pengelola kata sandi. Karena terkunci, filenya boleh disalin ke flashdisk atau Google Drive.

| Ikut disimpan | Tidak ikut |
| --- | --- |
| Pendaftar, hash kata sandinya, persetujuannya, dan chat Support-nya | Isi kampus dan Ariya: disalin lagi dari `src/content/` oleh `npm run db:setup` |
| Akun admin dan hash kata sandinya | Sesi, kode email, dan hitungan tebakan: semua orang login lagi |
| Catatan keamanan | Catatan pengunjung anonim dan pertanyaan ke Ariya, yang memang dihapus setelah 30 dan 90 hari |

Memulihkannya:

```bash
npm run db:restore
```

Yang dipakai file terbaru di folder itu; untuk file lain tulis alamatnya: `npm run db:restore -- ..\binusverse-cadangan\<nama file>`. Sebelum mengubah apa pun, perintah ini menampilkan yang akan dikembalikan dan menunggu jawaban `ya`.

- Hanya yang hilang yang dikembalikan, dengan nomor ID yang sama. Yang masih ada di database tidak diubah.
- Chat Support kembali bersama akun yang hilang. Kalau akunnya masih ada, pesannya yang hilang tidak dikembalikan.
- Pendaftar yang dihapus admin setelah cadangannya dibuat ditanyakan terpisah, selama databasenya masih yang sama, karena bisa jadi pemiliknya yang meminta. Admin yang dihapus dengan `npm run admin -- hapus` tidak dikembalikan.
- Pendaftar yang nomor atau emailnya sudah dipakai orang baru dilewati dan disebutkan nomornya.
- Semuanya masuk, atau tidak sama sekali.

Kalau databasenya hilang seluruhnya: buat proyek Supabase baru, pindahkan `.env.local` ke tempat lain, jalankan `npm run db:setup` dengan alamat proyek baru, lalu `npm run db:restore`, **sebelum** pendaftaran dibuka lagi. Catatan penghapusan sesudah cadangan itu ikut hilang, jadi pendaftar yang sudah dihapus kembali tanpa ditanyakan: cari email "Pendaftar dihapus: ID ..." yang lebih baru dari cadangannya, lalu hapus lagi ID itu di `/admin`. Setelah itu ganti isi Vercel dari `.env.vercel`, juga di proyek website admin, dan deploy ulang.

Cadangan lama tetap bisa dipulihkan setelah ada tabel atau kolom baru, selama kolom lamanya masih ada. Cadangan dari sebelum kode HP admin dan umur pendaftar dihilangkan juga tetap bisa dipulihkan; kunci dan umurnya diabaikan. Yang dibuat sebelum ada chat Support tidak memuat pesan. Diuji otomatis di PostgreSQL 17 (`tests/api/backup.test.ts`), belum dicoba di proyek Supabase sungguhan.

## Tes

| Perintah | Isi |
| --- | --- |
| `npm test` | Tes tanpa database: isi seed, koneksi, batas permintaan, pengiriman dari browser |
| `npm run test:api` | Migrasi, seed, hak akun, semua endpoint, dan akun dengan PostgreSQL sungguhan. Butuh [uv](akun.md) |

Tes API menghapus dan membuat ulang database `binusverse_tes`, dan hanya mau berjalan di PostgreSQL komputer sendiri:

```bash
TEST_DATABASE_SERVER="postgresql://postgres:password@127.0.0.1:5432" npm run test:api
```

Di Windows (PowerShell): `$env:TEST_DATABASE_SERVER="postgresql://postgres:password@127.0.0.1:5432"; npm run test:api`

Keduanya berjalan otomatis di GitHub setiap push.
