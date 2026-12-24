"""
Catatan keamanan: tampil di /admin, dan yang penting dikirim ke email pengelola. Tidak pernah
memuat nama, email, atau alamat IP pengunjung.
"""

import time
import uuid
from datetime import UTC, datetime, timedelta, timezone

from psycopg import Cursor

from . import attempts, mailer
from .database import as_json, database
from .settings import ADMIN_CODE_LIMIT, BACKUP_REMINDER_DAYS, LOGIN_LIMIT, LOGIN_WINDOW_MINUTES

_LOCKED = f"ditutup {LOGIN_WINDOW_MINUTES} menit setelah {LOGIN_LIMIT} kali kata sandi salah"
# Jenis: kalimatnya, dan apakah dikirim lewat email.
_KINDS = {
    "admin_login": ("Admin {} login.", True),
    "admin_account": ("Akun admin {}.", True),
    "two_factor_on": ("Verifikasi dua langkah untuk akun {} dipasang.", True),
    "admin_locked": (f"Login admin {_LOCKED}.", True),
    "code_locked": (
        f"Ada yang tahu kata sandi admin tapi {ADMIN_CODE_LIMIT} kali salah memasukkan kode dari"
        " HP. Kalau bukan kamu, segera ganti kata sandinya.",
        True,
    ),
    "visitor_locked": (
        "Akun seorang pengunjung ditutup sementara karena terlalu banyak kata sandi salah.",
        False,
    ),
    "visitor_deleted": ("Pendaftar dihapus: {}.", True),
    "register_quota": ("Jatah email pendaftaran habis, jadi pendaftaran tertutup sementara.", True),
    "reset_quota": ("Jatah email ganti kata sandi habis, jadi permintaannya ditolak.", True),
    "mail_failed": (
        "Email kode gagal dikirim. Periksa MAIL_USER dan MAIL_PASSWORD di Vercel.",
        True,
    ),
    "server_error": ("Galat di layanan {}. Rinciannya di Vercel, bagian Logs.", True),
    "backup_made": ("Cadangan database dibuat: {}.", False),
    "backup_restored": ("Data dari cadangan dipulihkan: {}.", True),
    "backup_late": (
        f"Sudah {BACKUP_REMINDER_DAYS} hari tidak ada cadangan database baru. Di laptop, jalankan"
        " npm run db:backup",
        True,
    ),
}
_MAILED = [kind for kind, (_, mailed) in _KINDS.items() if mailed]
_SHOWN = 50
_WIB = timezone(timedelta(hours=7))


def for_error(route: str, code: str) -> str | None:
    """Jenis catatan untuk jawaban galat sebuah layanan."""
    if code == "MAIL_QUOTA":
        return "register_quota" if route == "account/register" else "reset_quota"
    if code.startswith("ACCOUNT_LOCKED"):
        return "admin_locked" if route == "admin/session" else "visitor_locked"
    return {
        "CODE_LOCKED": "code_locked",
        "MAIL_UNAVAILABLE": "mail_failed",
        "INTERNAL": "server_error",
    }.get(code)


def record(cursor: Cursor, kind: str, detail: str = "", every_hours: int | None = None) -> None:
    """`every_hours`: kejadian yang sama hanya dicatat sekali dalam jangka itu."""
    row_id = str(uuid.uuid4())
    if every_hours:
        row_id = attempts.sha256(f"{kind}:{detail}:{int(time.time()) // (every_hours * 3600)}")
    cursor.execute(
        'INSERT INTO binusverse."SecurityEvent" (id, kind, detail, created_at, updated_at)'
        " VALUES (%s, %s, %s, timezone('UTC', now()), timezone('UTC', now()))"
        " ON CONFLICT (id) DO NOTHING",
        (row_id, kind, detail),
    )


def remind_backup(cursor: Cursor) -> None:
    """Paket gratis Supabase tidak membuat cadangan, jadi pengelolanya diingatkan."""
    cursor.execute(
        'SELECT EXISTS (SELECT 1 FROM binusverse."Visitor") AND NOT EXISTS ('
        "SELECT 1 FROM binusverse.\"SecurityEvent\" WHERE kind = 'backup_made'"
        " AND created_at > timezone('UTC', now()) - make_interval(days => %s))",
        (BACKUP_REMINDER_DAYS,),
    )
    if cursor.fetchone()[0]:
        record(cursor, "backup_late", every_hours=BACKUP_REMINDER_DAYS * 24)


def _text(kind: str, detail: str) -> str:
    sentence, _ = _KINDS.get(kind, (kind, False))
    return sentence.format(detail)


def latest(cursor: Cursor) -> list[dict]:
    cursor.execute(
        'SELECT id, kind, detail, created_at FROM binusverse."SecurityEvent"'
        " ORDER BY created_at DESC, id LIMIT %s",
        (_SHOWN,),
    )
    return [
        as_json((row_id, _text(kind, detail), created_at), ("id", "text", "createdAt"))
        for row_id, kind, detail, created_at in cursor.fetchall()
    ]


def deliver() -> None:
    """
    Mengirim yang belum dikirim dalam satu email. Ditandai dulu, supaya dua server tidak
    mengirimnya dua kali; kalau gagal tandanya dilepas dan dicoba lagi nanti.
    """
    if not mailer.account():
        return
    with database() as cursor:
        cursor.execute(
            "UPDATE binusverse.\"SecurityEvent\" SET notified_at = timezone('UTC', now())"
            ' WHERE id IN (SELECT id FROM binusverse."SecurityEvent"'
            " WHERE notified_at IS NULL AND kind = ANY(%s)"
            " ORDER BY created_at LIMIT %s FOR UPDATE SKIP LOCKED)"
            " RETURNING id, kind, detail, created_at",
            (_MAILED, _SHOWN),
        )
        rows = sorted(cursor.fetchall(), key=lambda row: row[3])
    if not rows:
        return
    try:
        mailer.send(mailer.security_notice([_line(*row[1:]) for row in rows]))
    except Exception:
        with database() as cursor:
            cursor.execute(
                'UPDATE binusverse."SecurityEvent" SET notified_at = NULL WHERE id = ANY(%s)',
                ([row[0] for row in rows],),
            )
        raise


def _line(kind: str, detail: str, created_at: datetime) -> str:
    at = created_at.replace(tzinfo=UTC).astimezone(_WIB)
    return f"{at:%d-%m-%Y %H.%M} WIB: {_text(kind, detail)}"
