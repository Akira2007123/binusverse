"""Alamat mana yang boleh dibuka. Dipakai saat manifest dibaca dan pada setiap permintaan."""

from collections.abc import Iterable
from urllib.parse import SplitResult, urlsplit


def check_url(url: str, domains: Iterable[str]) -> SplitResult:
    """Menolak semua selain https ke domain terdaftar, di port biasa, tanpa nama pengguna."""
    # urlsplit membuang tab dan baris baru diam-diam, dan \\ dibaca berbeda oleh tiap program.
    if not url.isascii() or not url.isprintable() or " " in url or "\\" in url:
        raise ValueError(f"alamat berisi karakter yang tidak boleh: {url!r}")
    parts = urlsplit(url)
    if parts.scheme != "https":
        raise ValueError(f"alamat harus https: {url}")
    if parts.hostname not in domains:
        raise ValueError(f"domain tidak terdaftar: {url}")
    if parts.netloc != parts.hostname:
        raise ValueError(f"alamat tidak boleh memuat port atau nama pengguna: {url}")
    if parts.fragment:
        raise ValueError(f"alamat tidak boleh memuat #: {url}")
    return parts


def same_page(a: str, b: str) -> bool:
    """Sama kecuali garis miring di ujungnya."""
    first, second = urlsplit(a), urlsplit(b)
    return (first.scheme, first.netloc, first.path.rstrip("/"), first.query) == (
        second.scheme,
        second.netloc,
        second.path.rstrip("/"),
        second.query,
    )
