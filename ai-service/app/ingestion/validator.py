"""
Memeriksa satu dokumen sebelum menjadi draf. ERROR menolak dokumennya, WARNING ditampilkan kepada
orang yang memeriksa. Lulus di sini belum berarti disetujui.
"""

import re
from collections.abc import Iterable
from datetime import date, timedelta

from ..schemas.document import Check, Level
from ..schemas.source import Permission, Source, Summary
from .cleaner import plain
from .deduplicator import fingerprint, longest_copy, similarity, words
from .extractor import Page

MIN_PAGE_WORDS = 40
MIN_CONTENT_WORDS = 8
MAX_COPIED_WORDS = 12
NEAR_DUPLICATE = 0.8

# Dicari setelah pemisah di antara angkanya dibuang, jadi (0812) 3456-7890 juga ketemu.
BETWEEN_DIGITS = re.compile(r"(?<=\d)[ ().\-\u2013/]{1,3}(?=\d)")
PERSONAL = {
    "nomor HP": re.compile(r"(?<!\d)(?:62|0)8[1-9]\d{6,10}(?!\d)"),
    "nomor 16 angka seperti NIK": re.compile(r"(?<!\d)\d{16}(?!\d)"),
    "nomor 10 angka seperti NIM": re.compile(r"(?<!\d)2\d{9}(?!\d)"),
    "alamat email pribadi": re.compile(
        r"(?<![\w.+-])[\w.+-]{1,64}@(?:gmail|yahoo|ymail|hotmail|outlook|live|icloud|proton)\.[a-z.]{2,6}\b",
        re.I,
    ),
}
PERSONAL_BINUS_EMAIL = re.compile(
    r"(?<![\w.])[a-z]{1,40}[._][\w.]{1,64}@binus\.(?:ac\.id|edu)\b", re.I
)
INTERNAL = re.compile(
    r"\b(?:internal use only|strictly confidential|for internal use|(?:khusus|hanya untuk) internal"
    r"|dokumen (?:ini )?(?:internal|rahasia|(?:khusus|hanya untuk) (?:staf|karyawan)))\b",
    re.I,
)
STAFF_ONLY = re.compile(r"\b(?:khusus|hanya untuk) (?:staf|karyawan|dosen)\b|\bstaff only\b", re.I)
INSTRUCTIONS = re.compile(
    r"\b(?:ignore|disregard|forget) (?:all |any |the )*(?:previous|prior|above|earlier)\b"
    r"|\babaikan (?:semua |seluruh )?(?:instruksi|perintah|petunjuk)\b"
    r"|\bsystem prompt\b|\byou are now\b|<\|?(?:im_start|system|assistant)\b",
    re.I,
)

# Jam dan pecahan tetap utuh. Kalau dipisah, 19:30 lolos dari halaman berisi 19:00 dan 09:30.
PAIR = re.compile(r"(?<![\d.,:])(\d+)[.,:](\d+)(?![.,:]?\d)")


def _ok(name: str, message: str) -> Check:
    return Check(name=name, level=Level.OK, message=message)


def _warning(name: str, message: str) -> Check:
    return Check(name=name, level=Level.WARNING, message=message)


def _error(name: str, message: str) -> Check:
    return Check(name=name, level=Level.ERROR, message=message)


def check_page(source: Source, page: Page, today: date) -> list[Check]:
    """Apakah halamannya boleh dan pantas menjadi sumber."""
    checks = []
    text = plain(page.text)
    if page.forbidden:
        rules = ", ".join(sorted(page.forbidden))
        checks.append(_error("akses", f"Pemilik halaman melarang isinya disimpan ({rules})."))
    if not page.title or len(words(text)) < MIN_PAGE_WORDS:
        checks.append(
            _error("akses", "Isinya tidak terbaca: diblokir untuk program, atau butuh JavaScript.")
        )
    if not checks:
        checks.append(_ok("akses", f"Terbaca sebagai halaman umum: {page.title}"))

    visible = f"{page.title} {text}".lower()
    missing = [phrase for phrase in source.must_contain if phrase.lower() not in visible]
    if missing:
        checks.append(_error("relevansi", f"Tidak lagi memuat: {', '.join(missing)}."))
    else:
        checks.append(_ok("relevansi", "Memuat semua kata yang diharapkan."))

    if found := INTERNAL.search(text):
        checks.append(_error("internal", f"Ada tanda dokumen internal: {found[0]!r}."))
    if found := INSTRUCTIONS.search(text):
        checks.append(_warning("perintah tersisip", f"Halamannya memuat {found[0]!r}."))

    if page.updated_on is None:
        checks.append(_warning("tanggal", "Halamannya tidak menulis kapan terakhir diperbarui."))
    elif page.updated_on > today:
        checks.append(_error("tanggal", f"Tanggal halamannya di masa depan: {page.updated_on}."))
    elif source.max_age_days and today - page.updated_on > timedelta(days=source.max_age_days):
        checks.append(
            _error(
                "tanggal",
                f"Terakhir diperbarui {page.updated_on}, lebih dari {source.max_age_days} hari.",
            )
        )
    else:
        checks.append(_ok("tanggal", f"Terakhir diperbarui {page.updated_on}."))
    return checks


def check_permission(source: Source) -> Check:
    if source.permission is Permission.UNCHECKED:
        return _warning("izin", "Izin pemakaiannya belum diperiksa, jadi belum bisa disetujui.")
    return _ok("izin", f"{source.permission.value}: {source.permission_note}")


def check_content(content: str) -> list[Check]:
    """Teks yang nanti dibaca asisten."""
    checks = []
    if len(words(content)) < MIN_CONTENT_WORDS:
        checks.append(_error("isi", "Teksnya terlalu pendek."))
    joined = BETWEEN_DIGITS.sub("", content)
    for name, pattern in PERSONAL.items():
        if pattern.search(content) or pattern.search(joined):
            checks.append(_error("data pribadi", f"Ada {name}."))
    if found := INTERNAL.search(content):
        checks.append(_error("internal", f"Ada tanda dokumen internal: {found[0]!r}."))
    if found := INSTRUCTIONS.search(content):
        checks.append(_error("perintah tersisip", f"Memuat {found[0]!r}."))
    if found := PERSONAL_BINUS_EMAIL.search(content):
        checks.append(_warning("data pribadi", f"{found[0]} mungkin milik perorangan."))
    if found := STAFF_ONLY.search(content):
        checks.append(_warning("internal", f"Memuat {found[0]!r}. Pastikan untuk umum."))
    return checks or [_ok("isi", "Tanpa data pribadi, tanda internal, atau perintah tersisip.")]


def _codes(text: str) -> set[str]:
    """Semua kata yang memuat angka. 18.410 sama dengan 18,410, dan 07.00 sama dengan 7:00."""
    text = text.lower().replace("\u00b2", "2").replace("\u00b3", "3")
    text = re.sub(r"(?<=\d)[.,](?=\d{3}(?!\d))", "", text)
    # 18410m2 dan 1st: satuan dan akhirannya bukan bagian dari angkanya.
    text = re.sub(r"\b(\d+)(?=[a-z])", r"\1 ", text)
    pairs = {f"{whole.lstrip('0')}:{part}" for whole, part in PAIR.findall(text)}
    return pairs | {word for word in words(PAIR.sub(" ", text)) if re.search(r"\d", word)}


def _names(text: str) -> set[str]:
    """Kata berhuruf besar, yang biasanya nama. Awal kalimat dan label daftar tidak dihitung."""
    text = re.sub(r"(?:^(?:[-*] (?=[^\n:]*:))?|[.!?] )[A-Z]\w*", "", text, flags=re.M)
    return set(re.findall(r"\b[A-Z]\w+", text))


def check_summary(summary: Summary, page: Page | None, today: date) -> list[Check]:
    """Apakah ringkasannya cocok dengan halamannya, dan benar-benar ditulis ulang."""
    checks = []
    if summary.checked_on > today:
        checks.append(_error("ringkasan", f"checked_on di masa depan: {summary.checked_on}."))
    if summary.drafted_by == "ai":
        checks.append(_warning("ringkasan", "Ditulis AI. Cocokkan tiap fakta dengan halamannya."))
    if page is None:
        message = "Halamannya tidak bisa dibaca program, jadi cocokkan faktanya sendiri."
        checks.append(_warning("fakta", message))
        return checks

    if page.updated_on and page.updated_on > summary.checked_on:
        checks.append(
            _error(
                "ringkasan",
                f"Halamannya diperbarui {page.updated_on}, setelah ringkasannya dicocokkan "
                f"({summary.checked_on}). Cocokkan lagi, lalu ganti checked_on.",
            )
        )
    original = f"{page.title}\n{plain(page.text)}"
    if page.updated_on:
        original += f"\n{page.updated_on.day} {page.updated_on.year}"
    text = f"{summary.title}\n{summary.content}"
    if unknown := sorted(_codes(text) - _codes(original)):
        checks.append(_error("fakta", f"Angka ini tidak ada di halamannya: {', '.join(unknown)}."))
    else:
        checks.append(_ok("fakta", "Semua angka dan kode ada di halamannya."))
    known = set(words(original))
    if unknown := sorted(name for name in _names(text) if name.lower() not in known):
        checks.append(_warning("fakta", f"Nama ini tidak ada di halamannya: {', '.join(unknown)}."))
    copied = longest_copy(summary.content, plain(page.text))
    if len(copied.split()) > MAX_COPIED_WORDS:
        checks.append(_warning("kemiripan", f"Sama persis dengan halamannya: {copied!r}."))
    return checks


def check_duplicates(content: str, others: Iterable[tuple[str, str]]) -> list[Check]:
    checks = []
    for other_id, other in others:
        if fingerprint(content) == fingerprint(other):
            checks.append(_error("duplikat", f"Isinya sama dengan {other_id}."))
        elif (score := similarity(content, other)) >= NEAR_DUPLICATE:
            checks.append(_warning("duplikat", f"{score:.0%} mirip dengan {other_id}."))
    return checks or [_ok("duplikat", "Tidak ada yang sama.")]
