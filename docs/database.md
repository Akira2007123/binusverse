# Database dan API

Backend BINUSVERSE (F-17): MySQL lewat Prisma 7, dengan API `/api/v1` di aplikasi Next.js yang sama. Tabelnya mengikuti ERD v1.0. API ini anonim. Akun admin dan pengunjung, beserta data pribadinya, dijelaskan di [akun.md](akun.md).

Status 23 Desember 2026: penyedia MySQL (K-8) belum dipilih, jadi database belum dipasang di website. Selama itu situs berjalan seperti biasa: API menjawab 503 dan browser pengunjung tidak mengirim apa pun.

## Isi database

| Tabel | Isi | Diisi oleh |
| --- | --- | --- |
| `CampusZone`, `Hotspot`, `TourCheckpoint`, `Asset` | Zona, titik Teleport, titik tur, foto dan model 3D | Seed |
| `GuideCategory`, `GuideOption` | Menu dan jawaban Ariya | Seed |
| `AnonymousSession` | Kode sesi acak (hanya SHA-256-nya) dan masa berlakunya | API |
| `TourEvent`, `AttendanceDemo`, `GuideSelection` | Titik tur, simulasi absen, dan pertanyaan Ariya yang dipilih, beserta waktunya | API |
| `AdminUser`, `AdminCredential`, `AdminSession` | Akun admin, hash kata sandinya, dan sesi | [Layanan akun](akun.md) |
| `Visitor`, `VisitorCredential`, `VisitorConsent`, `VisitorSession`, `VisitorCode` | Data pendaftar, hash kata sandi, persetujuan, sesi, dan kode email | [Layanan akun](akun.md) |
| `AuthAttempt` | Percobaan masuk dan pengiriman email, untuk membatasi jumlahnya | [Layanan akun](akun.md) |

Kolom di luar ERD ada di migrasi kedua (`tambah_sumber_foto_posisi`): sumber dan status tinjauan jawaban Ariya, foto hotspot, serta posisi dan radius titik tur. Semuanya boleh kosong atau punya nilai bawaan.

`src/content/` tetap sumber isi kampus dan teks Ariya. Database menyimpan salinannya, jadi ubah di sana lalu jalankan seed lagi.

## Variabel lingkungan

| Nama | Isi | Di mana |
| --- | --- | --- |
| `DATABASE_URL` | Akun website, hak minimum | Vercel dan `.env.local` |
| `DATABASE_ADMIN_URL` | Akun untuk migrasi, seed, dan `npm run admin` | `.env.local` saja |
| `DATABASE_LOGIN_URL` | Akun database untuk layanan akun, hak minimum | Vercel; di komputer sendiri hanya bila `DATABASE_URL` bukan akun `root` |
| `DATABASE_SHADOW_URL` | Database bayangan untuk `prisma migrate dev`, bila akunnya tidak boleh membuat database | `.env.local`, opsional |
| `DATABASE_CA_CERT` | Sertifikat CA, hanya bila penyedia memakai sertifikat buatan sendiri (misalnya Aiven) | Vercel dan `.env.local`, opsional |
| `NEXT_PUBLIC_BACKEND` | `1` = browser mengirim pilihan Ariya dan hasil simulasi absen | Vercel, setelah database siap |
| `NEXT_PUBLIC_ACCOUNTS` | `1` = pendaftaran dibuka; `tutup` = hanya akun yang sudah ada; kosong = tidak ada halaman akun | Vercel, paling akhir; `.env.local` |
| `MAIL_USER`, `MAIL_PASSWORD` | Gmail pengirim kode dan sandi aplikasinya | Vercel saja |

File env (`.env.local` dan sejenisnya) tidak pernah ikut ke GitHub, termasuk contohnya; semuanya diabaikan lewat `.gitignore`. Alamat database asli juga tidak boleh ada di file lain yang ikut Git, di chat, atau tangkapan layar, walaupun repo-nya private. Karakter khusus di kata sandi ditulis dengan kode URL, misalnya `@` menjadi `%40`.

## Di komputer sendiri

Butuh MySQL 8.0 atau 8.4 dan Node.js 22.12, atau 24 ke atas.

1. Buat database kosong bernama `binusverse`.
2. Buat file `.env.local` di folder utama repo, isinya:

   ```bash
   DATABASE_URL="mysql://root:<kata-sandi>@localhost:3306/binusverse"
   ```

   Untuk mencoba, satu akun ini cukup: migrasi dan seed memakainya bila `DATABASE_ADMIN_URL` tidak diisi.

3. Jalankan:

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

http://localhost:3000/api/v1/health harus menjawab `"database":"ok"`.

## Memasang di Vercel

Dikerjakan setelah penyedia dipilih. Contohnya memakai TiDB Cloud Starter (kompatibel MySQL, gratis per Desember 2026). Penyedia lain urutannya sama, tanpa awalan nama akun.

1. Buat instance di wilayah **Singapore (ap-southeast-1)** dan database `binusverse`. Fungsi Vercel juga berjalan di Singapura (`vercel.json`), supaya dekat.
2. Ambil alamat dari tombol **Connect**. Isi `.env.local` di komputer sendiri:

   ```bash
   DATABASE_ADMIN_URL="mysql://<awalan>.root:<kata-sandi>@<host>:4000/binusverse"
   ```

   Koneksi ke luar komputer sendiri selalu memakai TLS dan sertifikatnya diperiksa, baik dari website, seed, maupun migrasi.

3. Buat tabel dan isinya: `npm run db:migrate`, lalu `npm run db:seed`. Seed menulis nama database tujuannya di baris pertama.
4. Buat akun website. Salin isi `prisma/sql/akun-website.sql` ke **SQL Editor** TiDB Cloud, lalu di sana ganti kata sandinya dan ganti setiap `bv_web` menjadi `<awalan>.bv_web`. Jangan mengisi kata sandi di file aslinya, karena file itu ikut ke GitHub.
5. Di Vercel, **Settings > Environment Variables**, lingkungan Production, tipe Secret:

   ```bash
   DATABASE_URL="mysql://<awalan>.bv_web:<kata-sandi>@<host>:4000/binusverse"
   ```

6. Kembalikan `DATABASE_ADMIN_URL` di `.env.local` ke database lokal.
7. Deploy ulang, lalu buka `/api/v1/health`. Kalau menjawab `"database":"ok"`, tambahkan `NEXT_PUBLIC_BACKEND` berisi `1` dan deploy sekali lagi. Nilainya ditanam saat build, jadi mengubahnya selalu butuh deploy baru.

Untuk Preview, biarkan `DATABASE_URL` kosong atau pakai database lain, supaya percobaan tidak tercampur dengan data asli.

Untuk mematikan pencatatan, hapus `NEXT_PUBLIC_BACKEND` dan `DATABASE_URL` di Vercel (juga `DATABASE_LOGIN_URL`, `NEXT_PUBLIC_ACCOUNTS`, dan `MAIL_USER`, karena akun ikut mati), lalu deploy ulang. Setelah itu tidak ada lagi sesi baru yang memicu penghapusan otomatis, jadi hapus sendiri catatan pengunjung dengan akun admin. Kejadiannya ikut terhapus:

```sql
DELETE FROM AnonymousSession;
DELETE FROM VisitorCode;
```

Akun yang sudah terdaftar ada di tabel `Visitor`. Tanpa layanan akun, pemiliknya tidak bisa lagi melihat atau menghapus datanya sendiri. Kalau layanannya dimatikan untuk seterusnya, hapus juga dengan `DELETE FROM Visitor;`. Ini tidak bisa dibatalkan. Kalau hanya ingin menutup pendaftaran, isi `NEXT_PUBLIC_ACCOUNTS` dengan `tutup`.

## Mengubah tabel atau isi

- **Tabel:** ubah `prisma/schema.prisma`, jalankan `npx prisma migrate dev --name <nama>` lalu `npx prisma generate` dengan database di komputer sendiri, dan commit foldernya. Setelah itu arahkan `DATABASE_ADMIN_URL` ke database website dan jalankan `npm run db:migrate` **sebelum** kode barunya di-deploy. Migrasi yang sudah dijalankan tidak diubah lagi.
- **Tabel baru:** tambahkan juga baris `GRANT`-nya di `prisma/sql/akun-website.sql` (atau `akun-login.sql` untuk tabel akun) dan jalankan baris itu di database website. Tanpa itu API menjawab 503.
- **Isi kampus dan Ariya:** ubah `src/content/`, lalu `npm run db:seed`. Perintah ini hanya menambah yang belum ada dan melaporkan yang berbeda. `npm run db:seed -- --perbarui` menimpa yang berbeda dan menyembunyikan yang sudah tidak ada. Seed tidak pernah menghapus baris atau menyentuh data pengunjung.

`migrate dev`, `migrate reset`, dan `db push` bisa mengosongkan database, jadi ketiganya ditolak bila alamatnya bukan komputer sendiri.

Prisma sengaja dikunci di versi 7. Di Prisma 8 dukungan MySQL masih Early Access, sedangkan versi 7 mendapat perbaikan sampai 22 Juni 2028.

## API

Jawaban berhasil: `{ "data": ... }`. Galat: `{ "error": { "code", "message", "requestId", "fields"? } }`. `requestId` juga tercatat di log server.

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/v1/campus/zones` | Zona kampus |
| `GET /api/v1/campus/hotspots?zone=` | Hotspot, semua atau per zona |
| `GET /api/v1/tour/checkpoints` | Titik tur berurutan |
| `GET /api/v1/ai-guide/options` | Menu Ariya: kategori dan pertanyaan |
| `POST /api/v1/ai-guide/selections` `{ optionId }` | Mencatat pilihan, mengembalikan jawabannya |
| `POST /api/v1/sessions` `{}` | Membuat atau memakai lagi sesi anonim |
| `POST /api/v1/tour/events` `{ checkpointId, eventType }` | Mencatat kejadian tur |
| `POST /api/v1/attendance-demo/check-in` `{ status }` | Mencatat simulasi absen, selalu berlabel demo |
| `GET /api/v1/health` | Status API dan database |

Dari situs, yang sudah dipakai adalah sesi, pilihan Ariya, dan simulasi absen. Teks yang tampil tetap dari `src/content/`, jadi database yang mati tidak terasa oleh pengunjung. Kecuali selama akun aktif: login dan `/explore` membutuhkan database ([akun.md](akun.md)).

## Privasi dan keamanan

- Sesi berlaku 24 jam lewat satu cookie `HttpOnly`, `Secure`, `SameSite=Strict`, dan baru dibuat saat kejadian pertama. Nama, NIM, email, alamat IP, jenis perangkat, dan nama kelas tidak disimpan.
- Sesi beserta kejadiannya dihapus mulai 30 hari setelah berakhir. Penghapusan berjalan saat ada sesi baru, paling banyak 50 sesi setiap kali. Kalau situs lama tidak dipakai, jalankan `DELETE FROM AnonymousSession WHERE expires_at < UTC_TIMESTAMP() - INTERVAL 30 DAY;`.
- Setiap permintaan divalidasi dengan Zod dan dibatasi 2 KB. Permintaan tulis dari situs lain ditolak.
- Batas per menit: 120 baca, 300 tulis, dan 60 sesi per alamat IP, cukup untuk satu kelas di WiFi yang sama. Hitungan ini ada di memori tiap server dan tidak disimpan. Batas yang berlaku di semua server dihitung dari database: 300 sesi baru per menit dari semua pengunjung, dan per sesi 30 kejadian per menit serta 300 seluruhnya untuk tiap jenis. Permintaan yang datang serentak bisa sedikit melewatinya.
- Akun website hanya bisa membaca isi kampus, menambah sesi dan kejadian, menghapus sesi lama, dan memeriksa masa berlaku sesi admin dan pengunjung. Hash kata sandi dan data pengunjung tidak bisa dibacanya.

Angka-angka ini ada di `src/server/config.ts`. Kalau lama simpan diubah, ubah juga jawaban "Data apa yang disimpan?" di `src/content/guide.ts`.

Penahan sebelum permintaan sampai ke fungsi dan database dipasang di Vercel Firewall, lihat [keamanan.md](keamanan.md). Satu-satunya aturan rate limit di paket Hobby dipakai untuk login dan pendaftaran.

## Backup dan pemulihan

TiDB Cloud Starter gratis hanya menyimpan backup otomatis 1 hari, jadi buat salinan sendiri sebelum migrasi. Perintah ini sama di Windows, macOS, dan Linux:

```bash
mysqldump -h <host> -P 4000 -u "<awalan>.root" -p --ssl-mode=VERIFY_IDENTITY --ssl-ca=<file-ca> --no-tablespaces --set-gtid-purged=OFF --skip-lock-tables --result-file=binusverse.sql binusverse
```

Di MySQL biasa, ganti `--skip-lock-tables` dengan `--single-transaction`. Memulihkannya ke database baru yang kosong:

```bash
mysql -h <host> -P 4000 -u "<awalan>.root" -p --ssl-mode=VERIFY_IDENTITY --ssl-ca=<file-ca> binusverse_pulih -e "source binusverse.sql"
```

Setelah isinya diperiksa, beri akun website hak atas `binusverse_pulih` (baris `GRANT` di `prisma/sql/akun-website.sql` dengan nama database itu), lalu arahkan `DATABASE_URL` ke sana. Kalau akun sudah dipasang, lakukan hal yang sama untuk `akun-login.sql` dan `DATABASE_LOGIN_URL`; keduanya harus menunjuk ke database yang sama. File `.sql` di folder utama repo diabaikan Git; jangan memindahkannya ke folder lain di repo, karena isinya data pribadi pengunjung dan hash kata sandi.

Diuji 23 Desember 2026, sebelum tabel akun ada, di MySQL 8.0.46 dan TiDB 8.5.3 di komputer sendiri: isi ke-11 tabel dan ke-10 foreign key sama setelah dipulihkan.

## Tes

| Perintah | Isi |
| --- | --- |
| `npm test` | Tes tanpa database: isi seed, koneksi, batas permintaan, pengiriman dari browser |
| `npm run test:api` | Migrasi, seed, hak akun, semua endpoint, dan akun dengan MySQL sungguhan. Butuh [uv](akun.md) |

Tes API menghapus dan membuat ulang database `binusverse_tes`, dan hanya mau berjalan di MySQL komputer sendiri:

```bash
TEST_DATABASE_SERVER="mysql://root:password@127.0.0.1:3306" npm run test:api
```

Di Windows (PowerShell): `$env:TEST_DATABASE_SERVER="mysql://root:password@127.0.0.1:3306"; npm run test:api`

Keduanya berjalan otomatis di GitHub setiap push.
