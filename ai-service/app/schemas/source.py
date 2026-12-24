"""Bentuk manifests/official_sources.yaml dan ringkasan di summaries/."""

import re
from datetime import date
from enum import StrEnum
from pathlib import Path
from typing import Annotated, Self

import yaml
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    ValidationError,
    model_validator,
)

from ..urls import check_url, same_page

Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=64)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class Category(StrEnum):
    CAMPUS = "campus"
    FACILITY = "facility"
    ACADEMIC = "academic"
    STUDY_PROGRAM = "study_program"
    LOCATION = "location"
    CAMPUS_SERVICE = "campus_service"
    GENERAL_INFORMATION = "general_information"


class Access(StrEnum):
    AUTOMATIC = "automatic"  # dibaca program ini
    MANUAL = "manual"  # menolak program, jadi dibuka orang di browser biasa


class Permission(StrEnum):
    """Domain resmi tidak berarti isinya boleh disalin, jadi izinnya dicatat per halaman."""

    UNCHECKED = "unchecked"  # belum diperiksa, tidak boleh disetujui
    LINK_ONLY = "link_only"  # hanya alamatnya yang boleh ditampilkan
    FACTS_ONLY = "facts_only"  # hanya fakta, ditulis ulang di summaries/
    GRANTED = "granted"  # ada izin tertulis untuk memakai teksnya


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class Source(_Strict):
    id: Slug
    url: str
    title: Text
    category: Category
    language: Annotated[str, StringConstraints(pattern=r"^(id|en)$")]
    access: Access = Access.AUTOMATIC
    permission: Permission = Permission.UNCHECKED
    permission_note: Text
    # Kata yang harus ada di halamannya. Kalau hilang, halamannya sudah berganti isi.
    must_contain: list[Text] = Field(default_factory=list)
    # Halaman yang lebih tua dari ini ditolak. Kosong untuk sejarah, yang tidak kedaluwarsa.
    max_age_days: int | None = Field(None, gt=0)
    # Setelah sekian hari dokumennya harus dicocokkan lagi dengan halaman aslinya.
    review_every_days: int = Field(90, gt=0, le=366)
    enabled: bool = True
    note: Text | None = None

    @model_validator(mode="after")
    def _complete(self) -> Self:
        if self.access is Access.AUTOMATIC and not self.must_contain:
            raise ValueError(f"{self.id}: must_contain wajib diisi")
        if not self.enabled and not self.note:
            raise ValueError(f"{self.id}: tulis alasannya di note kalau enabled: false")
        return self


class Manifest(_Strict):
    campus: Text
    # Harus sama persis. Subdomain lain tidak ikut diizinkan.
    allowed_domains: list[Text] = Field(min_length=1)
    sources: list[Source] = Field(min_length=1)

    @model_validator(mode="after")
    def _consistent(self) -> Self:
        for i, source in enumerate(self.sources):
            check_url(source.url, self.allowed_domains)
            for other in self.sources[:i]:
                if source.id == other.id:
                    raise ValueError(f"id {source.id} dipakai dua kali")
                if same_page(source.url, other.url):
                    raise ValueError(f"alamat {source.url} terdaftar dua kali")
        return self


class Summary(_Strict):
    """Fakta dari satu halaman, ditulis ulang. Inilah yang nanti dibaca asisten."""

    title: Text
    # Kapan seseorang atau AI terakhir mencocokkannya dengan halaman aslinya.
    checked_on: date
    drafted_by: Annotated[str, StringConstraints(pattern=r"^(ai|human)$")]
    content: Text


def _read[Model: BaseModel](model: type[Model], file: str, text: str, **fields: str) -> Model:
    """YAML menjadi model. Kesalahannya ditulis untuk orang yang mengisi berkasnya."""
    try:
        data = yaml.safe_load(text)
    except yaml.YAMLError as error:
        line = getattr(error, "problem_mark", None)
        where = f" di sekitar baris {line.line + 1}" if line else ""
        raise ValueError(
            f"{file}: penulisannya salah{where}. Teks bertitik dua harus diapit tanda kutip."
        ) from None
    if not isinstance(data, dict):
        raise ValueError(f"{file}: isiannya tidak terbaca")
    try:
        return model.model_validate({**data, **fields})
    except ValidationError as error:
        problems = "; ".join(_problem(problem, data) for problem in error.errors())
        raise ValueError(f"{file}: {problems}") from None


def _problem(error: dict, data: dict) -> str:
    field = ".".join(map(str, error["loc"]))
    match error["loc"]:
        case ("sources", int(number), str(name), *_) if isinstance(data["sources"][number], dict):
            field = f"{name} di sumber {data['sources'][number].get('id', number + 1)}"
    match error["type"]:
        case "missing":
            return f"{field} belum diisi"
        case "extra_forbidden":
            return f"{field} tidak dikenal"
        case "value_error":
            return str(error["ctx"]["error"])
        case "date_from_datetime_parsing" | "date_type":
            return f"{field} harus ditulis seperti 2026-12-25"
    return f"{field} tidak boleh {error['input']!r}"


def load_manifest(path: Path) -> Manifest:
    return _read(Manifest, path.name, path.read_text("utf-8-sig"))


def load_summary(path: Path) -> Summary | None:
    """Berkas Markdown dengan judul dan tanggal di antara dua garis `---`."""
    if not path.exists():
        return None
    parts = re.split(r"^---[ \t]*$", path.read_text("utf-8-sig"), maxsplit=2, flags=re.MULTILINE)
    if len(parts) != 3 or parts[0].strip():
        raise ValueError(f"{path.name}: harus diawali bagian di antara dua garis ---")
    return _read(Summary, path.name, parts[1], content=parts[2])
