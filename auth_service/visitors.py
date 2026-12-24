"""
Akun pengunjung di MySQL. Akun baru dibuat hanya setelah kode dari emailnya dimasukkan di
browser yang mendaftar, jadi email fiktif atau milik orang lain tidak pernah menjadi akun.
"""

import contextlib
import json
import secrets
import uuid
from hmac import compare_digest

from pymysql.cursors import Cursor
from pymysql.err import IntegrityError, OperationalError

from . import attempts, mailer
from .errors import ApiError
from .passwords import hash_password
from .registration import Registration, parse_password
from .sessions import TOKEN, Accounts, check_password, open_session
from .settings import (
    CODE_MINUTES,
    CODE_TRIES,
    MAILS_PER_ADDRESS_PER_HOUR,
    MAILS_PER_DAY,
    POLICY_VERSION,
    VISITOR_SESSION_HOURS,
)

VISITORS = Accounts(
    scope="masuk-pengunjung",
    session_hours=VISITOR_SESSION_HOURS,
    find="SELECT Visitor.id, VisitorCredential.password_hash FROM Visitor"
    " JOIN VisitorCredential ON VisitorCredential.visitor_id = Visitor.id"
    " WHERE Visitor.email_key = %s",
    lock="SELECT password_hash FROM VisitorCredential WHERE visitor_id = %s FOR UPDATE",
    rehash="UPDATE VisitorCredential SET password_hash = %s, updated_at = UTC_TIMESTAMP(3)"
    " WHERE visitor_id = %s",
    open="INSERT INTO VisitorSession (id, visitor_id, expires_at, created_at, updated_at)"
    " VALUES (%s, %s, UTC_TIMESTAMP(3) + INTERVAL %s HOUR, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
    current="SELECT visitor_id FROM VisitorSession WHERE id = %s AND expires_at > UTC_TIMESTAMP(3)",
    close="DELETE FROM VisitorSession WHERE id = %s",
    purge="DELETE FROM VisitorSession WHERE expires_at < UTC_TIMESTAMP(3) LIMIT 200",
)

REGISTER, RESET = "daftar", "sandi"


def purge_codes(cursor: Cursor) -> None:
    """Data pendaftaran yang tidak diselesaikan dibuang."""
    with contextlib.suppress(OperationalError):
        cursor.execute("DELETE FROM VisitorCode WHERE expires_at < UTC_TIMESTAMP(3) LIMIT 200")


def _reserve_mail(cursor: Cursor, email_key: str) -> None:
    attempts.reserve(cursor, "kode", email_key, MAILS_PER_ADDRESS_PER_HOUR, 60, "MAIL_LIMIT")
    attempts.reserve(cursor, "kode-semua", "", MAILS_PER_DAY, 24 * 60, "MAIL_LIMIT")


def _open_code(cursor: Cursor, purpose: str, email_key: str, payload: dict | None) -> tuple:
    """
    Token untuk cookie browser ini dan kode 6 angka untuk email. Keduanya wajib cocok, jadi kode
    saja tidak cukup, dan isi database saja tidak cukup untuk menebak kodenya.
    """
    purge_codes(cursor)
    token, code = secrets.token_urlsafe(32), f"{secrets.randbelow(1_000_000):06d}"
    cursor.execute(
        "INSERT INTO VisitorCode"
        " (id, purpose, email_key, code_hash, payload, tries, expires_at, created_at, updated_at)"
        " VALUES (%s, %s, %s, %s, %s, 0, UTC_TIMESTAMP(3) + INTERVAL %s MINUTE,"
        " UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
        (
            attempts.sha256(token),
            purpose,
            email_key,
            attempts.sha256(token + code),
            payload and json.dumps(payload),
            CODE_MINUTES,
        ),
    )
    return token, code


def _redeem(cursor: Cursor, purpose: str, token: str | None, code: str) -> tuple[str, dict]:
    """Kunci email dan data yang menunggu, bila kodenya benar. Jatah tebakan dipotong dulu."""
    if not token or not TOKEN.fullmatch(token):
        raise ApiError("CODE_EXPIRED")
    row_id = attempts.sha256(token)
    if not cursor.execute(
        "UPDATE VisitorCode SET tries = tries + 1, updated_at = UTC_TIMESTAMP(3)"
        " WHERE id = %s AND purpose = %s AND tries < %s AND expires_at > UTC_TIMESTAMP(3)",
        (row_id, purpose, CODE_TRIES),
    ):
        raise ApiError("CODE_EXPIRED")
    cursor.execute("SELECT email_key, code_hash, payload FROM VisitorCode WHERE id = %s", (row_id,))
    email_key, code_hash, payload = cursor.fetchone() or (None, "", None)
    matches = compare_digest(code_hash, attempts.sha256(token + code))
    if not matches or not payload:
        raise ApiError("INVALID_CODE", field="code")
    return email_key, json.loads(payload)


def _use_up(cursor: Cursor, purpose: str, email_key: str) -> None:
    """Satu kode hanya berlaku sekali. Dipanggil di dalam transaksi."""
    if not cursor.execute(
        "DELETE FROM VisitorCode WHERE email_key = %s AND purpose = %s", (email_key, purpose)
    ):
        cursor.connection.rollback()
        raise ApiError("CODE_EXPIRED")


def start_registration(cursor: Cursor, form: Registration) -> tuple[str, mailer.Mail]:
    """
    Jawabannya sama persis bila emailnya sudah punya akun; hanya pemilik emailnya yang diberi
    tahu. Kalau tidak, formulir ini bisa dipakai untuk mencari tahu siapa saja yang terdaftar.
    """
    _reserve_mail(cursor, form.email_key)
    password_hash = hash_password(form.password)
    cursor.execute("SELECT 1 FROM Visitor WHERE email_key = %s", (form.email_key,))
    if cursor.fetchone():
        token, _ = _open_code(cursor, REGISTER, form.email_key, None)
        return token, mailer.already_registered(form.email)
    payload = {
        "name": form.name,
        "email": form.email,
        "phone": form.phone,
        "school": form.school,
        "age": form.age,
        "password_hash": password_hash,
    }
    token, code = _open_code(cursor, REGISTER, form.email_key, payload)
    return token, mailer.registration_code(form.email, code)


def finish_registration(cursor: Cursor, token: str | None, code: str) -> str:
    """Membuat akunnya dan mengembalikan token sesi: yang baru mendaftar langsung masuk."""
    email_key, data = _redeem(cursor, REGISTER, token, code)
    visitor_id = str(uuid.uuid4())
    connection = cursor.connection
    connection.begin()
    _use_up(cursor, REGISTER, email_key)
    try:
        cursor.execute(
            "INSERT INTO Visitor"
            " (id, name, email, email_key, phone, school, created_at, updated_at)"
            " VALUES (%s, %s, %s, %s, %s, %s, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
            (visitor_id, data["name"], data["email"], email_key, data["phone"], data["school"]),
        )
    except IntegrityError:  # dua pendaftaran email yang sama selesai bersamaan
        connection.rollback()
        raise ApiError("CODE_EXPIRED") from None
    cursor.execute(
        "INSERT INTO VisitorCredential (visitor_id, password_hash, created_at, updated_at)"
        " VALUES (%s, %s, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
        (visitor_id, data["password_hash"]),
    )
    cursor.execute(
        "INSERT INTO VisitorConsent"
        " (id, visitor_id, policy_version, age_basis, agreed_at, created_at, updated_at)"
        " VALUES (%s, %s, %s, %s, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
        (str(uuid.uuid4()), visitor_id, POLICY_VERSION, data["age"]),
    )
    session = open_session(cursor, VISITORS, visitor_id)
    connection.commit()
    return session


def start_reset(cursor: Cursor, email: str, email_key: str) -> tuple[str, mailer.Mail]:
    """Email yang belum terdaftar tetap dikirimi surat, supaya jawaban dan lamanya sama."""
    _reserve_mail(cursor, email_key)
    cursor.execute("SELECT id, name FROM Visitor WHERE email_key = %s", (email_key,))
    visitor_id, name = cursor.fetchone() or (None, None)
    payload = visitor_id and {"id": visitor_id, "name": name}
    token, code = _open_code(cursor, RESET, email_key, payload or None)
    return token, mailer.reset_code(email, code) if payload else mailer.not_registered(email)


def finish_reset(cursor: Cursor, token: str | None, code: str, password: str) -> str:
    """Semua sesi lama dikeluarkan, karena kata sandi lamanya mungkin dipegang orang lain."""
    parse_password(password, [])  # ditolak sebelum memotong jatah tebakan kode
    email_key, data = _redeem(cursor, RESET, token, code)
    password_hash = hash_password(parse_password(password, [*data["name"].split(), email_key]))
    connection = cursor.connection
    connection.begin()
    _use_up(cursor, RESET, email_key)
    if not cursor.execute(VISITORS.rehash, (password_hash, data["id"])):
        connection.rollback()  # akunnya dihapus sementara menunggu kode
        raise ApiError("CODE_EXPIRED")
    cursor.execute("DELETE FROM VisitorSession WHERE visitor_id = %s", (data["id"],))
    session = open_session(cursor, VISITORS, data["id"])
    connection.commit()
    attempts.clear(cursor, VISITORS.scope, email_key)
    return session


def profile(cursor: Cursor, visitor_id: str) -> dict:
    cursor.execute(
        "SELECT name, email, phone, school, created_at FROM Visitor WHERE id = %s", (visitor_id,)
    )
    return _as_json(cursor.fetchone(), ("name", "email", "phone", "school", "createdAt"))


def delete_own(cursor: Cursor, visitor_id: str, password: str) -> None:
    """Kata sandinya diminta lagi, supaya HP yang tertinggal terbuka tidak cukup."""
    cursor.execute("SELECT email_key FROM Visitor WHERE id = %s", (visitor_id,))
    (email_key,) = cursor.fetchone()
    check_password(cursor, VISITORS, email_key, password)
    delete(cursor, visitor_id)
    attempts.clear(cursor, VISITORS.scope, email_key)


def delete(cursor: Cursor, visitor_id: str) -> bool:
    """Kata sandi, persetujuan, dan sesinya ikut terhapus lewat foreign key."""
    cursor.execute(
        "DELETE VisitorCode FROM VisitorCode"
        " JOIN Visitor ON Visitor.email_key = VisitorCode.email_key WHERE Visitor.id = %s",
        (visitor_id,),
    )
    return bool(cursor.execute("DELETE FROM Visitor WHERE id = %s", (visitor_id,)))


def list_page(cursor: Cursor, page: int, size: int) -> dict:
    cursor.execute("SELECT COUNT(*) FROM Visitor")
    (total,) = cursor.fetchone()
    cursor.execute(
        "SELECT Visitor.id, name, email, phone, school, age_basis, Visitor.created_at FROM Visitor"
        " JOIN VisitorConsent ON VisitorConsent.visitor_id = Visitor.id"
        " ORDER BY Visitor.created_at DESC, Visitor.id LIMIT %s OFFSET %s",
        (size, (page - 1) * size),
    )
    names = ("id", "name", "email", "phone", "school", "age", "createdAt")
    return {
        "total": total,
        "pageSize": size,
        "visitors": [_as_json(row, names) for row in cursor.fetchall()],
    }


def _as_json(row: tuple, names: tuple[str, ...]) -> dict:
    data = dict(zip(names, row, strict=True))
    data["createdAt"] = f"{data['createdAt'].isoformat(timespec='seconds')}Z"
    return data
