# Pengamanan website

Kondisi per 25 Desember 2026. API dan database ([database.md](database.md)) serta akun admin dan pengunjung ([akun.md](akun.md)) baru aktif setelah variabelnya diisi di Vercel. Sebelum itu tidak ada yang dikirim ke server, dan yang tersimpan hanya pilihan tampilan (tema, bahasa, kualitas grafis) di browser pengunjung sendiri.

## Sepuluh poin keamanan

| Poin | Yang terpasang | Yang tetap tugasmu |
| --- | --- | --- |
| Validasi input | Setiap isian diperiksa di server; lihat [SQL injection](#pencegahan-sql-injection) dan [XSS](#pencegahan-xss) | |
| HTTPS dan password hashing | HTTPS wajib, juga ke Supabase dan Gmail dengan sertifikat yang diperiksa. Argon2id untuk semua kata sandi | |
| Rate limit dan 2FA | Batas tebakan, email, dan permintaan ([akun.md](akun.md)). Login admin tanpa 2FA, sesuai keputusan pemilik situs | Pasang aturan [Vercel Firewall](#vercel-firewall). Nyalakan 2FA di akun GitHub, Vercel, Supabase, dan Gmail pengirim |
| Rahasia tidak bocor | File `.env`, kata sandi, dan kunci ditolak sebelum `git commit` dan sekali lagi di GitHub | Jangan memotret atau mengirim `.env.local` dan `.env.vercel` |
| Penyimpanan aman, tanpa eksekusi script | Situs tidak menerima unggahan file, dan di `public/` hanya boleh ada gambar, model, suara, dan font. Kode website tidak bisa menjalankan program atau menyentuh file di server (dijaga ESLint), dan layanan Python tidak menjalankan program (dijaga Ruff) | |
| Hak akses server | Tiga akun database dengan hak berbeda; Data API Supabase tertutup; `npm run dev` dan `npm start` hanya bisa dibuka dari komputer sendiri | Jangan membagikan akun Vercel dan Supabase |
| Debug mode mati | Galat ke pengunjung selalu umum; source map dan `X-Powered-By` dimatikan dan dicek di setiap push | |
| Update library | Versi terbaru per 25 Desember 2026; diperiksa setiap minggu ([caranya](#update-library)) | Pasang pembaruannya kalau ada email dari GitHub |
| Backup dan restore | `npm run db:backup` dan `npm run db:restore` ([database.md](database.md#backup-dan-pemulihan)) | Jalankan seminggu sekali |
| Log dan notifikasi | Catatan keamanan di `/admin` dan email ([akun.md](akun.md#catatan-keamanan-dan-pemberitahuan)); situs dicek setiap hari | |

## Yang sudah terpasang

| Pengamanan | Isi | Tempat |
| --- | --- | --- |
| Content Security Policy | Browser hanya memuat skrip, gambar, font, dan data dari situs ini sendiri. Atribut seperti `onerror` tidak dijalankan | `next.config.ts` |
| Header lain | Anti-iframe, nosniff, referrer, izin kamera/mikrofon/lokasi/pembayaran ditutup, situs lain tidak bisa memegang jendela atau menempelkan foto langsung (COOP, CORP). HTTPS wajib (HSTS) dari Vercel | `next.config.ts` |
| Endpoint gambar | `/_next/image` hanya mengolah foto di `public/images` | `next.config.ts` |
| Validasi input | Parameter URL `/explore` (`pos`, `cam`, `denah`), isi localStorage, dan kotak pencarian jurusan | `src/lib/validate.ts` dan pemakainya |
| API | Validasi Zod, batas ukuran dan jumlah permintaan, tolak permintaan tulis dari situs lain, galat tanpa rincian | `src/server/` |
| Akun admin dan pengunjung | Argon2id, cookie `__Host-`, batas tebakan, kode email, akun database terpisah | `auth_service/`, `src/server/requireAdmin.ts` |
| Tanya Ariya | Wajib login, batas per login, kunci AI hanya di server, jawaban AI diperiksa terhadap sumbernya dan ditampilkan sebagai teks | `src/server/assistant/` |
| Kampus 3D wajib login | Selama akun aktif, sesi diperiksa di server setiap kali `/explore` dibuka | `src/server/requireVisitor.ts` |
| Cek otomatis | File rahasia, salinan data, kunci, dan `NEXT_PUBLIC_*` yang berisi rahasia; header dan source map pada hasil build; celah di paket npm dan Python | `scripts/cek-keamanan.mjs`, `.github/workflows/ci.yml` |
| Cek sebelum commit | Pemeriksaan rahasia yang sama, di komputer sendiri. Dipasang oleh `npm install` | `scripts/pasang-hook.mjs` |
| Pemeriksaan berkala | Tiap hari situs dan databasenya, tiap Senin paket yang perlu diperbarui. Kalau gagal, GitHub mengirim email ke pemilik repo | `.github/workflows/berkala.yml` |

Cek sendiri: `npm run security -- https://binusverse-ariya.vercel.app`

## Pencegahan SQL injection

SQL injection terjadi bila isian pengunjung ikut dibaca database sebagai perintah. Penahannya berlapis, jadi satu lapis yang terlewat belum membuka celah:

1. **Validasi.** ID hanya boleh huruf, angka, titik, dan tanda hubung, maksimal 64 karakter; pilihan lain harus persis salah satu yang terdaftar (`src/server/schemas.ts`). Nama akun admin dan setiap isian pendaftaran juga dibatasi (`auth_service/admins.py`, `auth_service/registration.py`).
2. **Nilai terpisah dari perintah.** Website memakai Prisma, yang mengirim perintah dan nilainya sendiri-sendiri (prepared statement). Layanan Python memakai parameter `%s` milik Psycopg, tidak pernah menyambung teks. Layanan Python menolak dua perintah dalam satu kiriman; di website, perintah kedua ditolak bila kirimannya membawa nilai.
3. **Hak akun minimum.** Akun database website tidak bisa mengubah isi kampus, menghapus tabel, atau membaca hash kata sandi dan data pengunjung; dari sesi pengunjung hanya kunci dan masa berlakunya (`prisma/sql/`).
4. **Galat umum.** Pesan dari PostgreSQL tidak pernah sampai ke pengunjung.
5. **Penjaga otomatis.** ESLint menolak `$queryRawUnsafe`, `$executeRawUnsafe`, dan `Prisma.raw`; Ruff menolak SQL yang disambung di Python (S608). `tests/api/sqlInjection.test.ts` menyerang semua masukan API setiap kali ada push, termasuk login dan pendaftaran.

Diuji 24 Desember 2026 dengan sqlmap (level 3, risk 2) di komputer sendiri, tanpa pembatas jumlah tebakan: sekitar 1.600 permintaan ke `zone`, `optionId`, nama akun admin, dan kata sandi pengunjung. Tidak ada yang bisa ditembus, dan di log PostgreSQL tidak ada satu pun perintah yang memuat teks serangan.

## Pencegahan XSS

XSS (cross-site scripting) terjadi bila isian seseorang tampil di layar orang lain sebagai HTML atau skrip, misalnya nama berisi `<script>` yang jalan di halaman admin. Penahannya:

1. **Isian disaring.** Nama dan asal sekolah hanya boleh huruf dan tanda baca biasa, jadi `<` dan `>` ditolak di server. Pesan Support boleh berisi apa saja, tetapi karakter yang tidak terlihat atau membalik arah tulisan dibuang (`auth_service/messages.py`). Isian yang ditolak tidak ikut dikembalikan dalam jawaban.
2. **Tampil sebagai teks.** Semua isian ditampilkan lewat React, yang tidak pernah membacanya sebagai HTML. Dites dengan menaruh isian jahat langsung di database: di `/akun`, `/admin`, dan chat Support tetap tampil sebagai tulisan. Alamat situs di dalam pesan tidak dijadikan tautan.
3. **Browser ikut menolak.** CSP memblokir skrip dari situs lain dan atribut seperti `onerror`. API selalu menjawab JSON dengan `nosniff`, jadi tidak bisa dibuka sebagai halaman.
4. **Cookie tidak terbaca.** Cookie sesi `HttpOnly`, jadi skrip apa pun tidak bisa mencurinya.
5. **Penjaga otomatis.** ESLint menolak `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `eval`, dan tautan `javascript:`. Pengecualiannya hanya tiga skrip tetap di `src/app/layout.tsx` (tema, mode desktop, dan bahasa). `tests/api/account.test.ts` mengirim isian XSS ke setiap kolom pendaftaran.

## Update library

Setiap Senin GitHub memeriksa paket yang dipakai situs. Email "Pemeriksaan berkala: Some jobs were not successful" dengan bagian **pustaka** yang merah berarti ada pembaruan. Di CMD, dari folder repo:

```bash
npm update
npm run build
git commit -am "Perbarui library"
git push
```

Kalau build-nya gagal, batalkan dengan `git checkout package.json package-lock.json` lalu `npm install`. `npm update` tetap di rentang versi `package.json`, jadi tidak melompat ke versi besar yang baru (Prisma 8, TypeScript 7); itu dikerjakan terpisah.

Kalau yang merah langkah `pip-audit`, yang perlu diperbarui paket Python: pasang uv ([akun.md](akun.md#di-komputer-sendiri)), naikkan nomor versi paket itu di `pyproject.toml` kalau tertulis di sana, jalankan `uv lock --upgrade`, lalu commit `pyproject.toml` dan `uv.lock`. Untuk langkah `pip-audit ai-service`, berkasnya yang di folder `ai-service/` dan perintahnya `uv lock --upgrade --directory ai-service`.

Kalau yang merah bagian **situs**, buka https://binusverse-ariya.vercel.app. Penyebab yang paling sering: proyek Supabase dijeda ([database.md](database.md#batas-paket-gratis)), atau Bot Protection menahan pemeriksaannya.

## Vercel Firewall

Firewall Vercel memeriksa permintaan HTTPS sebelum sampai ke halaman, API, dan database. Pemasangannya di dashboard, bukan di kode, dan berlaku tanpa deploy ulang.

| Yang diperiksa | Paket Hobby (gratis) | Yang tidak ada di Hobby |
| --- | --- | --- |
| Signature | Aturan 2 di bawah: alamat dan alat serangan yang dikenal | Kumpulan aturan OWASP untuk XSS dan SQL injection. Isi formulir tidak bisa diperiksa aturan mana pun; itu tugas server |
| Aturan keamanan | 3 aturan sendiri dan 10 blokir IP | |
| Anomali | Penahan DDoS, selalu aktif | Pemberitahuan anomali |
| Reputasi IP | Dipakai Vercel di dalam penahan DDoS | Memblokir Tor, VPN, atau proxy lewat aturan |
| Rate limit | 1 aturan (aturan 1 di bawah), per alamat IP | Blokir yang bertahan lama; menghitung login gagal saja |
| Perilaku | Bot Protection: browser asli lolos, skrip ditantang | |

Yang tidak ada di Hobby butuh paket Pro ditambah Priority project (200 dolar per bulan per project, Desember 2026) atau Enterprise. Cloudflare di depan Vercel butuh domain sendiri; alamat `vercel.app` tidak bisa memakainya.

### Memasangnya

Buka project di Vercel, lalu **Firewall** > **Configure** > **+ New Rule**.

**Aturan 1, `Batas akun`** (percobaan login dan pendaftaran berulang):

- If `Request Path` `Matches expression` `^/api/(account/(session|register|password)|admin/session)([./]|$)` AND `Method` `Not equals` `GET`
- Then `Rate Limit`: Fixed Window, 60 detik, 60 permintaan, kunci `IP`, lalu `Too Many Requests (429)`

Satu WiFi sekolah berbagi satu alamat IP, jadi 60 cukup untuk sekitar 30 orang yang mendaftar dalam menit yang sama. Batas per akun (10 tebakan) tetap dijaga layanan akun. Titik di pola itu perlu, karena Vercel juga melayani alamat yang sama dengan akhiran `.py`. Chat Support sengaja tidak ikut dihitung, supaya satu kelas yang sedang chat tidak menghalangi login; batasnya per akun, lihat [akun.md](akun.md#chat-support).

**Aturan 2, `Tolak pemindai`**, tiga kondisi yang digabung dengan OR, Then `Deny`:

- `Request Path` `Matches expression`

  ```text
  /(\.env|\.git|\.aws|\.ssh|wp-|xmlrpc|phpmyadmin|cgi-bin|vendor/phpunit)|\.(php|aspx?|jsp|sql|bak)$
  ```

- `Raw Path` `Matches expression`

  ```text
  <|%3c|%00|\.\.(/|%2f)|%2e%2e
  ```

- `User Agent` `Matches expression`

  ```text
  sqlmap|nikto|nuclei|wpscan|acunetix|nessus|masscan|zgrab|gobuster|dirbuster|feroxbuster|xsstrike|dalfox
  ```

`Matches expression` tidak membedakan huruf besar dan kecil, jadi `/WP-ADMIN` ikut tertahan.

Slot ketiga dibiarkan kosong untuk keadaan darurat, kecuali Bot Protection dipasang di `Challenge` (di bawah).

**Bot Protection:** di **Firewall** > **Rules** > **Bot Management**, pilih `Log` dulu. Kalau setelah sehari tidak ada pengunjung asli yang ikut tercatat, ganti ke `Challenge`. Setelah itu skrip ikut tertahan, termasuk `npm run security -- https://...` dan pemeriksaan harian dari GitHub. Karena itu, sebelum memilih `Challenge`, pakai slot aturan ketiga untuk `Bypass` pada `Request Path` `/api/v1/health` dan `/api/account/cleanup`, lalu cek **Settings > Cron Jobs**.

Setiap perubahan baru berlaku setelah **Save Rule**, **Review Changes**, dan **Publish**. Untuk mengecek, buka `/.env` di situs: jawabannya harus 403, bukan 404. Kalau situs sedang diserang, nyalakan **Attack Mode** di halaman yang sama.

Pola di atas sudah dicocokkan dengan semua alamat situs ini dan tidak menahan satu pun, tetapi belum pernah dipasang di Vercel sungguhan. Jangan mengetes situs live dengan alat serangan; Vercel melarangnya.

## Batas yang perlu diketahui

- Di Vercel semua kode dalam satu proyek melihat variabel yang sama, jadi website Next.js secara teknis juga menerima `DATABASE_LOGIN_URL` dan `MAIL_PASSWORD` walaupun tidak pernah memakainya. Memisahkannya butuh proyek Vercel ketiga.
- Pemeriksaan sebelum commit bisa dilewati dengan `git commit --no-verify`. Pakai itu hanya kalau kamu yakin yang dilaporkan bukan rahasia.
- CSP masih memakai `'unsafe-inline'` untuk skrip. Next.js menaruh data halaman statis sebagai skrip inline, dan cara menghapusnya (nonce) mewajibkan setiap halaman dirender di server per kunjungan, jadi lebih lambat dan tidak bisa disimpan di CDN. Selama isian selalu ditampilkan lewat React, risikonya kecil. Ditinjau lagi saat chat Support dibuat (25 Desember 2026): isi pesannya hanya datang sebagai JSON lalu ditampilkan React, tidak pernah ditulis ke dalam HTML halaman, jadi celah ini tidak terjangkau dari sana. Tinjau lagi sebelum menampilkan isian orang di halaman yang dirender server. Trusted Types sudah dicoba dan belum bisa dipakai: Next.js 16.5 sendiri melanggarnya.
- Domain luar (analytics, penyimpanan model, video) akan ditolak browser sampai ditambahkan ke `CSP` di `next.config.ts` dan ke daftar yang sama di `scripts/cek-keamanan.mjs`. Toolbar komentar Vercel di alamat preview ikut ditolak.
- Semua berkas di `public/` bisa diunduh siapa saja. Header di atas tidak menyembunyikannya.
- Cek rahasia hanya membaca isi file sekarang, bukan riwayat Git. Kunci yang pernah ter-commit harus dicabut dan diganti, bukan sekadar dihapus.
- Batas permintaan per alamat IP dihitung di memori tiap server Vercel, jadi bukan pelindung dari serangan besar. Itu tugas aturan 1 di Vercel Firewall.

## Wajib untuk setiap endpoint baru

1. Setiap Route Handler memvalidasi isi, parameter, dan ukuran permintaan dengan Zod sebelum menyentuh database.
2. Rate limit untuk semua endpoint publik. Batas yang harus tegas, misalnya tebakan kata sandi, dihitung di database, sebab memori fungsi Vercel tidak dipakai bersama.
3. `DATABASE_URL` dan rahasia lain hanya di Environment Variables Vercel, dibaca dari modul `server-only`, tidak pernah berawalan `NEXT_PUBLIC_`.
4. Akun database memakai hak seperlunya, bukan akun pemilik database (`postgres`).
5. Pesan galat ke pengunjung umum saja; rinciannya hanya di log server, tanpa data pribadi.
6. Sesi pengunjung anonim (`/api/v1`) tidak berisi nama, NIM, email, atau alamat IP, dan tidak disambungkan ke akun.
7. Isian tidak pernah disambung menjadi teks SQL. Masukan baru ditambahkan ke `tests/api/sqlInjection.test.ts`.
8. Halaman dan endpoint admin memanggil `requireAdmin()` sebelum membaca atau mengubah data. Halaman yang wajib login memanggil `requireVisitor()`.
9. Isian pengunjung ditampilkan lewat React, tidak pernah sebagai HTML, dan alamat tautan tidak diambil dari isian.
