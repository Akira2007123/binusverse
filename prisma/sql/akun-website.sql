-- Akun database untuk website (DATABASE_URL), dengan hak minimum.
-- Jalankan sekali setelah migrasi, memakai akun admin. JANGAN mengisi kata sandi
-- asli di file ini, karena file ini ikut ke GitHub yang publik. Salin dulu ke
-- akun-website.sql di folder utama repo (diabaikan Git), ganti nama database dan
-- kata sandinya di sana, jalankan, lalu hapus. Langkahnya di docs/database.md.
-- TiDB Cloud: nama akun harus diawali kode instance, misalnya 'abc123.bv_web'.
--
-- Isi kampus hanya bisa dibaca. Sesi dan kejadian bisa ditambah; hanya sesi yang
-- bisa dihapus (untuk membuang sesi lama, kejadiannya ikut lewat foreign key).
-- Akun ini tidak bisa mengubah tabel atau mengubah baris yang sudah ada.

CREATE USER IF NOT EXISTS 'bv_web'@'%' IDENTIFIED BY 'GANTI-KATA-SANDI-INI';

GRANT SELECT ON binusverse.CampusZone TO 'bv_web'@'%';
GRANT SELECT ON binusverse.Hotspot TO 'bv_web'@'%';
GRANT SELECT ON binusverse.TourCheckpoint TO 'bv_web'@'%';
GRANT SELECT ON binusverse.Asset TO 'bv_web'@'%';
GRANT SELECT ON binusverse.GuideCategory TO 'bv_web'@'%';
GRANT SELECT ON binusverse.GuideOption TO 'bv_web'@'%';

GRANT SELECT, INSERT, DELETE ON binusverse.AnonymousSession TO 'bv_web'@'%';
GRANT SELECT, INSERT ON binusverse.TourEvent TO 'bv_web'@'%';
GRANT SELECT, INSERT ON binusverse.AttendanceDemo TO 'bv_web'@'%';
GRANT SELECT, INSERT ON binusverse.GuideSelection TO 'bv_web'@'%';

-- Memeriksa cookie admin dan pengunjung. Dari tabel pengunjung hanya dua kolom ini: cukup
-- untuk tahu sesinya masih berlaku, tidak untuk tahu siapa pemiliknya. AdminCredential (hash
-- kata sandi) dan data pengunjung lainnya hanya untuk akun di akun-login.sql.
GRANT SELECT (id, expires_at) ON binusverse.VisitorSession TO 'bv_web'@'%';
GRANT SELECT ON binusverse.AdminUser TO 'bv_web'@'%';
GRANT SELECT ON binusverse.AdminSession TO 'bv_web'@'%';
