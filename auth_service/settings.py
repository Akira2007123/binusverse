"""Angka pengaturan layanan akun, dikumpulkan di sini supaya mudah ditinjau."""

import os

ADMIN_SESSION_HOURS = 8
# Disalin ke src/lib/signedIn.ts, dan tertulis di pemberitahuan privasi.
VISITOR_SESSION_HOURS = 7 * 24

# Tebakan kata sandi per akun, dihitung di database, jadi berlaku di semua server.
LOGIN_LIMIT = 10
LOGIN_WINDOW_MINUTES = 15
# Kata sandi pengunjung boleh yang mudah ditebak, jadi tebakannya juga dibatasi per 24 jam.
# Pemiliknya bisa masuk lagi lewat Lupa kata sandi.
VISITOR_LOGIN_LIMIT_PER_DAY = 100

# Kode verifikasi lewat email. Dua yang pertama disalin ke src/components/account/CodeStep.tsx dan
# src/lib/pendingCode.ts, dan tertulis di src/content/account.ts.
CODE_DIGITS = 8
CODE_MINUTES = 15
CODE_TRIES = 5

# Email yang boleh diminta dari satu jaringan dalam satu jam, dihitung di memori server.
# Satu WiFi sekolah adalah satu jaringan; naikkan yang pertama untuk acara besar.
MAILS_PER_NETWORK = 60
MAILS_PER_NETWORK_AND_ADDRESS = 5
# Dari semua jaringan, dihitung di database. Yang per jam lebih longgar, supaya satu jaringan
# tidak bisa menghabiskannya. Yang per hari menjaga jatah seluruh situs, tapi bisa dihabiskan
# satu jaringan dalam beberapa jam.
MAILS_PER_ADDRESS = 15
MAILS_PER_ADDRESS_PER_DAY = 20
# Seluruh situs dalam sehari, bersama-sama di bawah jatah akun Gmail biasa. Dipisah, supaya
# banjir pendaftaran tidak ikut menutup ganti kata sandi.
MAILS_PER_DAY = {"umum": 300, "akun": 100}

# Chat menu Support: panjang satu pesan, dan (jumlah pesan, menit) untuk satu akun. Kolom `body`
# di tabelnya dan MESSAGE_LENGTH di src/content/support.ts sama panjangnya.
MESSAGE_LENGTH = 1_000
MESSAGE_LIMITS = ((20, 10), (100, 24 * 60))
# Permintaan chat dari satu akun, di memori server. Chat yang terbuka memeriksa 6 kali per menit.
CHATS_PER_MINUTE = 40
# Email "ada pesan baru" ke pengelola, sekian per hari dari semua pengunjung, supaya chat yang
# ramai tidak menghabiskan jatah email kode. Dari satu pengunjung paling banyak satu per jam.
MESSAGE_MAILS_PER_DAY = 50

# Cukup untuk satu pesan yang semuanya emoji (4 byte).
MAX_BODY_BYTES = 4_096

# Admin diingatkan lewat email bila selama ini tidak ada cadangan database baru.
BACKUP_REMINDER_DAYS = 7

# Admin memakai panjang minimum NIST SP 800-63B-4 untuk kata sandi tanpa faktor kedua. Kata sandi
# pengunjung lebih pendek, tapi wajib berisi empat jenis karakter (passwords.py).
ADMIN_PASSWORD_MIN = 15
VISITOR_PASSWORD_MIN = 8
PASSWORD_MAX = 128

# Dicatat di VisitorConsent. Ganti setiap kali isi src/content/privacy.ts berubah artinya.
POLICY_VERSION = "2026-12-25.5"

MAIL_PORT = 465


def registration_open() -> bool:
    """Variabel yang sama dengan situsnya (src/lib/authApi.ts), jadi keduanya tidak berselisih."""
    return os.environ.get("NEXT_PUBLIC_ACCOUNTS") == "1"


def serves(route: str) -> bool:
    """
    SITE_MODE, artinya di src/lib/siteMode.ts. Diperiksa di sini juga, karena di Vercel alamat
    layanan ini tidak melewati Next.js.
    """
    mode = os.environ.get("SITE_MODE")
    for_admin = route.startswith("admin/")
    return for_admin if mode == "admin" else not (for_admin and mode == "publik")


# Diisi True hanya oleh `npm run admin -- server`. `local`: galat lengkap dan isi email tampil
# di terminal. `dev_cookies`: tidak semua browser menerima cookie Secure di http://localhost.
# Bawaannya yang aman.
local = False
dev_cookies = False
