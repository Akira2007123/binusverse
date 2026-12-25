-- Hak akun database layanan akun, bv_login (DATABASE_LOGIN_URL): hanya yang dibutuhkan
-- auth_service/. Dijalankan bersama akun-website.sql oleh `npm run db:setup`.
--
-- Akun ini tidak bisa membuat, mengganti nama, atau menghapus admin; itu memakai
-- DATABASE_ADMIN_URL lewat `npm run admin`.

REVOKE ALL ON ALL TABLES IN SCHEMA binusverse FROM bv_login;
GRANT USAGE ON SCHEMA binusverse TO bv_login;

GRANT SELECT ON binusverse."AdminUser" TO bv_login;
GRANT SELECT, UPDATE ON binusverse."AdminCredential" TO bv_login;
GRANT SELECT, INSERT, DELETE ON binusverse."AdminSession" TO bv_login;

-- Data pengunjung bisa ditambah dan dihapus, tapi tidak diubah.
GRANT SELECT, INSERT, DELETE ON binusverse."Visitor" TO bv_login;
GRANT SELECT, INSERT, UPDATE ON binusverse."VisitorCredential" TO bv_login;
GRANT SELECT, INSERT ON binusverse."VisitorConsent" TO bv_login;
GRANT SELECT, INSERT, DELETE ON binusverse."VisitorSession" TO bv_login;
GRANT SELECT, INSERT, UPDATE, DELETE ON binusverse."VisitorCode" TO bv_login;

-- Pesan hanya bisa ditambah dan ditandai sudah dibaca. Ikut terhapus bersama akunnya.
GRANT SELECT, INSERT ON binusverse."SupportMessage" TO bv_login;
GRANT UPDATE (read_at, updated_at) ON binusverse."SupportMessage" TO bv_login;

-- Pertanyaan ke Ariya ditambah oleh situsnya. Di sini hanya dibaca dan dihapus.
GRANT SELECT, DELETE ON binusverse."AssistantQuestion" TO bv_login;

GRANT SELECT, INSERT, DELETE ON binusverse."AuthAttempt" TO bv_login;

-- Catatan keamanan hanya bisa ditambah dan ditandai sudah dikirim. Isinya tidak bisa diubah atau
-- dihapus, jadi orang yang membobol situsnya tidak bisa menghilangkan jejaknya.
GRANT SELECT, INSERT ON binusverse."SecurityEvent" TO bv_login;
GRANT UPDATE (notified_at) ON binusverse."SecurityEvent" TO bv_login;

-- Perintah yang macet tidak boleh menahan koneksi pengunjung lain.
ALTER ROLE bv_login SET statement_timeout = '5s';
ALTER ROLE bv_login SET idle_in_transaction_session_timeout = '10s';
