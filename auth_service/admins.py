"""Akun admin di database. Waktunya UTC, sama seperti Prisma."""

import re
import uuid

from psycopg import Cursor

from . import attempts, events, sessions, two_factor
from .passwords import hash_password
from .sessions import Accounts
from .settings import ADMIN_CODE_LIMIT, ADMIN_SESSION_HOURS

USERNAME = re.compile(r"[a-z0-9][a-z0-9._-]{2,31}")

ADMINS = Accounts(
    scope="masuk-admin",
    session_hours=ADMIN_SESSION_HOURS,
    find='SELECT id, password_hash FROM binusverse."AdminUser"'
    ' JOIN binusverse."AdminCredential" ON admin_id = id WHERE username = %s',
    lock='SELECT password_hash FROM binusverse."AdminCredential" WHERE admin_id = %s FOR UPDATE',
    rehash='UPDATE binusverse."AdminCredential" SET password_hash = %s,'
    " updated_at = timezone('UTC', now()) WHERE admin_id = %s",
    open='INSERT INTO binusverse."AdminSession"'
    " (id, admin_id, expires_at, created_at, updated_at)"
    " VALUES (%s, %s, timezone('UTC', now()) + make_interval(hours => %s),"
    " timezone('UTC', now()), timezone('UTC', now()))",
    current='SELECT admin_id FROM binusverse."AdminSession"'
    " WHERE id = %s AND expires_at > timezone('UTC', now())",
    close='DELETE FROM binusverse."AdminSession" WHERE id = %s',
    purge='DELETE FROM binusverse."AdminSession" WHERE id IN ('
    'SELECT id FROM binusverse."AdminSession"'
    " WHERE expires_at < timezone('UTC', now()) LIMIT 200)",
)

_CODE_SCOPE = "kode-admin"


def _check_password(cursor: Cursor, username: str, password: str) -> tuple[str, str]:
    """Kata sandi yang benar bukan tebakan, jadi tidak ikut mengunci; kodenya dihitung sendiri."""
    checked = sessions.check_password(cursor, ADMINS, username, password)
    sessions.unlock(cursor, ADMINS, username)
    return checked


def ask_code(cursor: Cursor, username: str, password: str) -> dict | None:
    """
    Langkah pertama: kata sandinya benar. Isinya kunci baru untuk dipasang di HP, atau None bila
    sudah terpasang dan tinggal memasukkan kodenya.
    """
    admin_id, _ = _check_password(cursor, username, password)
    return two_factor.set_up(cursor, admin_id, username)


def log_in(cursor: Cursor, username: str, password: str, code: str, old_token: str | None) -> str:
    """
    Langkah kedua. Kode yang salah dihitung terpisah, dan hanya setelah kata sandinya benar, jadi
    orang yang tidak tahu kata sandinya tidak bisa mengunci pemiliknya seharian.
    """
    checked = _check_password(cursor, username, password)
    attempts.reserve(cursor, _CODE_SCOPE, username, ADMIN_CODE_LIMIT, 24 * 60, "CODE_LOCKED")

    def confirm() -> None:
        if two_factor.confirm(cursor, checked[0], code):
            events.record(cursor, "two_factor_on", username)
        events.record(cursor, "admin_login", username)

    token = sessions.start(cursor, ADMINS, username, password, checked, old_token, confirm)
    attempts.clear(cursor, _CODE_SCOPE, username)
    return token


def username_of(cursor: Cursor, admin_id: str) -> str:
    cursor.execute('SELECT username FROM binusverse."AdminUser" WHERE id = %s', (admin_id,))
    return cursor.fetchone()[0]


# --- Hanya untuk perintah `npm run admin`, memakai akun database admin. ---


def create_admin(cursor: Cursor, username: str, password: str) -> None:
    admin_id = str(uuid.uuid4())
    cursor.execute(
        'INSERT INTO binusverse."AdminUser" (id, username, created_at, updated_at)'
        " VALUES (%s, %s, timezone('UTC', now()), timezone('UTC', now()))",
        (admin_id, username),
    )
    cursor.execute(
        'INSERT INTO binusverse."AdminCredential" (admin_id, password_hash, created_at, updated_at)'
        " VALUES (%s, %s, timezone('UTC', now()), timezone('UTC', now()))",
        (admin_id, hash_password(password)),
    )


def change_password(cursor: Cursor, username: str, password: str) -> None:
    """Semua sesi akun ini ikut dikeluarkan, dan kunciannya dibuka."""
    cursor.execute(
        'UPDATE binusverse."AdminCredential" SET password_hash = %s,'
        " updated_at = timezone('UTC', now())"
        ' FROM binusverse."AdminUser" WHERE id = admin_id AND username = %s',
        (hash_password(password), username),
    )
    cursor.execute(
        'DELETE FROM binusverse."AdminSession" AS session USING binusverse."AdminUser" AS admin'
        " WHERE admin.id = session.admin_id AND admin.username = %s",
        (username,),
    )
    sessions.unlock(cursor, ADMINS, username)
    attempts.clear(cursor, _CODE_SCOPE, username)


def delete_admin(cursor: Cursor, username: str) -> None:
    """Kata sandi dan sesinya ikut terhapus lewat foreign key."""
    with cursor.connection.transaction():
        # Kata sandinya dulu: urutan kuncinya sama dengan log_in().
        cursor.execute(
            'DELETE FROM binusverse."AdminCredential" USING binusverse."AdminUser" AS admin'
            " WHERE admin.id = admin_id AND admin.username = %s",
            (username,),
        )
        cursor.execute('DELETE FROM binusverse."AdminUser" WHERE username = %s', (username,))


def list_admins(cursor: Cursor) -> list[str]:
    cursor.execute('SELECT username FROM binusverse."AdminUser" ORDER BY username')
    return [username for (username,) in cursor.fetchall()]
