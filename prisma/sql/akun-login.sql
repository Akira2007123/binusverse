-- Akun database untuk layanan akun di auth_service/ (DATABASE_LOGIN_URL), dengan hak minimum.
-- Caranya sama dengan akun-website.sql: jalankan sekali setelah migrasi, dan JANGAN
-- mengisi kata sandi asli di file ini. Langkahnya di docs/akun.md.
--
-- Akun ini tidak bisa membuat, mengganti nama, atau menghapus admin; itu memakai
-- DATABASE_ADMIN_URL lewat `npm run admin`.

CREATE USER IF NOT EXISTS 'bv_login'@'%' IDENTIFIED BY 'GANTI-KATA-SANDI-INI';

GRANT SELECT ON binusverse.AdminUser TO 'bv_login'@'%';
GRANT SELECT, UPDATE ON binusverse.AdminCredential TO 'bv_login'@'%';
GRANT SELECT, INSERT, DELETE ON binusverse.AdminSession TO 'bv_login'@'%';

-- Data pengunjung bisa ditambah dan dihapus, tapi tidak diubah.
GRANT SELECT, INSERT, DELETE ON binusverse.Visitor TO 'bv_login'@'%';
GRANT SELECT, INSERT, UPDATE ON binusverse.VisitorCredential TO 'bv_login'@'%';
GRANT SELECT, INSERT ON binusverse.VisitorConsent TO 'bv_login'@'%';
GRANT SELECT, INSERT, DELETE ON binusverse.VisitorSession TO 'bv_login'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON binusverse.VisitorCode TO 'bv_login'@'%';

GRANT SELECT, INSERT, DELETE ON binusverse.AuthAttempt TO 'bv_login'@'%';
