"""Masuk, keluar, dan sesi. Admin dan pengunjung memakai alur yang sama di tabel berbeda."""

import contextlib
import re
import secrets
from dataclasses import dataclass

from pymysql.cursors import Cursor
from pymysql.err import OperationalError

from . import attempts
from .errors import ApiError
from .passwords import hash_password, needs_rehash, verify_password
from .settings import LOGIN_LIMIT, LOGIN_WINDOW_MINUTES

TOKEN = re.compile(r"[A-Za-z0-9_-]{43}")


@dataclass(frozen=True)
class Accounts:
    """SQL satu jenis akun. Selalu teks tetap; isian pengunjung hanya masuk lewat %s."""

    scope: str
    session_hours: int
    find: str  # nama akun -> id, hash
    lock: str  # id -> hash, barisnya dikunci
    rehash: str  # hash, id
    open: str  # id sesi, id akun, umur (jam)
    current: str  # id sesi -> id akun
    close: str  # id sesi
    purge: str


def check_password(
    cursor: Cursor, accounts: Accounts, key: str, password: str, scope: str | None = None
) -> tuple[str, str]:
    """
    Id akun dan hash-nya bila cocok. Akun yang tidak ada dijawab sama persis. `scope` lain berarti
    jatah tebakan lain, untuk yang sudah masuk.
    """
    attempt = attempts.reserve(
        cursor, scope or accounts.scope, key, LOGIN_LIMIT, LOGIN_WINDOW_MINUTES, "ACCOUNT_LOCKED"
    )
    cursor.execute(accounts.find, (key,))
    account_id, stored_hash = cursor.fetchone() or (None, None)
    try:
        matches = verify_password(stored_hash, password)
    except ApiError:
        # Server penuh, kata sandinya belum diperiksa: bukan tebakan.
        attempts.forget(cursor, attempt)
        raise
    if not matches:
        raise ApiError("INVALID_CREDENTIALS")
    return account_id, stored_hash


def open_session(cursor: Cursor, accounts: Accounts, account_id: str) -> str:
    """Token sesi baru untuk cookie. Database hanya menyimpan SHA-256-nya."""
    token = secrets.token_urlsafe(32)
    cursor.execute(accounts.open, (attempts.sha256(token), account_id, accounts.session_hours))
    return token


def log_in(
    cursor: Cursor, accounts: Accounts, key: str, password: str, old_token: str | None
) -> str:
    account_id, stored_hash = check_password(cursor, accounts, key, password)
    new_hash = hash_password(password) if needs_rehash(stored_hash) else stored_hash
    with contextlib.suppress(OperationalError):
        cursor.execute(accounts.purge)

    # Kata sandinya bisa saja diganti selama hash tadi dihitung. Barisnya dikunci dan dicek lagi,
    # supaya kata sandi lama tidak menghasilkan sesi baru setelah semua sesi dikeluarkan.
    connection = cursor.connection
    connection.begin()
    cursor.execute(accounts.lock, (account_id,))
    if cursor.fetchone() != (stored_hash,):
        connection.rollback()
        raise ApiError("INVALID_CREDENTIALS")
    if new_hash != stored_hash:
        cursor.execute(accounts.rehash, (new_hash, account_id))
    log_out(cursor, accounts, old_token)
    token = open_session(cursor, accounts, account_id)
    connection.commit()
    attempts.clear(cursor, accounts.scope, key)
    return token


def log_out(cursor: Cursor, accounts: Accounts, token: str | None) -> None:
    if token and TOKEN.fullmatch(token):
        cursor.execute(accounts.close, (attempts.sha256(token),))


def require(cursor: Cursor, accounts: Accounts, token: str | None) -> str:
    """Id pemilik sesi yang masih berlaku."""
    if token and TOKEN.fullmatch(token):
        cursor.execute(accounts.current, (attempts.sha256(token),))
        if row := cursor.fetchone():
            return row[0]
    raise ApiError("SIGNED_OUT")
