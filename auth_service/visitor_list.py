"""Daftar pengunjung untuk admin: pencarian, filter, dan pembagian halamannya."""

import re
import unicodedata
from datetime import date

from psycopg import Cursor

from .database import as_json
from .errors import ApiError
from .registration import without_separators

# Semua isian selalu dikirim; yang kosong berarti tanpa filter itu.
FIELDS = ("page", "search", "school", "since", "until")

PAGE_SIZE = 50
_PAGE = re.compile(r"[1-9][0-9]{0,4}")
_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
_GMAIL = re.compile(r"([a-z0-9.]+)@gmail\.com")
_LONGEST = 150  # sama dengan nama sekolah terpanjang

# strpos(), bukan LIKE, supaya % dan _ dicari apa adanya. Tanggalnya menurut WIB.
_MATCHING = """
    FROM binusverse."Visitor" AS visitor
    WHERE (
        %(search)s = ''
        OR strpos(lower(concat_ws(E'\\n', name, email, school)), lower(%(search)s)) > 0
        OR email_key = %(email_key)s
        OR strpos(phone, %(phone)s) > 0
        OR visitor.id::text = %(search)s
    )
    AND (%(school)s = '' OR lower(school) = lower(%(school)s))
    AND timezone('Asia/Jakarta', timezone('UTC', visitor.created_at))::date
        BETWEEN coalesce(%(since)s::date, '-infinity') AND coalesce(%(until)s::date, 'infinity')
"""


def parse(fields: dict[str, str]) -> dict:
    search = text(fields["search"])
    # Nomor tersimpan sebagai +628...; yang dicari boleh ditulis 0812-3456 atau 62 812 3456.
    phone = re.sub(r"^(\+?62)?0?(?=8)", "", without_separators(search))
    # Alamat lengkap juga dicocokkan tanpa titik, seperti Gmail: orang yang meminta datanya
    # dihapus bisa membalas dari penulisan yang berbeda dengan saat mendaftar.
    gmail = _GMAIL.fullmatch(search.lower())
    return {
        "search": search,
        "phone": phone or search,
        "email_key": gmail[1].replace(".", "") if gmail else "",
        "school": text(fields["school"]),
        "since": _date(fields["since"]),
        "until": _date(fields["until"]),
        "size": PAGE_SIZE,
        "skip": skip(fields["page"]),
    }


def skip(page: str) -> int:
    if not _PAGE.fullmatch(page):
        raise ApiError("INVALID_INPUT")
    return (int(page) - 1) * PAGE_SIZE


def text(value: str) -> str:
    tidy = " ".join(unicodedata.normalize("NFC", value).split())
    if len(tidy) > _LONGEST or "\0" in tidy:  # PostgreSQL menolak karakter nol
        raise ApiError("INVALID_INPUT")
    return tidy


def _date(value: str) -> date | None:
    if not value:
        return None
    if not _DATE.fullmatch(value):
        raise ApiError("INVALID_INPUT")
    try:
        return date.fromisoformat(value)
    except ValueError:
        raise ApiError("INVALID_INPUT") from None


def find(cursor: Cursor, query: dict) -> dict:
    """`query` dari parse(). `total` menghitung yang cocok di semua halaman."""
    cursor.execute("SELECT count(*)" + _MATCHING, query)
    (total,) = cursor.fetchone()
    cursor.execute(
        "SELECT visitor.id, name, email, phone, school, visitor.created_at"
        + _MATCHING
        # Angka juga cocok dengan nomor telepon dan sekolah; ID yang persis sama didahulukan.
        + " ORDER BY visitor.id::text = %(search)s DESC, visitor.id DESC"
        " LIMIT %(size)s OFFSET %(skip)s",
        query,
    )
    names = ("id", "name", "email", "phone", "school", "createdAt")
    visitors = [as_json(row, names) for row in cursor.fetchall()]
    # Pilihan filter sekolah. Diketik bebas saat mendaftar, jadi beda huruf besar disatukan.
    cursor.execute(
        'SELECT min(school) FROM binusverse."Visitor" GROUP BY lower(school) ORDER BY lower(school)'
    )
    schools = [school for (school,) in cursor.fetchall()]
    return {"total": total, "pageSize": PAGE_SIZE, "schools": schools, "visitors": visitors}
