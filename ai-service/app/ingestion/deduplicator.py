"""Sidik isi, dan seberapa mirip dua teks."""

import hashlib
import re

SHINGLE = 5


def words(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower())


def content_hash(text: str) -> str:
    """Berubah kalau satu karakter saja berubah."""
    return hashlib.sha256(text.encode()).hexdigest()


def fingerprint(text: str) -> str:
    """Tidak berubah kalau hanya spasi, huruf besar, atau tanda bacanya yang berubah."""
    return content_hash(" ".join(words(text)))


def _shingles(text: str) -> set[tuple[str, ...]]:
    found = words(text)
    return {tuple(found[i : i + SHINGLE]) for i in range(max(1, len(found) - SHINGLE + 1))}


def similarity(a: str, b: str) -> float:
    """0 sampai 1: bagian dari potongan lima kata yang sama."""
    first, second = _shingles(a), _shingles(b)
    return len(first & second) / len(first | second)


def longest_copy(text: str, original: str) -> str:
    """Rangkaian kata terpanjang di `text` yang ada persis di `original`."""
    found = words(text)
    haystack = f" {' '.join(words(original))} "
    best: list[str] = []
    start = 0
    for end in range(1, len(found) + 1):
        while f" {' '.join(found[start:end])} " not in haystack and start < end:
            start += 1
        if end - start > len(best):
            best = found[start:end]
    return " ".join(best)
