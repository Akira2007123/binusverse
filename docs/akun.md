# Akun admin dan pengunjung

Dua macam akun, satu layanan Python (`auth_service/`) dengan kata sandi yang di-hash Argon2id:

- **Pengunjung** mendaftar sendiri di `/daftar` dengan nama, Gmail, nomor telepon, asal sekolah, dan kata sandi. Akunnya baru jadi setelah kode dari email dimasukkan. Mereka bisa melihat datanya di `/akun`; yang bisa menghapus akun hanya admin. Selama akun aktif, kampus 3D (`/explore`) hanya bisa dibuka setelah login.
- **Admin** dibuat lewat perintah di komputer sendiri, masuk di `/admin/login` dengan nama akun dan kata sandi, lalu mencari, menyaring, dan menghapus data pengunjung. Mereka juga membalas chat Support dan membaca [pertanyaan ke Ariya](asisten-kampus.md#pertanyaan-yang-tercatat). Halamannya bisa dipasang sebagai website tersendiri, lihat [Website khusus admin](#website-khusus-admin). Kata sandi pengunjung tidak bisa dilihat siapa pun, termasuk admin.

Pengunjung yang sudah login juga bisa menulis ke admin lewat [chat Support](#chat-support).

Status 25 Desember 2026: hidup di website. Isi `/privasi` masih draf. Kalau variabelnya dikosongkan, semua halaman akun menjawab 404, `/explore` terbuka untuk siapa saja, dan situs berjalan seperti biasa.

## Cara kerjanya

| Bagian | Tugas | Tempat |
| --- | --- | --- |
| Layanan Python | Daftar, masuk, keluar, ganti sandi, daftar pengunjung dan menghapusnya, chat Support, daftar pertanyaan ke Ariya | `auth_service/`, dijalankan Vercel dari `api/admin/` dan `api/account/` |
| Next.js | Halaman dan formulirnya; memeriksa sesi admin sebelum menampilkan `/admin` dan sesi pengunjung sebelum menampilkan `/explore` | `src/app/(akun)/`, `src/app/admin/`, `src/server/requireAdmin.ts`, `src/server/requireVisitor.ts` |
| PostgreSQL | `Visitor`, `VisitorCredential`, `VisitorConsent`, `VisitorSession`, `VisitorCode`, `SupportMessage`, `AdminUser`, `AdminCredential`, `AdminSession`, `AuthAttempt`, `SecurityEvent`, `AssistantQuestion` | `prisma/schema.prisma` |

| Endpoint | Fungsi |
| --- | --- |
| `POST /api/account/register` | Memeriksa formulir dan mengirim kode ke Gmail |
| `PUT /api/account/register` `{ code }` | Kode benar: akun dibuat dan langsung masuk |
| `POST`, `DELETE /api/account/session` | Masuk dan keluar |
| `GET /api/account` | Data sendiri |
| `GET /api/account?view=messages` | Chat Support sendiri, paling banyak 100 pesan atau sekitar 40 KB terakhir |
| `POST`, `PUT /api/account` | Kirim pesan `{ key, text }`; tandai balasannya sudah dibaca sampai pesan `{ last }` |
| `POST`, `PUT /api/account/password` | Lupa kata sandi: kirim kode, lalu sandi baru |
| `GET /api/account/cleanup` | Membuang data kedaluwarsa. Dipanggil Vercel sekali sehari (`crons` di `vercel.json`) |
| `POST /api/admin/session` `{ username, password }` | Admin masuk |
| `DELETE /api/admin/session` | Admin keluar |
| `GET /api/admin/session` | Catatan keamanan, 50 kejadian terakhir |
| `POST`, `DELETE /api/admin/visitors` | Cari di daftar pengunjung, 50 per halaman; hapus satu akun. Yang dicari dikirim di isi permintaan, karena alamat permintaan bisa tercatat di log |
| `GET /api/admin/visitors` | Daftar chat Support, dan isi satu percakapan dengan `?id=<nomor pendaftar>` |
| `POST`, `DELETE /api/admin/visitors?view=questions` | Cari di [pertanyaan ke Ariya](asisten-kampus.md#pertanyaan-yang-tercatat), 50 per halaman; hapus satu |
| `PUT`, `PATCH /api/admin/visitors` | Balas `{ id, key, text }`; tandai sudah dibaca `{ id, last }` |

`Visitor.id` adalah nomor urut dari PostgreSQL: pendaftar pertama 0, berikutnya 1, dan seterusnya. Nomor yang akunnya dihapus tidak dipakai lagi. Kalau server database mati mendadak, nomornya bisa melompat sampai sekitar 32; itu cara kerja PostgreSQL dan bukan berarti ada data yang hilang. Hanya admin yang melihat nomornya, dan mencari nomor yang persis sama menaruh pemiliknya di baris teratas.

Browser mengirim kata sandi langsung ke layanan Python; Next.js tidak pernah menerimanya. Sesi adalah token acak 32 byte di cookie, dan database hanya menyimpan SHA-256-nya.

Halaman, Server Action, atau Route Handler admin yang baru **wajib** memanggil `requireAdmin()` sebelum membaca atau mengubah data. Menyembunyikan tombol atau memeriksa di layout tidak cukup.

### Wajib login untuk kampus 3D

`NEXT_PUBLIC_ACCOUNTS` mengatur semuanya sekaligus:

| Isi | Landing | `/explore` |
| --- | --- | --- |
| Kosong | Tanpa tombol akun; **Masuk Kampus** hanya menampilkan notif pengembangan | Terbuka, tanpa login |
| `1` | **Daftar**, **Login**, dan **Masuk Kampus** yang membuka `/explore` | Wajib login; yang belum dialihkan ke `/masuk` |
| `tutup` | **Login** dan **Masuk Kampus**, tanpa **Daftar** | Wajib login, jadi orang baru tidak bisa masuk |

`requireVisitor()` memeriksa cookie ke database di setiap permintaan, sebelum kampusnya ditampilkan. `/masuk?lanjut=explore` membawa pengunjung kembali ke kampus setelah login, mendaftar, atau mengganti kata sandi; selain kata `explore`, isinya diabaikan. Kalau database tidak bisa dihubungi, kampusnya tetap tertutup dan ada tombol coba lagi.

Cookie sesi tidak ikut terkirim dari tautan di situs lain (`SameSite=Strict`), jadi `/masuk?lanjut=explore` memeriksa sesinya sekali lagi dan langsung kembali ke kampus kalau masih berlaku.

Landing halaman statis dan tidak bisa membaca cookie sesi, jadi tombol **Akun saya** tampil dari catatan `bv-login` di `localStorage`. Catatan itu hanya untuk tampilan dan tidak membuka apa pun.

### Chat Support

Di HP dalam game (tombol HP atau P), aplikasi BinusMaya, menu **Support**, tombol **Get Support**, dan **Help and support** di Settings membuka chat dengan admin. Hanya bagian itu yang sungguhan; sisanya tetap simulasi. Chat yang sama terbuka lewat **Live Agent** di [panel Ariya](asisten-kampus.md#tanya-ariya-di-website), di halaman utama dan di kampus 3D.

- **Membalas:** buka `/admin/pesan` di website admin. Percakapan yang dibuka langsung ditandai sudah dibaca. Balasannya tampil di chat pengunjung, dengan angka merah di tombol HP dan tombol Ariya saat ia membuka situsnya lagi. Tidak ada email ke pengunjung.
- **Pesan baru dikabarkan lewat email** ke alamat yang sama dengan catatan keamanan: paling banyak satu per jam untuk tiap pengunjung dan 50 per hari, hanya berisi nomor ID-nya.
- **Pembaruan:** chat yang terbuka memeriksa pesan baru tiap 10 detik, dan tiap 30 detik setelah 5 menit sepi. Tab yang tidak terlihat tidak memeriksa. Satu akun paling banyak 40 permintaan chat per menit, karena paket gratis Supabase dijatah 5 GB data keluar per bulan.
- **Kirim ulang:** `key` dibuat browser dan menjadi ID pesannya. Kalau koneksi putus setelah pesannya tersimpan, mengirim ulang tidak membuat pesan ganda.
- **Batas:** 1.000 karakter per pesan, 20 pesan per 10 menit dan 100 per hari untuk satu akun. Hanya teks; gambar dan file tidak bisa dikirim.
- Endpoint-nya menumpang di alamat yang sudah ada, bukan file baru di `api/`: tiap file di sana menjadi satu fungsi, dan paket Hobby hanya memuat 12 fungsi per deploy. Dengan 7 file sekarang, hasil `vercel build` sudah 10 fungsi.

### Catatan keamanan dan pemberitahuan

Bagian bawah `/admin` menampilkan 50 kejadian terakhir. Yang ditandai "ya" juga dikirim lewat email, digabung kalau ada beberapa:

| Kejadian | Email |
| --- | --- |
| Admin login; akun admin dibuat, diganti, atau dihapus | ya |
| Login admin dikunci karena kata sandi salah | ya |
| Pendaftar dihapus (hanya nomor ID-nya); cadangan dipulihkan | ya |
| Jatah email habis; email gagal dikirim; galat di server (paling banyak sekali per jam untuk tiap jenis) | ya |
| Tujuh hari tidak ada cadangan baru padahal ada pendaftar | ya |
| Akun pengunjung dikunci; cadangan dibuat | tidak |

Emailnya dikirim ke `MAIL_USER`, atau ke `NOTIFY_EMAIL` kalau variabel itu diisi. Website khusus admin tidak punya `MAIL_*`, jadi kejadian di sana baru dikirim saat situs publik menjalankan pembersihan harian. Supaya langsung terkirim, isi juga `MAIL_USER` dan `MAIL_PASSWORD` di proyek admin.

Catatannya tidak memuat nama, email, atau alamat IP pengunjung. Layanan akun hanya bisa menambahnya, tidak bisa mengubah atau menghapus, jadi orang yang membobol situsnya tidak bisa menghilangkan jejaknya.

**Kalau ada login yang bukan kamu:** jalankan `npm run admin -- sandi <nama>` (semua sesi akun itu keluar), lalu lihat siapa yang dihapus dan pulihkan dari cadangan ([database.md](database.md#backup-dan-pemulihan)). Perintah itu butuh uv. Pasang sekarang, jangan menunggu kejadian: `winget install --id astral-sh.uv -e`, buka jendela CMD baru, lalu pastikan `npm run admin -- daftar` menampilkan nama akunmu.

## Di komputer sendiri

Siapkan dulu database dan `.env.local` menurut [database.md](database.md), lalu pasang [uv](https://docs.astral.sh/uv/getting-started/installation/). uv mengunduh Python 3.13 dan paketnya sendiri. Di Windows pakai CMD atau PowerShell, karena Git Bash menampilkan kata sandi yang diketik. Di Mac dengan prosesor Intel, paket Argon2 harus disusun dulu dan butuh compiler C (`xcode-select --install`).

Tambahkan satu baris di `.env.local` supaya pendaftarannya tampil:

```bash
NEXT_PUBLIC_ACCOUNTS=1
```

Buat akun admin pertama:

```bash
npm run admin -- buat admin
```

Nama akun admin bebas, tetapi jangan nama orang atau email. Kata sandinya diketik saat diminta, minimal 15 karakter; beberapa kata acak lebih mudah diingat daripada simbol.

Setelah itu jalankan di dua terminal:

```bash
npm run admin -- server
npm run dev
```

Pendaftaran ada di http://localhost:3000/daftar dan admin di http://localhost:3000/admin. Tanpa `MAIL_USER`, email tidak dikirim: kodenya tampil di terminal `npm run admin -- server`.

| Perintah | Fungsi |
| --- | --- |
| `npm run admin -- daftar` | Nama semua akun admin |
| `npm run admin -- buat <nama>` | Akun admin baru |
| `npm run admin -- sandi <nama>` | Ganti kata sandi. Semua sesi akun itu dikeluarkan dan kunciannya dibuka |
| `npm run admin -- hapus <nama>` | Hapus akun admin beserta sesinya |
| `npm run admin -- server` | Layanan akun untuk `npm run dev`. Untuk `npm start` tambahkan `--produksi` |

Perintah akun memakai `DATABASE_ADMIN_URL`, atau `DATABASE_URL` bila itu kosong, dan menulis nama database tujuannya di baris pertama. Setelah `npm run db:setup`, tujuannya adalah database website: akun admin dan pendaftar yang dibuat dari komputer ini langsung ada di sana.

## Memasang di Vercel

Setelah langkah di [database.md](database.md) selesai:

1. Pastikan `DATABASE_URL`, `DATABASE_LOGIN_URL`, dan `DATABASE_CA_CERT` dari `.env.vercel` sudah ada di Vercel. `/explore` memeriksa login lewat `DATABASE_URL`, layanan akun memakai dua lainnya.
2. Siapkan Gmail pengirim. Buat akun Gmail khusus, bukan Gmail pribadi, karena alamatnya terlihat oleh setiap pendaftar. Nyalakan Verifikasi 2 Langkah, lalu buat sandi aplikasi di https://myaccount.google.com/apppasswords. Sandi 16 huruf itu hanya tampil sekali, dan mati setiap kali kata sandi Gmail-nya diganti.
3. Di Vercel, **Settings > Environment Variables**, lingkungan Production:

   | Nama | Isi | Tipe |
   | --- | --- | --- |
   | `MAIL_USER` | Alamat Gmail pengirim | Secret |
   | `MAIL_PASSWORD` | Sandi aplikasi, bukan kata sandi Gmail | Secret |
   | `NOTIFY_EMAIL` | Tujuan pemberitahuan keamanan, kalau bukan `MAIL_USER`. Opsional | Secret |
   | `NEXT_PUBLIC_ACCOUNTS` | `1`, diisi paling akhir | Biasa |

4. Buat akun admin dari komputer yang menjalankan `npm run db:setup`: `npm run admin -- buat <nama>`. Setelah deploy, pastikan akunnya bisa login.
5. Pasang aturan Vercel Firewall di [keamanan.md](keamanan.md).
6. Tinjau `/privasi` (teksnya di `src/content/privacy.ts`), deploy ulang, lalu daftar dengan Gmail sendiri. Pastikan kodenya sampai dan **Masuk Kampus** membuka kampus 3D; kalau yang tampil "Kampus 3D belum bisa dibuka", ulangi `npm run db:setup`.
7. Samakan teks Ariya di database website: dengan `NEXT_PUBLIC_ACCOUNTS` yang sama di `.env.local`, jalankan `npm run db:seed -- --perbarui`. Ulangi setiap kali isinya diganti.

Setelah deploy, **Settings > Cron Jobs** harus menampilkan `/api/account/cleanup`. Tekan **Run** sekali dan pastikan log-nya 200.

Vercel mengenali file di `api/` sendiri dan memasang paket dari `uv.lock`.

Untuk menutup pendaftaran, ganti isi `NEXT_PUBLIC_ACCOUNTS` menjadi `tutup`, lalu deploy ulang. Tidak ada akun baru yang bisa dibuat, tetapi yang sudah mendaftar tetap bisa masuk dan membaca `/privasi`. Mengosongkan variabelnya menghilangkan semua halaman itu, jadi lakukan hanya kalau data pengunjungnya juga sudah dihapus (lihat [database.md](database.md)).

## Website khusus admin

Kode yang sama dipasang dua kali di Vercel dengan `SITE_MODE` yang berbeda. Setiap push memperbarui keduanya, dan keduanya memakai database serta akun admin yang sama.

| `SITE_MODE` | Isi situsnya |
| --- | --- |
| `admin` | Hanya `/admin`. Alamat lain, termasuk pendaftaran, kampus 3D, dan `/api/v1`, dialihkan ke sana |
| `publik` | Semuanya kecuali halaman dan layanan admin, yang menjawab 404 |
| kosong | Semuanya di satu alamat, untuk komputer sendiri |

Salah ketik menggagalkan build. Yang didapat dari memisahkannya: cookie admin hanya berlaku di alamat website admin, jadi celah di situs publik tidak bisa memakai sesi admin, dan website admin bisa ditutup untuk semua orang selain pemilik akun Vercel.

1. Di Vercel: **Create New > Project**, lalu **Import** di samping repo `binusverse`. Beri nama lain, misalnya `binusverse-admin`.
2. Di **Environment Variables**, lingkungan **Production** saja: impor `.env.vercel`, lalu tambahkan `SITE_MODE` berisi `admin`. `NEXT_PUBLIC_ACCOUNTS` tidak diperlukan, dan `MAIL_USER` serta `MAIL_PASSWORD` hanya untuk pemberitahuan yang langsung terkirim. Tekan **Deploy**.
3. **Settings > Deployment Protection**: pilih **All Deployments** dengan Vercel Authentication (gratis di Hobby sejak September 2026). Pengunjung lain berhenti di halaman login Vercel dan tidak pernah sampai ke login admin.
4. Buka alamatnya dan masuk dengan akun admin yang sudah ada.
5. Baru setelah itu, di proyek website publik: tambahkan `SITE_MODE` berisi `publik` dan deploy ulang. `/admin` di sana hilang. Deploy lama tetap punya alamatnya sendiri dengan `/admin` di dalamnya, jadi pastikan **Settings > Deployment Protection** di proyek ini paling sedikit **Standard Protection**, yang mengunci alamat-alamat itu.

Untuk mencobanya di komputer sendiri, isi `SITE_MODE` di `.env.local`.

## Pengamanan

- **Hash:** Argon2id 64 MiB, 3 putaran, 4 jalur, salt acak 16 byte per akun (pilihan kedua RFC 9106, di atas batas minimum OWASP). Hash dengan pengaturan lama diperbarui saat pemiliknya masuk.
- **Kata sandi pengunjung:** minimal 8 karakter dengan paling sedikit satu huruf besar, huruf kecil, angka, dan karakter spesial. Isinya bebas, termasuk nama sendiri dan yang mudah ditebak seperti `Password1!`; penahannya adalah batas tebakan di bawah. Akun dengan kata sandi dari aturan sebelumnya tetap bisa masuk.
- **Kata sandi admin:** minimal 15 karakter. Yang umum, berulang, atau berisi nama akunnya ditolak. Login admin tidak memakai verifikasi dua langkah (keputusan pemilik situs, 25 Desember 2026), jadi jangan memakai kata sandi ini di tempat lain. Penahan lainnya adalah batas tebakan di bawah dan Vercel Authentication di [website khusus admin](#website-khusus-admin).
- **Email fiktif:** hanya `@gmail.com` dengan bentuk yang sah, dan akunnya baru ada setelah kode 8 angka dari kotak masuk itu dimasukkan di browser yang sama. Kode berlaku 15 menit dan mati setelah 5 kali salah.
- **Satu Gmail satu akun:** titik di alamat Gmail diabaikan dan alias `+` ditolak.
- **Bot:** isian jebakan yang tidak terlihat orang, dan batas jumlah email di bawah, ditambah aturan di Vercel Firewall. Bot yang punya ribuan Gmail asli tetap bisa mendaftar.
- **Batas email:** dari satu jaringan paling banyak 5 kode per alamat dan 60 email per jam; dari semua jaringan 15 kode per alamat per jam dan 20 per hari. Seluruh situs 300 email pendaftaran dan 100 email ganti kata sandi per hari, dihitung terpisah supaya banjir pendaftaran tidak ikut menutup ganti kata sandi. Email yang gagal dikirim tidak dihitung, dan data pendaftarnya langsung dibuang. Satu WiFi sekolah adalah satu jaringan: sebelum acara besar, naikkan `MAILS_PER_NETWORK`.
- **Batas tebakan:** 10 per akun dalam 15 menit, dan untuk pengunjung 100 dalam 24 jam, dihitung di database sehingga berlaku di semua server, termasuk untuk tebakan serentak. Ditambah batas per menit per alamat IP di memori server; IP tidak disimpan.
- **Tidak membocorkan akun:** pendaftaran, lupa kata sandi, dan login menjawab sama, baik akunnya ada maupun tidak. Penjelasannya hanya dikirim ke email pemiliknya.
- **Cookie:** `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`. Berlaku 8 jam untuk admin dan 7 hari untuk pengunjung. Keluar menghapus sesi di database, jadi cookie yang tersalin ikut mati.
- **CSRF:** permintaan dari situs lain ditolak lewat header `Origin`, selain `SameSite=Strict`.
- **Hak database:** `bv_web` (website) tidak bisa membaca data pengunjung atau hash. Dari sesi pengunjung hanya kunci dan masa berlakunya yang terbaca, bukan pemiliknya. `bv_login` (Python) hanya bisa menyentuh tabel akun dan pertanyaan ke Ariya, tidak bisa membuat admin, dan tidak bisa mengubah data pengunjung atau isi pesan Support. Pertanyaan ke Ariya hanya bisa ditambah oleh `bv_web`, dan hanya bisa dibaca dan dihapus oleh `bv_login`.
- **Email:** tidak pernah memuat isian formulir, supaya situs ini tidak bisa dipakai mengirim pesan penipuan.
- **Log:** percobaan yang gagal tercatat tanpa nama akun, email, kata sandi, atau IP.

Angka-angkanya ada di `auth_service/settings.py`, pengaturan Argon2 di `auth_service/passwords.py`. XSS, SQL injection, dan firewall dijelaskan di [keamanan.md](keamanan.md).

## Data pribadi

- Yang disimpan tentang pendaftar hanya yang diisi di formulir, waktu persetujuan, dan pesan di chat Support. Umur, NIM, alamat IP, dan jenis perangkat tidak disimpan.
- Pertanyaan yang diketik ke Ariya dikirim ke Cloudflare Workers AI dan disimpan 90 hari, keduanya tanpa nama, email, atau nomor akun. Jawabannya tidak disimpan. Lihat [asisten-kampus.md](asisten-kampus.md#pertanyaan-yang-tercatat).
- Pesan Support disimpan sampai akunnya dihapus. Orang bisa menulis apa saja di sana, jadi jangan menyalinnya ke tempat lain.
- Isi pendaftaran yang tidak diselesaikan dibuang saat ada pendaftaran berikutnya, dan paling lambat oleh pembersihan harian.
- Di tab yang sedang menunggu kode, browser mengingat alamat emailnya selama 15 menit (`sessionStorage`), supaya kodenya tetap bisa dimasukkan kalau tab dimuat ulang. Kata sandi tidak ikut diingat.
- Kode yang terkirim tersimpan di folder Terkirim Gmail pengirim, beserta alamat penerimanya. Kosongkan sesekali.
- `/privasi` adalah draf dan **harus ditinjau sebelum pendaftaran dibuka**. Kalau artinya berubah, ganti `PRIVACY_VERSION` di `src/content/privacy.ts` dan `POLICY_VERSION` di `auth_service/settings.py`; kalau keduanya berbeda, pendaftaran ditolak dan tesnya gagal. Yang dicatat adalah versi yang tampil saat formulirnya dikirim.
- Pengunjung tidak bisa menghapus akunnya sendiri. `/privasi` menjanjikan mereka boleh memintanya lewat chat Support atau dengan membalas email kode. Yang lewat chat ditulis orang yang sudah login di akun itu. Untuk balasan di Gmail pengirim (`MAIL_USER`), pastikan dulu alamat pengirimnya sama dengan akunnya. Lalu hapus di `/admin`.
- File cadangan (`npm run db:backup`) berisi data ini juga, tetapi terkunci kata sandi. Hapus yang lebih lama dari 30 hari, karena isinya masih memuat akun yang sudah dihapus. Yang dibuat sebelum umur dihilangkan (25 Desember 2026) masih memuat umur, jadi hapus juga setelah ada yang baru.

## Batas yang perlu diketahui

- Login menjaga halaman `/explore`, bukan filenya. Orang yang tahu alamatnya tetap bisa mengunduh model 3D di `public/` dan kode JavaScript kampus tanpa akun; isinya hanya gedung, tidak ada data pribadi. Kampus yang sudah terbuka juga tidak langsung tertutup saat sesinya berakhir.
- Orang yang tahu nama akun atau email bisa sengaja menebak terus supaya akun itu terkunci 15 menit, atau sehari untuk pengunjung setelah 100 tebakan. Sesi yang sudah terbuka tidak terganggu. Ganti kata sandi lewat email membuka kuncian dan langsung memasukkan pemiliknya, tetapi penebaknya bisa mengunci lagi. Kalau ia juga meminta kode terus selama beberapa jam, jatah 20 kode sehari untuk email itu habis, dan pemiliknya baru bisa masuk lagi setelah paling lama 24 jam.
- Orang dengan banyak alamat IP tetap bisa menghabiskan jatah 300 email pendaftaran, sehingga pendaftaran tertutup sampai 24 jam. Kalau itu terjadi, nyalakan **Attack Mode** di Vercel Firewall. Selama jatah itu habis, lamanya jawaban "lupa kata sandi" bisa menunjukkan apakah sebuah email punya akun.
- Batas per jaringan dihitung di memori tiap server Vercel, jadi bisa lebih longgar kalau server-nya bertambah. Batas per alamat email dan per hari dihitung di database.
- Lupa kata sandi admin hanya bisa diatasi dengan `npm run admin -- sandi <nama>` oleh orang yang memegang `DATABASE_ADMIN_URL`.
- Nomor telepon dan asal sekolah tidak diverifikasi, jadi bisa diisi asal.

## Tes

`npm run test:api` ikut menjalankan layanan Python dan membutuhkan uv. Kode Python dicek dengan `uv run ruff check .` dan `uv run ruff format --check .`.
