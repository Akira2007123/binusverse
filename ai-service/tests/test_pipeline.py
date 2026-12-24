import json

import pytest
from conftest import HOST, manifest, source

from app.ingestion.crawler import Crawler
from app.ingestion.pipeline import Outcome, Pipeline
from app.repositories.files import FileStore
from app.schemas.document import Document, Status

SUMMARY = """---
title: Lantai kampus
checked_on: {checked}
drafted_by: human
---

{text}
"""


@pytest.fixture
def run(site, settings, sleeps):
    """Menjalankan semuanya dari internet sampai berkas, dan mengembalikan hasil tiap sumber."""

    def run(*sources, offline=False):
        found = manifest(*sources)
        store = FileStore(settings.data_dir)
        read = store.load_page if offline else Crawler(found, settings).fetch
        return {r.source.id: r for r in Pipeline(found, settings, store, read).run()}

    return run


@pytest.fixture
def write(settings):
    def write(text, name="halaman", checked="2026-12-10"):
        content = SUMMARY.format(text=text, checked=checked)
        (settings.summaries_dir / f"{name}.md").write_text(content, "utf-8")

    return write


def read(settings, path):
    return json.loads((settings.data_dir / path).read_text("utf-8"))


FACT = "Perpustakaannya ada di lantai 2 dan terbuka untuk semua pengunjung."


def test_makes_a_draft_with_every_field(site, settings, run, write):
    site.article("/halaman/", "<p>Perpustakaan: lantai 2</p>")
    write(FACT)
    result = run()["halaman"]
    assert (result.outcome, result.version) == (Outcome.DRAFT, 1)

    draft = read(settings, "normalized/halaman/v1.json")
    assert draft["title"] == "Lantai kampus"
    assert draft["content"] == FACT
    assert (draft["status"], draft["access_level"], draft["campus"]) == (
        "draft",
        "PUBLIC",
        "Kampus tes",
    )
    assert draft["source"]["url"] == f"https://{HOST}/halaman/"
    assert draft["source"]["domain"] == HOST
    assert draft["source"]["last_modified"] == "2026-12-01"
    assert draft["source"]["checked_on"] == "2026-12-10"
    assert draft["source"]["verified"] is False
    assert draft["review_due_on"] == "2027-03-10"
    assert len(draft["content_hash"]) == len(draft["source"]["page_hash"]) == 64
    assert read(settings, "reports/halaman.json")["status"] == "draft"
    log = (settings.data_dir / "log.jsonl").read_text("utf-8").splitlines()
    assert json.loads(log[0])["status"] == "draf"


def test_never_approves_anything(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    run()
    statuses = {
        Document.model_validate_json(path.read_bytes()).status
        for path in (settings.data_dir / "normalized").rglob("*.json")
    }
    assert statuses == {Status.DRAFT}


def test_a_new_version_only_when_something_changed(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    assert [run()["halaman"].version, run()["halaman"].version] == [1, 1]
    write(f"{FACT} Gratis.")
    assert run()["halaman"].version == 2
    site.article("/halaman/", "<p>lantai 2 dan 3</p>")
    assert run()["halaman"].version == 3
    assert read(settings, "normalized/halaman/v1.json")["content"] == FACT


def test_a_moved_mark_in_a_table_is_a_change(site, settings, run, write):
    table = "<table><tr><th>Lantai 2</th><th>A</th><th>B</th></tr><tr><td>Film</td>{}</tr></table>"
    site.article("/halaman/", table.format("<td>-</td><td>\u2713</td>"))
    write(FACT)
    run()
    site.article("/halaman/", table.format("<td>\u2713</td><td>-</td>"))
    assert run()["halaman"].version == 2


def test_waits_for_a_summary_and_never_uses_the_original_text(site, settings, run):
    site.article("/halaman/", "<p>Kalimat asli milik situs.</p>")
    assert run()["halaman"].outcome is Outcome.WAITING
    assert not (settings.data_dir / "normalized").exists()
    assert "Kalimat asli" in (settings.data_dir / "extracted/halaman.md").read_text("utf-8")


def test_uses_the_original_text_only_with_permission(site, settings, run):
    site.article("/halaman/", "<p>Kalimat asli milik situs.</p>")
    result = run(source(permission="granted"))["halaman"]
    assert result.outcome is Outcome.DRAFT
    assert "Kalimat asli" in read(settings, "normalized/halaman/v1.json")["content"]


def test_link_only_and_manual_sources_are_never_requested(site, settings, run, write):
    write(FACT, "buka-sendiri")
    results = run(
        source("tautan", "/tautan/", permission="link_only"),
        source("buka-sendiri", "/buka/", access="manual"),
        source("mati", "/mati/", enabled=False, note="Untuk tes."),
    )
    assert {name: result.outcome for name, result in results.items()} == {
        "tautan": Outcome.LINK_ONLY,
        "buka-sendiri": Outcome.DRAFT,
    }
    assert site.requests == []
    draft = read(settings, "normalized/buka-sendiri/v1.json")
    assert draft["source"]["retrieved_at"] is None
    assert draft["source"]["checked_on"] == "2026-12-10"


def test_a_rejected_document_keeps_the_previous_draft(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    run()
    write("Perpustakaannya ada di lantai 9 dan terbuka untuk semua pengunjung.")
    assert run()["halaman"].outcome is Outcome.REJECTED
    assert read(settings, "rejected/halaman.json")["status"] == "rejected"
    assert read(settings, "reports/halaman.json")["status"] == "rejected"
    assert len(list((settings.data_dir / "normalized/halaman").iterdir())) == 1
    write(FACT)
    assert run()["halaman"].outcome is Outcome.DRAFT
    assert not (settings.data_dir / "rejected/halaman.json").exists()


def test_a_failure_replaces_the_report_but_not_the_draft(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    run()
    site.robots("User-agent: *\nDisallow: /\n")
    assert run()["halaman"].outcome is Outcome.FAILED
    report = read(settings, "reports/halaman.json")
    assert report["status"] == "rejected"
    assert "melarang" in report["checks"][0]["message"]
    assert (settings.data_dir / "normalized/halaman/v1.json").exists()


def test_a_failing_source_does_not_stop_the_others(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    write("tanpa bagian di atas", "rusak")
    (settings.summaries_dir / "rusak.md").write_text("tanpa bagian di atas", "utf-8")
    site.article("/rusak/", "")
    results = run(source("hilang", "/hilang/"), source("rusak", "/rusak/"), source())
    assert [result.outcome for result in results.values()] == [
        Outcome.FAILED,
        Outcome.FAILED,
        Outcome.DRAFT,
    ]
    log = (settings.data_dir / "log.jsonl").read_text("utf-8").splitlines()
    assert "menjawab 404" in json.loads(log[0])["message"]


def test_rejects_the_same_text_twice(site, settings, run, write):
    for path in ("/halaman/", "/kedua/"):
        site.article(path, "<p>lantai 2</p>")
    write(FACT)
    write(FACT, "kedua")
    sources = (source(), source("kedua", "/kedua/"))
    for _ in range(2):
        outcomes = [result.outcome for result in run(*sources).values()]
        assert outcomes == [Outcome.DRAFT, Outcome.REJECTED]


def test_checking_offline_needs_a_page_that_was_fetched_before(site, settings, run, write):
    write(FACT)
    assert run(offline=True)["halaman"].outcome is Outcome.FAILED
    assert not (settings.data_dir / "normalized").exists()


def test_the_saved_page_keeps_its_rules_and_belongs_to_one_address(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>", x_robots_tag="noindex")
    write(FACT)
    assert run()["halaman"].outcome is Outcome.REJECTED
    assert run(offline=True)["halaman"].outcome is Outcome.REJECTED
    moved = run(source(path="/baru/"), offline=True)["halaman"]
    assert moved.outcome is Outcome.FAILED
    assert "belum pernah diambil" in moved.checks[0].message


def test_other_files_beside_the_drafts_are_ignored(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    run()
    folder = settings.data_dir / "normalized/halaman"
    (folder / "v1 - Copy.json").write_text("salinan", "utf-8")
    (folder / "v1.json").write_text((folder / "v1.json").read_text("utf-8"), "utf-8-sig")
    assert run()["halaman"].version == 1
    (folder / "v1.json").write_text("rusak", "utf-8")
    assert "v1.json rusak" in run()["halaman"].checks[0].message


def test_says_when_a_summary_is_due_again_or_not_yet_allowed(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>", updated="1 January 2026")
    write(FACT, checked="2026-02-01")
    result = run(source(permission="unchecked"))["halaman"]
    assert result.outcome is Outcome.DRAFT
    messages = " ".join(check.message for check in result.checks if check.level == "warning")
    assert "Izin pemakaiannya belum diperiksa" in messages
    assert "Harus dicocokkan lagi sejak 2026-05-02" in messages


def test_checks_again_without_internet(site, settings, run, write):
    site.article("/halaman/", "<p>lantai 2</p>")
    write(FACT)
    run()
    before = len(site.requests)
    write(f"{FACT} Gratis.")
    result = run(offline=True)["halaman"]
    assert (result.outcome, result.version) == (Outcome.DRAFT, 2)
    assert len(site.requests) == before
