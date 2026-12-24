"""Bentuk dokumen dan laporan pemeriksaannya, yang disimpan sebagai JSON."""

from datetime import date, datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, ConfigDict

from .source import Category, Permission


class Status(StrEnum):
    """Program ini hanya memakai tiga yang pertama. Sisanya keputusan orang, di fase berikutnya."""

    DISCOVERED = "discovered"  # terdaftar, tetapi belum ada teks yang boleh dipakai
    DRAFT = "draft"
    REJECTED = "rejected"
    REVIEW = "review"
    APPROVED = "approved"
    ARCHIVED = "archived"


class _Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class DocumentSource(_Model):
    url: str
    domain: str
    # Kosong untuk halaman yang dibuka orang di browser.
    retrieved_at: datetime | None
    checked_on: date | None
    last_modified: date | None
    # Sidik isi halaman aslinya, untuk mengetahui kapan halamannya berubah.
    page_hash: str | None
    permission: Permission
    # Baru true setelah orang mencocokkannya. Program ini tidak pernah mengisinya.
    verified: bool = False


class Document(_Model):
    document_id: str
    title: str
    category: Category
    campus: str
    language: str
    content: str
    source: DocumentSource
    access_level: Literal["PUBLIC"] = "PUBLIC"
    status: Status
    version: int
    content_hash: str
    review_due_on: date


class Level(StrEnum):
    OK = "ok"
    WARNING = "warning"  # perlu dilihat orang
    ERROR = "error"  # dokumennya ditolak


class Check(_Model):
    name: str
    level: Level
    message: str


class Report(_Model):
    document_id: str
    url: str
    checked_at: datetime
    status: Status
    version: int | None
    checks: list[Check]
