"""Hash kata sandi dengan Argon2id. Kata sandi asli tidak pernah disimpan atau ditulis di log."""

import secrets
import threading
import unicodedata
from collections.abc import Iterator
from contextlib import contextmanager

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError

from .errors import ApiError
from .settings import ADMIN_PASSWORD_MIN, PASSWORD_MAX, VISITOR_PASSWORD_MIN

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
_TOO_LONG = f"Kata sandi maksimal {PASSWORD_MAX} karakter."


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


def admin_password_problem(password: str, username: str) -> str | None:
    """Alasan kata sandi baru ditolak, atau None."""
    if len(password) < ADMIN_PASSWORD_MIN:
        return (
            f"Kata sandi minimal {ADMIN_PASSWORD_MIN} karakter."
            " Beberapa kata acak lebih mudah diingat."
        )
    if len(password) > PASSWORD_MAX:
        return _TOO_LONG
    lowered = password.casefold()
    if len(username) > 3 and username in lowered:
        return "Kata sandi tidak boleh memuat nama akun ini."
    joined = "".join(lowered.split())
    if any(word in joined for word in _COMMON) or len(set(joined)) < 6:
        return "Kata sandi ini terlalu mudah ditebak. Coba beberapa kata acak."
    return None


def visitor_password_problem(password: str) -> str | None:
    """Alasan kata sandi baru ditolak, atau None. Isinya bebas, termasuk nama sendiri."""
    if len(password) > PASSWORD_MAX:
        return _TOO_LONG
    required = {
        f"minimal {VISITOR_PASSWORD_MIN} karakter": len(password) >= VISITOR_PASSWORD_MIN,
        "huruf besar": any(c.isupper() for c in password),
        "huruf kecil": any(c.islower() for c in password),
        "angka": any(c.isdecimal() for c in password),
        # Tanda baca dan simbol. Spasi boleh dipakai, tapi tidak dihitung.
        "karakter spesial seperti ! atau @": any(
            unicodedata.category(c)[0] in "PS" for c in password
        ),
    }
    missing = [rule for rule, met in required.items() if not met]
    return f"Kata sandinya masih kurang: {', '.join(missing)}." if missing else None
