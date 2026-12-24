"""Koneksi MySQL. Aturannya sama dengan src/server/createPrisma.ts."""

import ssl
from urllib.parse import unquote, urlsplit

import certifi
import pymysql

_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


class DatabaseSettingsError(pymysql.err.MySQLError):
    """DATABASE_LOGIN_URL atau DATABASE_CA_CERT salah isi."""


def connect(url: str, ca: str | None = None) -> pymysql.Connection:
    """
    Alamatnya `mysql://pengguna:kata-sandi@host:port/database`. Di luar komputer sendiri
    koneksi selalu terenkripsi dan sertifikatnya diperiksa, apa pun isi alamatnya.
    """
    try:
        parts = urlsplit(url)
        port = parts.port or 3306
        if parts.scheme not in ("mysql", "mariadb") or not parts.hostname:
            raise ValueError
    except ValueError:  # galat aslinya bisa memuat potongan alamat
        raise DatabaseSettingsError("Alamat database harus diawali mysql://") from None
    tls = None
    if parts.hostname not in _LOCAL_HOSTS:
        tls = ssl.create_default_context(cafile=certifi.where())
        if ca:
            try:
                tls.load_verify_locations(cadata=ca.replace("\\n", "\n"))
            except (ssl.SSLError, ValueError) as cause:
                raise DatabaseSettingsError("DATABASE_CA_CERT tidak bisa dibaca") from cause
            # Sertifikat buatan penyedia sering tidak lengkap menurut aturan ketat Python 3.13.
            # Penerbit dan nama host-nya tetap diperiksa.
            tls.verify_flags &= ~ssl.VERIFY_X509_STRICT
    return pymysql.connect(
        host=parts.hostname,
        port=port,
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
