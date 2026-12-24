"""Merapikan teks: karakter tak terlihat, spasi, pelacak di tautan, dan paragraf yang berulang."""

import re
import unicodedata

URL = re.compile(r"https?://[^\s()<>]+")
TRACKING = re.compile(r"(?<=[?&])(?:utm_\w+|fbclid|gclid|mc_[ce]id)=[^&#]*&?", re.I)


def _visible(char: str) -> bool:
    """Karakter kendali dan karakter tak terlihat bisa menyembunyikan tulisan dari pemeriksa."""
    return char in "\n\t" or unicodedata.category(char) not in ("Cc", "Cf", "Co", "Cn")


def _untracked(url: re.Match[str]) -> str:
    return (
        re.sub(r"[?&](?=#|$)", "", TRACKING.sub("", url[0])) if TRACKING.search(url[0]) else url[0]
    )


def clean(text: str) -> str:
    text = unicodedata.normalize("NFC", text.replace("\r\n", "\n"))
    text = URL.sub(_untracked, "".join(filter(_visible, text)))
    kept: list[str] = []
    for line in text.split("\n"):
        # Awal baris daftar dipertahankan, karena menunjukkan daftar di dalam daftar.
        indent = re.match(r"[ \t]*(?=[-*+]|\d+\.)", line)
        line = (indent[0] if indent else "") + " ".join(line.split())
        if line or (kept and kept[-1]):
            kept.append(line)
    return "\n".join(kept).strip()


def without_repeats(text: str) -> str:
    """Paragraf panjang yang sama persis biasanya diulang oleh tata letak halamannya."""
    kept: list[str] = []
    seen: set[str] = set()
    for line in text.split("\n"):
        # Di bawah judul lain memang isinya, misalnya jam buka yang sama di dua kampus.
        if line.startswith("#"):
            seen.clear()
        if len(line) >= 80 and not line.startswith("|"):
            if line in seen:
                continue
            seen.add(line)
        kept.append(line)
    return clean("\n".join(kept))


def plain(markdown: str) -> str:
    """Hanya yang terbaca di layar, dalam satu baris: tanpa alamat tautan dan tanda Markdown."""
    text = re.sub(r"\]\([^()]*\)|</?su[bp]>|[*_`\[\]]", "", markdown)
    return " ".join(re.sub(r"https?://\S+|[|#]", " ", text).split())
