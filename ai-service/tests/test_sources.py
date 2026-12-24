"""Bentuk manifest, dan manifest beserta ringkasan yang sungguhan."""

import re
from datetime import date

import pytest
from conftest import HOST, manifest, source
from pydantic import ValidationError

from app.config import Settings
from app.ingestion import validator
from app.schemas.document import Level
from app.schemas.source import Permission, load_manifest, load_summary


@pytest.mark.parametrize(
    "options",
    [
        {"url": "https://lain.example/"},
        {"url": f"http://{HOST}/"},
        {"id": "../../luar"},
        {"id": "Huruf Besar"},
        {"category": "lainnya"},
        {"permission_note": " "},
        {"must_contain": []},
        {"enabled": False},
        {"salah_ketik": 1},
    ],
)
def test_refuses_a_wrong_manifest(options):
    with pytest.raises(ValidationError):
        manifest({**source(), **options})


@pytest.mark.parametrize("other", [source(path="/lain/"), source("lain", "/halaman")])
def test_refuses_the_same_source_twice(other):
    with pytest.raises(ValidationError):
        manifest(source(), other)


def test_a_source_is_unchecked_until_someone_says_otherwise():
    fields = source()
    del fields["permission"]
    assert manifest(fields).sources[0].permission is Permission.UNCHECKED


MANIFEST = """
campus: Kampus tes
allowed_domains: [kampus.example]
sources:
  - id: halaman
    url: https://kampus.example/
    title: Judul
    category: campus
    language: id
    permission_note: Untuk tes.
    must_contain: [Judul]
"""


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("    language: id\n", "", "language di sumber halaman belum diisi"),
        ("language: id", "language: jawa", "language di sumber halaman tidak boleh 'jawa'"),
        ("language: id", "language: id\n    judul: x", "judul di sumber halaman tidak dikenal"),
        ("must_contain: [Judul]", "must_contain: []", "halaman: must_contain wajib diisi"),
        ("title: Judul", "title: Judul: dua", "penulisannya salah di sekitar baris 7"),
        ("sources:", "sumber:", "sources belum diisi; sumber tidak dikenal"),
        (MANIFEST, "", "isiannya tidak terbaca"),
    ],
)
def test_a_mistake_in_the_manifest_is_explained(tmp_path, old, new, message):
    path = tmp_path / "sumber.yaml"
    path.write_text(MANIFEST, "utf-8")
    assert load_manifest(path).sources[0].id == "halaman"
    path.write_text(MANIFEST.replace(old, new), "utf-8")
    with pytest.raises(ValueError, match=re.escape(message)):
        load_manifest(path)


@pytest.mark.parametrize(
    ("header", "message"),
    [
        (
            "title: Judul\nchecked_on: 25 Desember 2026\ndrafted_by: ai",
            "checked_on harus ditulis seperti 2026-12-25",
        ),
        (
            "title: Judul\nchecked_on: 2026-12-25\ndrafted_by: manusia",
            "drafted_by tidak boleh 'manusia'",
        ),
        ("title: Judul: dua", "penulisannya salah di sekitar baris 2"),
        ("tanpa isian", "isiannya tidak terbaca"),
    ],
)
def test_a_mistake_in_a_summary_is_explained(tmp_path, header, message):
    path = tmp_path / "ringkasan.md"
    path.write_text(f"---\n{header}\n---\n\nIsinya.\n", "utf-8")
    with pytest.raises(ValueError, match=re.escape(message)):
        load_summary(path)


def test_an_empty_setting_means_the_default(monkeypatch):
    monkeypatch.setenv("INGEST_DELAY_SECONDS", "")
    monkeypatch.setenv("INGEST_DATA_DIR", "")
    assert (Settings().delay_seconds, Settings().data_dir.name) == (5, "datasets")


settings = Settings()
real = load_manifest(settings.manifest)


def test_real_manifest_reads_only_support_and_curriculum_pages():
    assert set(real.allowed_domains) == {
        "support.binus.ac.id",
        "curriculum.binus.ac.id",
        "binus.ac.id",
    }
    for item in real.sources:
        if item.url.startswith("https://binus.ac.id/"):
            assert item.access == "manual"


def test_every_summary_belongs_to_a_source():
    names = {path.stem for path in settings.summaries_dir.glob("*.md")}
    assert names <= {item.id for item in real.sources}


@pytest.mark.parametrize(
    "item",
    [item for item in real.sources if item.enabled and item.permission is Permission.FACTS_ONLY],
    ids=lambda item: item.id,
)
def test_real_summaries_are_safe(item):
    summary = load_summary(settings.summaries_dir / f"{item.id}.md")
    assert summary, f"summaries/{item.id}.md belum ada"
    checks = validator.check_content(f"{summary.title}\n{summary.content}")
    assert [check for check in checks if check.level is Level.ERROR] == []
    assert summary.checked_on >= date(2026, 12, 24)
