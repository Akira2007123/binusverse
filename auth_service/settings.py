"""Angka pengaturan layanan akun, dikumpulkan di sini supaya mudah ditinjau."""

ADMIN_SESSION_HOURS = 8
VISITOR_SESSION_HOURS = 7 * 24

# Tebakan kata sandi per akun, dihitung di database, jadi berlaku di semua server.
LOGIN_LIMIT = 10
LOGIN_WINDOW_MINUTES = 15

# Kode verifikasi lewat email.
CODE_MINUTES = 15
CODE_TRIES = 5
MAILS_PER_ADDRESS_PER_HOUR = 5
# Seluruh situs, di bawah jatah harian akun Gmail biasa.
MAILS_PER_DAY = 400

MAX_BODY_BYTES = 4_096

# Admin memakai panjang minimum NIST SP 800-63B-4 untuk kata sandi tanpa faktor kedua.
ADMIN_PASSWORD_MIN = 15
VISITOR_PASSWORD_MIN = 12
PASSWORD_MAX = 128

# Dicatat di VisitorConsent. Ganti setiap kali isi src/content/privacy.ts berubah artinya.
POLICY_VERSION = "2026-12-24"

MAIL_HOST = "smtp.gmail.com"
MAIL_PORT = 465

# Diisi True hanya oleh `npm run admin -- server`. `local`: galat lengkap dan isi email tampil
# di terminal. `dev_cookies`: tidak semua browser menerima cookie Secure di http://localhost.
# Bawaannya yang aman.
local = False
dev_cookies = False
