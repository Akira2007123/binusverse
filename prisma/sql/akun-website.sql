-- Hak akun database website, bv_web (DATABASE_URL): hanya yang dibutuhkan.
-- Dijalankan oleh `npm run db:setup`, dan boleh diulang. Akunnya sendiri dibuat di
-- prisma/accounts.ts, jadi tidak ada kata sandi di file ini.
--
-- Isi kampus hanya bisa dibaca. Sesi dan kejadian bisa ditambah; hanya sesi yang
-- bisa dihapus (untuk membuang sesi lama, kejadiannya ikut lewat foreign key).
-- Akun ini tidak bisa mengubah tabel atau mengubah baris yang sudah ada.

REVOKE ALL ON ALL TABLES IN SCHEMA binusverse FROM bv_web;
GRANT USAGE ON SCHEMA binusverse TO bv_web;

GRANT SELECT ON binusverse."CampusZone" TO bv_web;
GRANT SELECT ON binusverse."Hotspot" TO bv_web;
GRANT SELECT ON binusverse."TourCheckpoint" TO bv_web;
GRANT SELECT ON binusverse."Asset" TO bv_web;
GRANT SELECT ON binusverse."GuideCategory" TO bv_web;
GRANT SELECT ON binusverse."GuideOption" TO bv_web;

GRANT SELECT, INSERT, DELETE ON binusverse."AnonymousSession" TO bv_web;
GRANT SELECT, INSERT ON binusverse."TourEvent" TO bv_web;
GRANT SELECT, INSERT ON binusverse."AttendanceDemo" TO bv_web;
GRANT SELECT, INSERT ON binusverse."GuideSelection" TO bv_web;

-- Pertanyaan ke Ariya hanya bisa ditambah; yang membacanya akun di akun-login.sql.
GRANT INSERT ON binusverse."AssistantQuestion" TO bv_web;

-- Memeriksa cookie admin dan pengunjung. Dari tabel pengunjung hanya dua kolom ini: cukup
-- untuk tahu sesinya masih berlaku, tidak untuk tahu siapa pemiliknya. AdminCredential (hash
-- kata sandi) dan data pengunjung lainnya hanya untuk akun di akun-login.sql.
GRANT SELECT (id, expires_at) ON binusverse."VisitorSession" TO bv_web;
GRANT SELECT ON binusverse."AdminUser" TO bv_web;
GRANT SELECT ON binusverse."AdminSession" TO bv_web;

-- Perintah yang macet tidak boleh menahan koneksi pengunjung lain.
ALTER ROLE bv_web SET statement_timeout = '5s';
ALTER ROLE bv_web SET idle_in_transaction_session_timeout = '10s';
