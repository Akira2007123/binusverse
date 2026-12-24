"""Batas percobaan di database: tebakan kata sandi dan jumlah email yang dikirim."""

import contextlib
import hashlib
import uuid

from psycopg import Cursor, Error

from .errors import ApiError

PURGE = (
    'DELETE FROM binusverse."AuthAttempt" WHERE id IN (SELECT id FROM binusverse."AuthAttempt"'
    " WHERE created_at < timezone('UTC', now()) - interval '1 day' LIMIT 200)"
)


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
    with contextlib.suppress(Error):
        cursor.execute(PURGE)
    cursor.execute(
        'INSERT INTO binusverse."AuthAttempt" (id, attempt_key, created_at, updated_at)'
        " VALUES (%s, %s, timezone('UTC', now()), timezone('UTC', now()))",
        (attempt, key),
    )
    cursor.execute(
        'SELECT count(*) FROM binusverse."AuthAttempt" WHERE attempt_key = %s'
        " AND created_at >= timezone('UTC', now()) - make_interval(mins => %s)",
        (key, minutes),
    )
    if cursor.fetchone()[0] > limit:
        forget(cursor, attempt)
        raise ApiError(error, retry_after=minutes * 60)
    return attempt


def forget(cursor: Cursor, attempt: str) -> None:
    cursor.execute('DELETE FROM binusverse."AuthAttempt" WHERE id = %s', (attempt,))


def clear(cursor: Cursor, scope: str, subject: str) -> None:
    cursor.execute(
        'DELETE FROM binusverse."AuthAttempt" WHERE attempt_key = %s', (_key(scope, subject),)
    )
