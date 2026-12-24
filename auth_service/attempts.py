"""Batas percobaan di MySQL: tebakan kata sandi dan jumlah email yang dikirim."""

import contextlib
import hashlib
import uuid

from pymysql.cursors import Cursor
from pymysql.err import OperationalError

from .errors import ApiError


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def _key(scope: str, subject: str) -> str:
    """Nama akun atau email tidak disimpan mentah, hanya sidiknya."""
    return sha256(f"{scope}:{subject}")


def reserve(cursor: Cursor, scope: str, subject: str, limit: int, minutes: int, error: str) -> str:
    """
    Percobaan dicatat dulu, baru dihitung. Kalau dihitung dulu, puluhan tebakan yang datang
    serentak semuanya lolos. Yang ditolak tidak ikut dihitung, jadi kunciannya pasti terbuka lagi.
    """
    attempt, key = str(uuid.uuid4()), _key(scope, subject)
    # Dua penghapusan serentak bisa saling mengunci; dicoba lagi di permintaan berikutnya.
    with contextlib.suppress(OperationalError):
        cursor.execute(
            "DELETE FROM AuthAttempt WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY LIMIT 200"
        )
    cursor.execute(
        "INSERT INTO AuthAttempt (id, attempt_key, created_at, updated_at)"
        " VALUES (%s, %s, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
        (attempt, key),
    )
    cursor.execute(
        "SELECT COUNT(*) FROM AuthAttempt"
        " WHERE attempt_key = %s AND created_at >= UTC_TIMESTAMP(3) - INTERVAL %s MINUTE",
        (key, minutes),
    )
    if cursor.fetchone()[0] > limit:
        forget(cursor, attempt)
        raise ApiError(error, retry_after=minutes * 60)
    return attempt


def forget(cursor: Cursor, attempt: str) -> None:
    cursor.execute("DELETE FROM AuthAttempt WHERE id = %s", (attempt,))


def clear(cursor: Cursor, scope: str, subject: str) -> None:
    cursor.execute("DELETE FROM AuthAttempt WHERE attempt_key = %s", (_key(scope, subject),))
