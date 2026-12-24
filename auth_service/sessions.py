"""Masuk, keluar, dan sesi. Admin dan pengunjung memakai alur yang sama di tabel berbeda."""

import contextlib
import re
import secrets
from collections.abc import Callable
from dataclasses import dataclass

from psycopg import Cursor, Error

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
    daily_limit: int | None = None  # tebakan per 24 jam, selain batas per 15 menit


def check_password(
    cursor: Cursor, accounts: Accounts, key: str, password: str
) -> tuple[str | int, str]:
    """Id akun dan hash-nya bila cocok. Akun yang tidak ada dijawab sama persis."""
    limits = [(accounts.scope, LOGIN_LIMIT, LOGIN_WINDOW_MINUTES, "ACCOUNT_LOCKED")]
    if accounts.daily_limit:
        limits.append((_daily(accounts), accounts.daily_limit, 24 * 60, "ACCOUNT_LOCKED_TODAY"))
    spent = []
    try:
        for scope, *limit in limits:
            spent.append(attempts.reserve(cursor, scope, key, *limit))
        cursor.execute(accounts.find, (key,))
        account_id, stored_hash = cursor.fetchone() or (None, None)
        matches = verify_password(stored_hash, password)
    except ApiError:
        # Terkunci atau server penuh, kata sandinya belum diperiksa: bukan tebakan.
        for attempt in spent:
            attempts.forget(cursor, attempt)
        raise
    if not matches:
        raise ApiError("INVALID_CREDENTIALS")
    return account_id, stored_hash


def open_session(cursor: Cursor, accounts: Accounts, account_id: str | int) -> str:
    """Token sesi baru untuk cookie. Database hanya menyimpan SHA-256-nya."""
    token = secrets.token_urlsafe(32)
    cursor.execute(accounts.open, (attempts.sha256(token), account_id, accounts.session_hours))
    return token


def log_in(
    cursor: Cursor, accounts: Accounts, key: str, password: str, old_token: str | None
) -> str:
    checked = check_password(cursor, accounts, key, password)
    return start(cursor, accounts, key, password, checked, old_token)


def start(
    cursor: Cursor,
    accounts: Accounts,
    key: str,
    password: str,
    checked: tuple[str | int, str],
    old_token: str | None,
    confirm: Callable[[], None] | None = None,
) -> str:
    """
    Sesi baru setelah check_password(). `confirm` memeriksa langkah kedua di transaksi yang sama;
    galatnya membatalkan login.
    """
    account_id, stored_hash = checked
    new_hash = hash_password(password) if needs_rehash(stored_hash) else stored_hash
    with contextlib.suppress(Error):
        cursor.execute(accounts.purge)

    # Kata sandinya bisa saja diganti selama hash tadi dihitung. Barisnya dikunci dan dicek lagi,
    # supaya kata sandi lama tidak menghasilkan sesi baru setelah semua sesi dikeluarkan.
    with cursor.connection.transaction():
        cursor.execute(accounts.lock, (account_id,))
        if cursor.fetchone() != (stored_hash,):
            raise ApiError("INVALID_CREDENTIALS")
        if confirm:
            confirm()
        if new_hash != stored_hash:
            cursor.execute(accounts.rehash, (new_hash, account_id))
        log_out(cursor, accounts, old_token)
        token = open_session(cursor, accounts, account_id)
    unlock(cursor, accounts, key)
    return token


def _daily(accounts: Accounts) -> str:
    return f"{accounts.scope}-hari"


def unlock(cursor: Cursor, accounts: Accounts, key: str) -> None:
    """Tebakan sebelumnya tidak dihitung lagi: pemiliknya sudah terbukti."""
    for scope in (accounts.scope, _daily(accounts)):
        attempts.clear(cursor, scope, key)


def log_out(cursor: Cursor, accounts: Accounts, token: str | None) -> None:
    if token and TOKEN.fullmatch(token):
        cursor.execute(accounts.close, (attempts.sha256(token),))


def require(cursor: Cursor, accounts: Accounts, token: str | None) -> str | int:
    """Id pemilik sesi yang masih berlaku."""
    if token and TOKEN.fullmatch(token):
        cursor.execute(accounts.current, (attempts.sha256(token),))
        if row := cursor.fetchone():
            return row[0]
    raise ApiError("SIGNED_OUT")
