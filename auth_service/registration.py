"""Pemeriksaan isian formulir pendaftaran. Yang lolos sudah rapi dan aman disimpan."""

import re
import unicodedata
from dataclasses import dataclass

from .errors import ApiError
from .passwords import normalize, password_problem
from .settings import POLICY_VERSION, VISITOR_PASSWORD_MIN

# Aturan nama Gmail: 6 sampai 30 huruf atau angka, titik hanya satu-satu di antaranya.
_GMAIL = re.compile(r"([a-z0-9](?:\.?[a-z0-9]){5,29})@gmail\.com")
_MOBILE = re.compile(r"(?:\+?62)?0?(8[0-9]{8,11})")
AGES = ("adult", "guardian")


@dataclass(frozen=True)
class Registration:
    name: str
    email: str
    email_key: str
    phone: str
    school: str
    password: str
    age: str


def _invalid(field: str, message: str) -> ApiError:
    return ApiError("INVALID_INPUT", field=field, message=message)


def parse_email(text: str) -> tuple[str, str]:
    """
    Alamat dan kuncinya. Gmail mengabaikan titik, jadi `a.b@gmail.com` dan `ab@gmail.com` satu
    kotak masuk; tanpa kunci ini satu orang bisa membuat ratusan akun dari satu Gmail.
    """
    email = text.strip().lower()
    match = _GMAIL.fullmatch(email)
    if not match:
        raise _invalid("email", "Pakai alamat Gmail yang lengkap, misalnya nama@gmail.com.")
    return email, match[1].replace(".", "")


def _clean(field: str, label: str, text: str, longest: int, extra: str) -> str:
    """Huruf semua bahasa boleh; tanda baca hanya yang ada di `extra`, jadi HTML tidak lolos."""
    value = " ".join(unicodedata.normalize("NFC", text).split())
    allowed = all(c.isalpha() or c in extra or unicodedata.category(c)[0] == "M" for c in value)
    if not allowed or sum(c.isalpha() for c in value) < 2 or len(value) > longest:
        raise _invalid(field, f"{label} hanya boleh huruf dan tanda baca biasa, 2-{longest} huruf.")
    return value


def without_separators(phone: str) -> str:
    """
    Nomor yang disalin dari kontak atau WhatsApp sering membawa tanda hubung khusus dan karakter
    yang tidak terlihat.
    """
    separators = {"Zs", "Pd", "Ps", "Pe", "Cf"}
    kept = (c for c in phone if c != "." and unicodedata.category(c) not in separators)
    return "".join(kept).strip()


def parse_phone(text: str) -> str:
    match = _MOBILE.fullmatch(without_separators(text))
    if not match:
        raise _invalid("phone", "Pakai nomor HP Indonesia, misalnya 0812 3456 7890.")
    return f"+62{match[1]}"


def parse_password(text: str, personal: list[str]) -> str:
    password = normalize(text)
    if problem := password_problem(password, VISITOR_PASSWORD_MIN, personal):
        raise _invalid("password", problem)
    return password


def parse(form: dict[str, str]) -> Registration:
    if form["website"]:  # isian tersembunyi; hanya bot yang mengisinya
        raise ApiError("INVALID_INPUT")
    name = _clean("name", "Nama", form["name"], 100, " .,'\u2019-")
    email, key = parse_email(form["email"])
    phone = parse_phone(form["phone"])
    school = _clean("school", "Asal sekolah", form["school"], 150, " .,'\u2019-()&0123456789")
    password = parse_password(form["password"], [*name.split(), key, email.split("@")[0]])
    if form["age"] not in AGES:
        raise _invalid("age", "Pilih salah satu.")
    if not form["consent"]:
        raise _invalid("consent", "Pendaftaran butuh persetujuanmu.")
    if form["consent"] != POLICY_VERSION:  # halamannya dibuka sebelum isinya diperbarui
        raise _invalid("consent", "Pemberitahuan privasinya baru berubah. Muat ulang halaman ini.")
    return Registration(name, email, key, phone, school, password, form["age"])
