"""
Chat Support: pengunjung menulis dari HP dalam game atau dari Live Agent di panel Ariya, admin
membalas di /admin/pesan. Isinya teks biasa; `<` dan sejenisnya boleh, karena semua halamannya
menampilkannya lewat React.
"""

import re
import unicodedata

from psycopg import Cursor
from psycopg.errors import ForeignKeyViolation

from . import attempts, mailer
from .database import as_json, database
from .errors import ApiError
from .registration import is_readable
from .settings import MESSAGE_LENGTH, MESSAGE_LIMITS, MESSAGE_MAILS_PER_DAY

ID = re.compile(r"[0-9a-f-]{36}")

_SHOWN = 100
# Ukuran isi yang dikirim setiap kali diperiksa. Jatah data keluar Supabase gratis 5 GB per bulan.
_SHOWN_BYTES = 40_000
_PREVIEW = 80
# Penyambung emoji dan huruf. Karakter tak terlihat lain bisa membalik urutan teks yang tampil.
_JOINERS = "\u200c\u200d"
_BLANK = "\u2800"  # huruf Braille kosong


def parse(text: str) -> str:
    lines = unicodedata.normalize("NFC", re.sub("\r\n?|[\u2028\u2029]", "\n", text)).split("\n")
    shown = (
        "".join(c for c in line.replace("\t", " ") if c in _JOINERS or _is_shown(c)).rstrip()
        for line in lines
    )
    message = re.sub(r"\n{3,}", "\n\n", "\n".join(shown)).strip()
    if not any(
        _is_emoji(c) or (unicodedata.category(c)[0] in "LNPS" and c != _BLANK) for c in message
    ):
        raise _invalid("Tulis pesannya dulu.")
    if len(message) > MESSAGE_LENGTH:
        raise _invalid(f"Pesannya paling banyak {MESSAGE_LENGTH} karakter.")
    if not is_readable(message):
        raise _invalid("Ada karakter yang tidak bisa ditampilkan. Tulis ulang pesannya.")
    return message


def _is_emoji(character: str) -> bool:
    """Berdasarkan bloknya, karena emoji baru belum dikenal data Unicode milik Python."""
    return "\U0001f000" <= character <= "\U0001faff"


def _is_shown(character: str) -> bool:
    return _is_emoji(character) or unicodedata.category(character)[0] != "C"


def _invalid(message: str) -> ApiError:
    return ApiError("INVALID_INPUT", field="text", message=message)


# `newer`: ukuran semua pesan yang lebih baru. Isi yang tidak muat tidak keluar dari database.
_THREAD = """
    SELECT id, from_admin, CASE WHEN newer < %s THEN body END, created_at
    FROM (
        SELECT id, from_admin, body, created_at,
            sum(octet_length(body)) OVER (ORDER BY created_at DESC, id DESC)
                - octet_length(body) AS newer
        FROM binusverse."SupportMessage" WHERE visitor_id = %s
    ) AS message
    ORDER BY created_at DESC, id DESC
    LIMIT %s
"""


def thread(cursor: Cursor, visitor_id: int) -> dict:
    """Percakapan satu pengunjung, yang terbaru di akhir. `older`: ada yang tidak ditampilkan."""
    cursor.execute(_THREAD, (_SHOWN_BYTES, visitor_id, _SHOWN + 1))
    rows = cursor.fetchall()
    shown = [row for row in rows[:_SHOWN] if row[2] is not None]
    names = ("id", "fromAdmin", "text", "createdAt")
    return {
        "messages": [as_json(row, names) for row in reversed(shown)],
        "older": len(shown) < len(rows),
    }


def replies(cursor: Cursor, visitor_id: int) -> dict:
    """Percakapan itu untuk pengunjungnya sendiri. `unread`: balasan yang belum dibuka."""
    cursor.execute(
        'SELECT count(*) FROM binusverse."SupportMessage"'
        " WHERE visitor_id = %s AND from_admin AND read_at IS NULL",
        (visitor_id,),
    )
    (unread,) = cursor.fetchone()
    return {**thread(cursor, visitor_id), "unread": unread}


def limit(cursor: Cursor, visitor_id: int) -> None:
    """Supaya satu akun tidak membanjiri admin. Admin sendiri tidak dibatasi."""
    for messages, minutes in MESSAGE_LIMITS:
        scope = f"pesan-{minutes}"
        attempts.reserve(cursor, scope, str(visitor_id), messages, minutes, "MESSAGE_LIMIT")


def add(cursor: Cursor, visitor_id: int, key: str, text: str, from_admin: bool) -> None:
    """
    `text` dari parse(). `key` dibuat browser dan menjadi ID pesannya: kalau jawaban server hilang
    di jalan dan pesannya dikirim ulang, isinya tidak tersimpan dua kali.
    """
    if not ID.fullmatch(key):
        raise ApiError("INVALID_INPUT")
    try:
        cursor.execute(
            'INSERT INTO binusverse."SupportMessage"'
            " (id, visitor_id, from_admin, body, created_at, updated_at)"
            " VALUES (%s, %s, %s, %s, timezone('UTC', now()), timezone('UTC', now()))"
            " ON CONFLICT (id) DO NOTHING",
            (key, visitor_id, from_admin, text),
        )
    except ForeignKeyViolation:
        raise ApiError("NOT_FOUND", message="Akun ini sudah dihapus.") from None


def announce(visitor_id: int) -> None:
    """
    Email "ada pesan baru" untuk pengelola. Yang gagal terkirim tidak diulang di pesan berikutnya,
    supaya server email yang macet tidak memperlambat chatnya.
    """
    mailer.account()
    try:
        with database() as cursor:
            attempts.reserve(cursor, "kabar-pesan", str(visitor_id), 1, 60, "MAIL_QUOTA")
            attempts.reserve(
                cursor, "kabar-pesan-semua", "", MESSAGE_MAILS_PER_DAY, 24 * 60, "MAIL_QUOTA"
            )
    except ApiError:
        return
    mailer.send(mailer.new_message(visitor_id))


def mark_read(cursor: Cursor, visitor_id: int, last: str, from_admin: bool) -> None:
    """
    Pesan dari admin, atau dari pengunjungnya, ditandai sudah dibaca sampai pesan `last`. Yang
    datang sesudah halamannya dimuat belum sempat dilihat, jadi tidak ikut.
    """
    if not ID.fullmatch(last):
        raise ApiError("INVALID_INPUT")
    cursor.execute(
        "UPDATE binusverse.\"SupportMessage\" SET read_at = timezone('UTC', now()),"
        " updated_at = timezone('UTC', now())"
        " WHERE visitor_id = %(visitor)s AND from_admin = %(from_admin)s AND read_at IS NULL"
        ' AND created_at <= (SELECT created_at FROM binusverse."SupportMessage"'
        " WHERE id = %(last)s AND visitor_id = %(visitor)s)",
        {"visitor": visitor_id, "from_admin": from_admin, "last": last},
    )


_CONVERSATIONS = """
    SELECT visitor.id, name, school, left(latest.body, %s), latest.from_admin,
        latest.created_at, coalesce(waiting.unread, 0) AS unread
    FROM (
        SELECT DISTINCT ON (visitor_id) visitor_id, body, from_admin, created_at
        FROM binusverse."SupportMessage" ORDER BY visitor_id, created_at DESC, id DESC
    ) AS latest
    JOIN binusverse."Visitor" AS visitor ON visitor.id = latest.visitor_id
    LEFT JOIN (
        SELECT visitor_id, count(*) AS unread FROM binusverse."SupportMessage"
        WHERE NOT from_admin AND read_at IS NULL GROUP BY visitor_id
    ) AS waiting ON waiting.visitor_id = visitor.id
    ORDER BY visitor.id IS DISTINCT FROM %s::int, waiting.unread IS NULL, latest.from_admin,
        latest.created_at DESC
    LIMIT %s
"""


def conversations(cursor: Cursor, opened: int | None) -> dict:
    """
    Daftar percakapan untuk admin, yang terbaru di atas. Kalau tidak muat, yang sedang dibuka
    didahulukan, lalu yang belum dibaca, lalu yang belum dibalas. `older`: ada yang tidak muat.
    """
    cursor.execute(_CONVERSATIONS, (_PREVIEW, opened, _SHOWN + 1))
    rows = cursor.fetchall()
    names = ("id", "name", "school", "text", "fromAdmin", "createdAt", "unread")
    newest = sorted(rows[:_SHOWN], key=lambda row: row[5], reverse=True)
    return {"conversations": [as_json(row, names) for row in newest], "older": len(rows) > _SHOWN}
