"""
Email kode lewat akun Gmail pengelola (MAIL_USER dan MAIL_PASSWORD, sandi aplikasi Google).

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
from .errors import ApiError

_FOOTER = (
    "BINUSVERSE adalah proyek independen mahasiswa, bukan layanan resmi BINUS University.\n"
    "Balas email ini untuk menghubungi pengelolanya."
)
_IGNORE = "Kalau bukan kamu yang meminta, abaikan saja. Jangan berikan kodenya kepada siapa pun."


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
        " Kalau itu kamu, langsung masuk saja, atau pakai Lupa kata sandi."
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


def send(mail: Mail) -> None:
    user, password = os.environ.get("MAIL_USER"), os.environ.get("MAIL_PASSWORD")
    if not (user and password):
        if not settings.local:
            raise ApiError("MAIL_UNAVAILABLE")
        # Di komputer sendiri email tidak dikirim, cukup tampil di terminal.
        print(f"--- {mail.subject}\n{mail.text}---", file=sys.stderr, flush=True)
        return
    message = EmailMessage()
    message["From"] = f"BINUSVERSE <{user}>"
    message["To"] = mail.to
    message["Subject"] = mail.subject
    message["Date"] = formatdate()
    message["Message-ID"] = make_msgid(domain="gmail.com")
    message["Auto-Submitted"] = "auto-generated"
    message.set_content(mail.text)
    context = ssl.create_default_context(cafile=certifi.where())
    with smtplib.SMTP_SSL(
        settings.MAIL_HOST, settings.MAIL_PORT, timeout=8, context=context
    ) as server:
        # Google menampilkan sandi aplikasi dengan spasi, dan spasinya sering ikut tersalin.
        server.login(user, password.replace(" ", ""))
        server.send_message(message)
