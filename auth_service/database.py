"""Koneksi PostgreSQL. Aturannya sama dengan src/server/createPrisma.ts."""

import os
import tempfile
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime
from functools import cache
from typing import Any
from urllib.parse import unquote, urlsplit

import certifi
import psycopg

from .errors import ApiError

_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
# Detik. Sedikit di atas statement_timeout kedua akun, supaya PostgreSQL sempat membatalkan sendiri.
_READ_TIMEOUT = 7


class DatabaseSettingsError(psycopg.OperationalError):
    """DATABASE_LOGIN_URL salah isi."""


class _Connection(psycopg.Connection):
    """Tanpa batas ini, pooler yang tidak menjawab ditunggu sampai Vercel mematikan fungsinya."""

    def wait(self, gen: Any, interval: float = 0.1, timeout: float | None = None) -> Any:
        try:
            return super().wait(gen, interval, timeout or _READ_TIMEOUT)
        except psycopg.OperationalError as error:
            if not error.sqlstate:  # bukan jawaban PostgreSQL, jadi rollback jangan ikut menunggu
                self.pgconn.finish()
            raise


@cache
def _certificate_file(ca: str) -> str:
    """Driver hanya menerima CA sebagai file."""
    with tempfile.NamedTemporaryFile("w", prefix="bv-ca-", suffix=".pem", delete=False) as file:
        file.write(ca.replace("\\n", "\n"))
    return file.name


def connect(url: str, ca: str | None = None) -> psycopg.Connection:
    """
    Alamatnya `postgresql://pengguna:kata-sandi@host:port/database`. Di luar komputer sendiri
    koneksi selalu terenkripsi dan sertifikatnya diperiksa, apa pun isi alamatnya.
    """
    try:
        parts = urlsplit(url)
        port = parts.port or 5432
        if parts.scheme not in ("postgresql", "postgres") or not parts.hostname:
            raise ValueError
    except ValueError:  # galat aslinya bisa memuat potongan alamat
        raise DatabaseSettingsError("Alamat database harus diawali postgresql://") from None
    tls = {"sslmode": "disable"}
    if parts.hostname not in _LOCAL_HOSTS:
        root = _certificate_file(ca) if ca else certifi.where()
        tls = {"sslmode": "verify-full", "sslrootcert": root}
    return _Connection.connect(
        host=parts.hostname,
        port=port,
        user=unquote(parts.username or ""),
        password=unquote(parts.password or ""),
        dbname=unquote(parts.path[1:]),
        autocommit=True,
        # Pooler Supabase di port 6543 membagi koneksi per transaksi, jadi tidak bisa menyimpan
        # prepared statement. Nilai tetap dikirim terpisah dari perintahnya.
        prepare_threshold=None,
        connect_timeout=3,
        tcp_user_timeout=5_000,
        **tls,
    )


@contextmanager
def database() -> Iterator[psycopg.Cursor]:
    """Koneksi akun bv_login, untuk satu permintaan."""
    url = os.environ.get("DATABASE_LOGIN_URL")
    if not url:
        raise ApiError("DATABASE_UNAVAILABLE")
    # Bentuk biner memaksa satu perintah per kiriman, juga untuk perintah tanpa parameter.
    with (
        connect(url, os.environ.get("DATABASE_CA_CERT")) as link,
        link.cursor(binary=True) as cursor,
    ):
        yield cursor


def as_json(row: tuple, names: tuple[str, ...]) -> dict:
    """Satu baris untuk jawaban JSON. Waktunya UTC."""
    return {
        name: f"{value.isoformat(timespec='seconds')}Z" if isinstance(value, datetime) else value
        for name, value in zip(names, row, strict=True)
    }
