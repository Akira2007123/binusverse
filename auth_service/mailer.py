"""
Email kode lewat akun Gmail pengelola (MAIL_USER dan MAIL_PASSWORD, sandi aplikasi Google).
Penyedia lain bisa dipakai dengan mengisi MAIL_HOST, asal menerima port 465.

Isi email tidak pernah memuat isian formulir. Kalau nama ikut ditulis, formulir pendaftaran bisa
dipakai orang untuk mengirim pesan atau tautan penipuan ke email siapa saja.
"""

import os
import smtplib
import ssl
import sys
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

import certifi

from . import settings

_FOOTER = (
    "BINUSVERSE adalah proyek independen mahasiswa, bukan layanan resmi BINUS University.\n"
    "Balas email ini untuk menghubungi pengelolanya."
)
_IGNORE = "Kalau bukan kamu yang meminta, abaikan saja. Jangan berikan kodenya kepada siapa pun."


class MailSettingsError(OSError):
    """MAIL_USER atau MAIL_PASSWORD belum diisi."""


@dataclass(frozen=True)
class Mail:
    to: str
    subject: str
    text: str


def registration_code(to: str, code: str) -> Mail:
    return Mail(
        to,
        "Kode pendaftaran BINUSVERSE",
        f"Kode pendaftaranmu: {code}\n\nMasukkan di halaman pendaftaran yang masih terbuka."
        f" Kodenya berlaku {settings.CODE_MINUTES} menit.\n\n{_IGNORE}\n\n{_FOOTER}\n",
    )


def already_registered(to: str) -> Mail:
    return Mail(
        to,
        "Emailmu sudah punya akun BINUSVERSE",
        "Ada yang mendaftar di BINUSVERSE dengan email ini, padahal akunnya sudah ada."
        " Kalau itu kamu, langsung login saja, atau pakai Lupa kata sandi."
        f" Kalau bukan, abaikan saja; akunmu tidak berubah.\n\n{_FOOTER}\n",
    )


def reset_code(to: str, code: str) -> Mail:
    return Mail(
        to,
        "Kode ganti kata sandi BINUSVERSE",
        f"Kode untuk mengganti kata sandimu: {code}\n\nKodenya berlaku"
        f" {settings.CODE_MINUTES} menit.\n\n{_IGNORE}\n\n{_FOOTER}\n",
    )


def not_registered(to: str) -> Mail:
    return Mail(
        to,
        "Email ini belum punya akun BINUSVERSE",
        "Ada yang meminta ganti kata sandi BINUSVERSE untuk email ini, tapi akunnya belum ada."
        " Kalau itu kamu, coba email lain atau daftar dulu. Kalau bukan, abaikan saja."
        f"\n\n{_FOOTER}\n",
    )


def security_notice(lines: list[str]) -> Mail:
    """Untuk pengelola: NOTIFY_EMAIL, atau kotak masuk pengirimnya sendiri."""
    return Mail(
        _setting("NOTIFY_EMAIL") or _setting("MAIL_USER"),
        "Catatan keamanan BINUSVERSE",
        "Yang baru tercatat:\n\n"
        + "".join(f"- {line}\n" for line in lines)
        + "\nKalau ada login admin yang bukan kamu, segera ganti kata sandinya. Di laptop, dari"
        " folder binusverse: npm run admin -- sandi <nama akun>. Semua sesinya ikut dikeluarkan."
        " Kalau muncul 'uv' is not recognized, jalankan dulu: winget install --id astral-sh.uv -e,"
        " lalu buka CMD baru."
        "\n\nDaftar lengkapnya ada di website admin, bagian Catatan keamanan.\n",
    )


def new_message(visitor_id: int) -> Mail:
    """Untuk pengelola. Isi pesannya tidak ikut, sama seperti isian formulir lain."""
    return Mail(
        _setting("NOTIFY_EMAIL") or _setting("MAIL_USER"),
        "Pesan baru di Support BINUSVERSE",
        f"Pendaftar dengan ID {visitor_id} mengirim pesan lewat chat Support. Baca dan balas di"
        " website admin, bagian Pesan.\n\nPesan berikutnya dari orang yang sama dalam satu jam"
        " ini tidak dikabarkan lagi.\n",
    )


def _setting(name: str) -> str:
    """Spasi dibuang: Google menampilkan sandi aplikasi dengan spasi, dan sering ikut tersalin."""
    return "".join(os.environ.get(name, "").split())


def account() -> tuple[str, str] | None:
    """
    Dipanggil juga sebelum data pendaftar disimpan, karena tanpa akun email datanya percuma.
    None hanya di komputer sendiri: suratnya cukup tampil di terminal.
    """
    user, password = _setting("MAIL_USER"), _setting("MAIL_PASSWORD")
    if user and password:
        return user, password
    if settings.local:
        return None
    raise MailSettingsError("MAIL_USER dan MAIL_PASSWORD belum diisi")


def send(mail: Mail) -> None:
    sender = account()
    if not sender:
        print(f"--- {mail.subject}\n{mail.text}---\n", end="", file=sys.stderr, flush=True)
        return
    user, password = sender
    message = EmailMessage()
    message["From"] = f"BINUSVERSE <{user}>"
    message["To"] = mail.to
    message["Subject"] = mail.subject
    message["Date"] = formatdate()
    message["Message-ID"] = make_msgid(domain="gmail.com")
    message["Auto-Submitted"] = "auto-generated"
    message.set_content(mail.text)
    context = ssl.create_default_context(cafile=certifi.where())
    host = _setting("MAIL_HOST") or "smtp.gmail.com"
    with smtplib.SMTP_SSL(host, settings.MAIL_PORT, timeout=8, context=context) as server:
        server.login(user, password)
        server.send_message(message)
