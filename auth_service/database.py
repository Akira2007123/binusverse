"""Koneksi MySQL. Aturannya sama dengan src/server/createPrisma.ts."""

import ssl
from urllib.parse import unquote, urlsplit

import certifi
import pymysql

_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def connect(url: str, ca: str | None = None) -> pymysql.Connection:
    """
    Alamatnya `mysql://pengguna:kata-sandi@host:port/database`. Di luar komputer sendiri
    koneksi selalu terenkripsi dan sertifikatnya diperiksa, apa pun isi alamatnya.
    """
    parts = urlsplit(url)
    if parts.scheme not in ("mysql", "mariadb") or not parts.hostname:
        raise ValueError("Alamat database harus diawali mysql://")
    tls = None
    if parts.hostname not in _LOCAL_HOSTS:
        tls = ssl.create_default_context(cafile=certifi.where())
        if ca:
            tls.load_verify_locations(cadata=ca.replace("\\n", "\n"))
    return pymysql.connect(
        host=parts.hostname,
        port=parts.port or 3306,
        user=unquote(parts.username or ""),
        password=unquote(parts.password or ""),
        database=unquote(parts.path[1:]),
        ssl=tls,
        charset="utf8mb4",
        autocommit=True,
        connect_timeout=3,
        read_timeout=5,
        write_timeout=5,
    )
