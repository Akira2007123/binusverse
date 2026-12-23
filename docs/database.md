# Database dan API

Backend BINUSVERSE (F-17): MySQL lewat Prisma 7, dengan API `/api/v1` di aplikasi Next.js yang sama. Tabelnya mengikuti ERD v1.0. Tidak ada login dan tidak ada data pribadi.

Status 23 Desember 2026: penyedia MySQL (K-8) belum dipilih, jadi database belum dipasang di website. Selama itu situs berjalan seperti biasa: API menjawab 503 dan browser pengunjung tidak mengirim apa pun.

## Isi database

| Tabel | Isi | Diisi oleh |
| --- | --- | --- |
| `CampusZone`, `Hotspot`, `TourCheckpoint`, `Asset` | Zona, titik Teleport, titik tur, foto dan model 3D | Seed |
| `GuideCategory`, `GuideOption` | Menu dan jawaban Ariya | Seed |
| `AnonymousSession` | Kode sesi acak (hanya SHA-256-nya) dan masa berlakunya | API |
| `TourEvent`, `AttendanceDemo`, `GuideSelection` | Titik tur, simulasi absen, dan pertanyaan Ariya yang dipilih, beserta waktunya | API |

Kolom di luar ERD ada di migrasi kedua (`tambah_sumber_foto_posisi`): sumber dan status tinjauan jawaban Ariya, foto hotspot, serta posisi dan radius titik tur. Semuanya boleh kosong atau punya nilai bawaan.

`src/content/` tetap sumber isi kampus dan teks Ariya. Database menyimpan salinannya, jadi ubah di sana lalu jalankan seed lagi.

## Variabel lingkungan

| Nama | Isi | Di mana |
| --- | --- | --- |
| `DATABASE_URL` | Akun website, hak minimum | Vercel dan `.env.local` |
| `DATABASE_ADMIN_URL` | Akun untuk migrasi dan seed | `.env.local` saja |
| `DATABASE_SHADOW_URL` | Database bayangan untuk `prisma migrate dev`, bila akunnya tidak boleh membuat database | `.env.local`, opsional |
| `DATABASE_CA_CERT` | Sertifikat CA, hanya bila penyedia memakai sertifikat buatan sendiri (misalnya Aiven) | Vercel dan `.env.local`, opsional |
| `NEXT_PUBLIC_BACKEND` | `1` = browser mengirim pilihan Ariya dan hasil simulasi absen | Vercel, setelah database siap |

Repo ini publik. Alamat database asli tidak boleh ada di file mana pun yang ikut Git, juga tidak di chat atau tangkapan layar. Karakter khusus di kata sandi ditulis dengan kode URL, misalnya `@` menjadi `%40`.

## Di komputer sendiri

Butuh MySQL 8.0 atau 8.4 dan Node.js 20.19, 22.12, atau 24 ke atas.

1. Buat database kosong bernama `binusverse`.
2. Salin `.env.example` menjadi `.env.local`, lalu isi alamatnya. Untuk mencoba, `DATABASE_URL` boleh memakai akun yang sama dengan `DATABASE_ADMIN_URL`.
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
   DATABASE_ADMIN_URL="mysql://<awalan>.root:<kata-sandi>@<host>:4000/binusverse?sslaccept=strict"
   ```

   `sslaccept=strict` dibaca oleh perintah `prisma`. Website dan seed selalu memakai TLS dengan pemeriksaan sertifikat, dengan atau tanpa tulisan itu.

3. Buat tabel dan isinya: `npm run db:migrate`, lalu `npm run db:seed`.
4. Buat akun website dari `prisma/sql/akun-website.sql` lewat **SQL Editor** TiDB Cloud. Ganti kata sandinya, dan ganti setiap `bv_web` menjadi `<awalan>.bv_web`. Jangan simpan perubahan itu ke Git.
5. Di Vercel, **Settings > Environment Variables**, lingkungan Production, tipe Secret:

   ```bash
   DATABASE_URL="mysql://<awalan>.bv_web:<kata-sandi>@<host>:4000/binusverse"
   ```

6. Deploy ulang, lalu buka `/api/v1/health`. Kalau menjawab `"database":"ok"`, tambahkan `NEXT_PUBLIC_BACKEND` berisi `1` dan deploy sekali lagi. Nilainya ditanam saat build, jadi mengubahnya selalu butuh deploy baru.

Untuk Preview, biarkan `DATABASE_URL` kosong atau pakai database lain, supaya percobaan tidak tercampur dengan data asli.

Mematikan pencatatan: hapus `NEXT_PUBLIC_BACKEND`, lalu deploy ulang.

## Mengubah tabel atau isi

- **Tabel:** ubah `prisma/schema.prisma`, jalankan `npx prisma migrate dev --name <nama>` di komputer sendiri, commit foldernya, lalu `npm run db:migrate` ke database website **sebelum** kode barunya di-deploy. Migrasi yang sudah dijalankan tidak diubah lagi.
- **Isi kampus dan Ariya:** ubah `src/content/`, lalu `npm run db:seed`. Perintah ini hanya menambah yang belum ada dan melaporkan yang berbeda. `npm run db:seed -- --perbarui` menimpa yang berbeda dan menyembunyikan yang sudah tidak ada. Seed tidak pernah menghapus baris atau menyentuh data pengunjung.

Prisma sengaja dikunci di versi 7. Di Prisma 8 dukungan MySQL masih Early Access, sedangkan versi 7 mendapat perbaikan sampai 22 Juni 2028.

## API

Jawaban berhasil: `{ "data": ... }`. Galat: `{ "error": { "code", "message", "requestId", "fields"? } }`. `requestId` juga tercatat di log server.

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/v1/campus/zones` | Zona kampus |
| `GET /api/v1/campus/hotspots?zoneId=` | Hotspot, semua atau per zona |
| `GET /api/v1/tour/checkpoints` | Titik tur berurutan |
| `GET /api/v1/ai-guide/options` | Menu Ariya: kategori dan pertanyaan |
| `POST /api/v1/ai-guide/selections` `{ optionId }` | Mencatat pilihan, mengembalikan jawabannya |
| `POST /api/v1/sessions` `{}` | Membuat atau memakai lagi sesi anonim |
| `POST /api/v1/tour/events` `{ checkpointId, eventType }` | Mencatat kejadian tur |
| `POST /api/v1/attendance-demo/check-in` `{ status }` | Mencatat simulasi absen, selalu berlabel demo |
| `GET /api/v1/health` | Status API dan database |

Dari situs, yang sudah dipakai adalah sesi, pilihan Ariya, dan simulasi absen. Teks yang tampil tetap dari `src/content/`, jadi database yang mati tidak terasa oleh pengunjung.

## Privasi dan keamanan

- Sesi berlaku 24 jam lewat satu cookie `HttpOnly`, `Secure`, `SameSite=Strict`, dan baru dibuat saat kejadian pertama. Nama, NIM, email, alamat IP, jenis perangkat, dan nama kelas tidak disimpan.
- Sesi beserta kejadiannya dihapus mulai 30 hari setelah berakhir. Penghapusan berjalan saat ada sesi baru, paling banyak 50 sesi setiap kali.
- Setiap permintaan divalidasi dengan Zod dan dibatasi 2 KB. Permintaan tulis dari situs lain ditolak.
- Batas per menit: 120 baca, 60 tulis, dan 10 sesi per alamat IP. Hitungan ini ada di memori tiap server dan tidak disimpan. Batas yang berlaku di semua server dihitung dari database: 120 sesi baru per menit dari semua pengunjung, dan per sesi 30 kejadian per menit serta 300 seluruhnya untuk tiap jenis.
- Akun website hanya bisa membaca isi kampus, menambah sesi dan kejadian, dan menghapus sesi lama.

Angka-angka ini ada di `src/server/config.ts`. Kalau lama simpan diubah, ubah juga jawaban "Data apa yang disimpan?" di `src/content/guide.ts`.

Tambahan yang disarankan: satu aturan rate limit di Vercel Firewall untuk alamat berawalan `/api/`, misalnya 100 permintaan per menit per IP. Paket Hobby menyediakan satu aturan. Aturan ini menahan banjir permintaan sebelum sampai ke fungsi dan database.

## Backup dan pemulihan

TiDB Cloud Starter gratis hanya menyimpan backup otomatis 1 hari, jadi buat salinan sendiri sebelum migrasi:

```bash
mysqldump -h <host> -P 4000 -u '<awalan>.root' -p --ssl-mode=VERIFY_IDENTITY --ssl-ca=<file-ca> \
  --no-tablespaces --set-gtid-purged=OFF --skip-lock-tables binusverse > binusverse.sql
```

Di MySQL biasa, ganti `--skip-lock-tables` dengan `--single-transaction`. Memulihkannya ke database baru yang kosong:

```bash
mysql -h <host> -P 4000 -u '<awalan>.root' -p --ssl-mode=VERIFY_IDENTITY --ssl-ca=<file-ca> binusverse_pulih < binusverse.sql
```

Arahkan `DATABASE_URL` ke database yang dipulihkan setelah isinya diperiksa, dan jalankan `prisma/sql/akun-website.sql` untuk nama database itu. File `.sql` berisi data pengunjung anonim, jadi jangan di-commit.

Diuji 23 Desember 2026 di MySQL 8.0.46 dan TiDB 8.5.3 di komputer sendiri: isi ke-11 tabel dan ke-10 foreign key sama setelah dipulihkan.

## Tes

| Perintah | Isi |
| --- | --- |
| `npm test` | Tes tanpa database: isi seed, koneksi, batas permintaan, pengiriman dari browser |
| `npm run test:api` | Migrasi, seed, hak akun, dan semua endpoint dengan MySQL sungguhan |

Tes API menghapus dan membuat ulang database `binusverse_tes`, dan hanya mau berjalan di MySQL komputer sendiri:

```bash
TEST_DATABASE_SERVER="mysql://root:password@127.0.0.1:3306" npm run test:api
```

Keduanya berjalan otomatis di GitHub setiap push.
