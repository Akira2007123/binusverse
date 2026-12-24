"""Akun admin di MySQL. Waktunya UTC, sama seperti Prisma."""

import re
import uuid

from pymysql.cursors import Cursor

from . import attempts
from .passwords import hash_password
from .sessions import Accounts
from .settings import ADMIN_SESSION_HOURS

USERNAME = re.compile(r"[a-z0-9][a-z0-9._-]{2,31}")

ADMINS = Accounts(
    scope="masuk-admin",
    session_hours=ADMIN_SESSION_HOURS,
    find="SELECT AdminUser.id, AdminCredential.password_hash FROM AdminUser"
    " JOIN AdminCredential ON AdminCredential.admin_id = AdminUser.id"
    " WHERE AdminUser.username = %s",
    lock="SELECT password_hash FROM AdminCredential WHERE admin_id = %s FOR UPDATE",
    rehash="UPDATE AdminCredential SET password_hash = %s, updated_at = UTC_TIMESTAMP(3)"
    " WHERE admin_id = %s",
    open="INSERT INTO AdminSession (id, admin_id, expires_at, created_at, updated_at)"
    " VALUES (%s, %s, UTC_TIMESTAMP(3) + INTERVAL %s HOUR, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
    current="SELECT admin_id FROM AdminSession WHERE id = %s AND expires_at > UTC_TIMESTAMP(3)",
    close="DELETE FROM AdminSession WHERE id = %s",
    purge="DELETE FROM AdminSession WHERE expires_at < UTC_TIMESTAMP(3) LIMIT 200",
)

# --- Hanya untuk perintah `npm run admin`, memakai akun database admin. ---


def create_admin(cursor: Cursor, username: str, password: str) -> None:
    admin_id = str(uuid.uuid4())
    cursor.execute(
        "INSERT INTO AdminUser (id, username, created_at, updated_at)"
        " VALUES (%s, %s, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
        (admin_id, username),
    )
    cursor.execute(
        "INSERT INTO AdminCredential (admin_id, password_hash, created_at, updated_at)"
        " VALUES (%s, %s, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
        (admin_id, hash_password(password)),
    )


def change_password(cursor: Cursor, username: str, password: str) -> None:
    """Semua sesi akun ini ikut dikeluarkan, dan kunciannya dibuka."""
    cursor.execute(
        "UPDATE AdminCredential JOIN AdminUser ON AdminUser.id = AdminCredential.admin_id"
        " SET AdminCredential.password_hash = %s, AdminCredential.updated_at = UTC_TIMESTAMP(3)"
        " WHERE AdminUser.username = %s",
        (hash_password(password), username),
    )
    cursor.execute(
        "DELETE AdminSession FROM AdminSession JOIN AdminUser"
        " ON AdminUser.id = AdminSession.admin_id WHERE AdminUser.username = %s",
        (username,),
    )
    attempts.clear(cursor, ADMINS.scope, username)


def delete_admin(cursor: Cursor, username: str) -> None:
    """Kata sandi dan sesinya ikut terhapus lewat foreign key."""
    cursor.execute("DELETE FROM AdminUser WHERE username = %s", (username,))


def list_admins(cursor: Cursor) -> list[str]:
    cursor.execute("SELECT username FROM AdminUser ORDER BY username")
    return [username for (username,) in cursor.fetchall()]
