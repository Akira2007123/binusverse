"""
Verifikasi dua langkah untuk admin: kode 6 angka dari aplikasi authenticator di HP (TOTP,
RFC 6238). Wajib. Kode QR-nya tampil di login pertama, dan yang memasangnya harus sudah tahu
kata sandinya.

HP hilang: hapus baris admin itu di tabel AdminTwoFactor, lalu login berikutnya menampilkan kode
QR baru.
"""

import base64
import hmac
import secrets
import time
from itertools import groupby
from urllib.parse import quote, urlencode

import segno
from psycopg import Cursor

from .errors import ApiError

_ISSUER = "BINUSVERSE Admin"
# Bawaan semua aplikasi authenticator: SHA-1, 6 angka, ganti tiap 30 detik.
_SECONDS = 30
_DIGITS = 6


def code_at(secret: str, step: int) -> str:
    digest = hmac.digest(base64.b32decode(secret), step.to_bytes(8), "sha1")
    offset = digest[-1] & 0x0F
    number = int.from_bytes(digest[offset : offset + 4]) & 0x7FFF_FFFF
    return f"{number % 10**_DIGITS:0{_DIGITS}d}"


def _qr_path(text: str) -> dict:
    """Bentuk QR sebagai `d` untuk satu <path> SVG. Dibuat di sini, bukan oleh layanan lain."""
    rows = list(segno.make(text, error="m").matrix_iter(border=4))
    path = ""
    for y, row in enumerate(rows):
        x = 0
        for dark, run in groupby(row):
            width = len(list(run))
            path += f"M{x} {y}h{width}v1h-{width}z" if dark else ""
            x += width
    return {"size": len(rows), "path": path}


def set_up(cursor: Cursor, admin_id: str, username: str) -> dict | None:
    """
    Kunci baru untuk dipasang di HP, atau None bila sudah terpasang. Selalu diganti sampai kode
    pertamanya benar, jadi kunci yang pernah dilihat orang lain di layar ini tidak berguna lagi.
    """
    secret = base64.b32encode(secrets.token_bytes(20)).decode()
    cursor.execute(
        'INSERT INTO binusverse."AdminTwoFactor" AS saved'
        " (admin_id, secret, created_at, updated_at)"
        " VALUES (%s, %s, timezone('UTC', now()), timezone('UTC', now()))"
        " ON CONFLICT (admin_id) DO UPDATE"
        " SET secret = excluded.secret, updated_at = excluded.updated_at"
        " WHERE saved.confirmed_at IS NULL",
        (admin_id, secret),
    )
    if not cursor.rowcount:
        return None
    label = quote(f"{_ISSUER}:{username}")
    uri = f"otpauth://totp/{label}?" + urlencode(
        {"secret": secret, "issuer": _ISSUER}, quote_via=quote
    )
    return {"secret": secret, "uri": uri, "qr": _qr_path(uri)}


def confirm(cursor: Cursor, admin_id: str, code: str) -> bool:
    """
    Menolak kode yang salah atau sudah dipakai. True bila ini kode pertama, yang mengaktifkannya.
    Dipanggil di dalam transaksi yang mengunci baris kata sandinya, jadi satu kode tidak bisa
    membuka dua sesi sekaligus.
    """
    cursor.execute(
        'SELECT secret, last_step, confirmed_at IS NULL FROM binusverse."AdminTwoFactor"'
        " WHERE admin_id = %s FOR UPDATE",
        (admin_id,),
    )
    secret, last_step, first = cursor.fetchone() or ("", 0, False)
    now = int(time.time()) // _SECONDS
    typed = "".join(code.split()).encode()
    # Satu kode sebelum dan sesudahnya ikut berlaku, karena jam HP bisa sedikit meleset.
    matching = [
        step
        for step in (now - 1, now, now + 1)
        if secret
        and step > last_step
        and hmac.compare_digest(code_at(secret, step).encode(), typed)
    ]
    if not matching:
        raise ApiError(
            "INVALID_CODE",
            field="code",
            message="Kodenya belum cocok. Pindai kode QR yang tampil sekarang, karena yang"
            " sebelumnya sudah tidak berlaku, lalu ketik kode terbaru."
            if first
            else "Kodenya salah atau sudah dipakai. Tunggu kode berikutnya di aplikasi.",
        )
    cursor.execute(
        'UPDATE binusverse."AdminTwoFactor" SET last_step = %s,'
        " confirmed_at = coalesce(confirmed_at, timezone('UTC', now())),"
        " updated_at = timezone('UTC', now()) WHERE admin_id = %s",
        (matching[0], admin_id),
    )
    return first
