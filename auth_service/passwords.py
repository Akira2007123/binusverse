"""Hash kata sandi dengan Argon2id. Kata sandi asli tidak pernah disimpan atau ditulis di log."""

import secrets
import threading
import unicodedata
from collections.abc import Iterator
from contextlib import contextmanager

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError

from .errors import ApiError
from .settings import PASSWORD_MAX

# Pilihan kedua RFC 9106 (64 MiB, 3 putaran), di atas batas minimum OWASP (19 MiB, 2 putaran).
# Ditulis lengkap supaya pembaruan paket tidak mengubahnya diam-diam.
_HASHER = PasswordHasher(
    time_cost=3, memory_cost=65_536, parallelism=4, hash_len=32, salt_len=16, type=Type.ID
)

# Satu hash memakai 64 MiB, jadi paling banyak 4 sekaligus di satu server.
_SLOTS = threading.BoundedSemaphore(4)
_SLOT_WAIT_SECONDS = 5

# Potongan yang paling sering muncul di daftar kata sandi bocor.
_COMMON = ("password", "katasandi", "qwerty", "12345", "abcdef", "binus")


def normalize(password: str) -> str:
    """Huruf yang sama bisa dikirim berbeda oleh tiap keyboard; NFC menyamakannya."""
    return unicodedata.normalize("NFC", password)


@contextmanager
def _slot() -> Iterator[None]:
    if not _SLOTS.acquire(timeout=_SLOT_WAIT_SECONDS):
        raise ApiError("RATE_LIMITED", retry_after=60)
    try:
        yield
    finally:
        _SLOTS.release()


def hash_password(password: str) -> str:
    with _slot():
        return _HASHER.hash(normalize(password).encode())


# Dipakai saat akunnya tidak ada, supaya lamanya jawaban tidak membocorkan akun mana yang ada.
_DUMMY_HASH = hash_password(secrets.token_urlsafe(32))


def verify_password(stored_hash: str | None, password: str) -> bool:
    """`stored_hash` None berarti akunnya tidak ada: tetap dihitung, hasilnya selalu False."""
    with _slot():
        try:
            matches = _HASHER.verify(stored_hash or _DUMMY_HASH, normalize(password).encode())
        except (VerificationError, InvalidHashError):
            return False
    return matches and stored_hash is not None


def needs_rehash(stored_hash: str) -> bool:
    return _HASHER.check_needs_rehash(stored_hash)


def password_problem(password: str, minimum: int, personal: list[str]) -> str | None:
    """Alasan kata sandi baru ditolak, atau None. `personal`: nama atau email pemiliknya."""
    if len(password) < minimum:
        return f"Kata sandi minimal {minimum} karakter. Beberapa kata acak lebih mudah diingat."
    if len(password) > PASSWORD_MAX:
        return f"Kata sandi maksimal {PASSWORD_MAX} karakter."
    lowered = password.casefold()
    if any(len(part) > 3 and part.casefold() in lowered for part in personal):
        return "Kata sandi tidak boleh memuat nama atau email akun ini."
    joined = "".join(lowered.split())
    if any(word in joined for word in _COMMON) or len(set(joined)) < 6:
        return "Kata sandi ini terlalu mudah ditebak. Coba beberapa kata acak."
    return None
