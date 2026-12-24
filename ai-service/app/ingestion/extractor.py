"""Mengambil judul, isi, dan tanggal dari HTML. Judul, daftar, dan tabel dipertahankan."""

import re
from dataclasses import dataclass
from datetime import date, datetime

import trafilatura
from bs4 import BeautifulSoup

from ..config import WIB
from .cleaner import clean, without_repeats
from .fetcher import Response

MONTHS = {
    name: number
    for number, names in enumerate(
        (
            "january januari jan",
            "february februari feb",
            "march maret mar",
            "april apr",
            "may mei",
            "june juni jun",
            "july juli jul",
            "august agustus aug agu",
            "september sep",
            "october oktober oct okt",
            "november nov",
            "december desember dec des",
        ),
        start=1,
    )
    for name in names.split()
}
UPDATED = re.compile(
    r"(?:last updated?|(?:terakhir )?diperbarui)(?: on| pada)?\W{0,5}"
    r"(\d{1,2}) ([a-z]+) (\d{4})\b",
    re.I,
)
HIDDEN = re.compile(r"display\s*:\s*none|visibility\s*:\s*hidden", re.I)
FORBIDDEN = {"noindex", "none", "noarchive", "nosnippet", "noai"}


@dataclass(frozen=True)
class Page:
    title: str
    text: str
    updated_on: date | None
    # Larangan dari pemilik halaman, misalnya noindex.
    forbidden: frozenset[str]


def _updated_on(soup: BeautifulSoup) -> date | None:
    """Tanggal yang ditulis halamannya sendiri. Tidak pernah ditebak dari angka lain."""
    meta = soup.find("meta", property="article:modified_time")
    if meta:
        try:
            changed = datetime.fromisoformat(str(meta.get("content", "")))
            return (changed.astimezone(WIB) if changed.tzinfo else changed).date()
        except ValueError:
            pass
    found = UPDATED.search(" ".join(soup.get_text(" ").split()))
    if not found or found[2].lower() not in MONTHS:
        return None
    try:
        return date(int(found[3]), MONTHS[found[2].lower()], int(found[1]))
    except ValueError:
        return None


def _forbidden(soup: BeautifulSoup, response: Response) -> frozenset[str]:
    rules = [response.headers.get("x-robots-tag", "")]
    for meta in soup.find_all("meta", attrs={"name": re.compile("^robots$", re.I)}):
        rules.append(str(meta.get("content", "")))
    # max-image-preview:none mengatur gambar pratinjau, bukan melarang.
    words = re.sub(r"\bmax-[a-z-]+\s*:\s*[^\s,]+", "", " ".join(rules).lower())
    return frozenset(FORBIDDEN & set(re.split(r"[\s,:;]+", words)))


def extract(response: Response) -> Page:
    soup = BeautifulSoup(response.body, "lxml")
    updated_on = _updated_on(soup)
    forbidden = _forbidden(soup, response)
    # h1 bisa hanya berisi gambar logo.
    headings = [*soup.find_all("h1"), *soup.find_all("title")]
    title = next(filter(None, (" ".join(h.get_text(" ").split()) for h in headings)), "")
    # Teks yang tidak terlihat pembaca bisa berisi titipan untuk AI, jadi dibuang lebih dulu.
    for element in soup.find_all(["script", "style", "noscript", "template", "iframe", "svg"]):
        element.decompose()
    for element in soup.select("[hidden], [aria-hidden=true], [style]"):
        if not element.decomposed and (
            "style" not in element.attrs
            or element.has_attr("hidden")
            or element.get("aria-hidden") == "true"
            or HIDDEN.search(str(element["style"]))
        ):
            element.decompose()
    # Daftar yang isinya tautan semua, misalnya daftar program studi, dikira menu oleh trafilatura.
    for link in soup.select("article li a, main li a"):
        link.unwrap()
    text = trafilatura.extract(
        str(soup),
        output_format="markdown",
        include_comments=False,
        include_formatting=True,
        include_links=True,
        include_tables=True,
        favor_recall=True,
    )
    return Page(clean(title), without_repeats(clean(text or "")), updated_on, forbidden)
