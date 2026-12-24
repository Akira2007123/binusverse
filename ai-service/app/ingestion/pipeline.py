"""
Dari sumber terdaftar menjadi draf: ambil, ambil isinya, rapikan, periksa, simpan. Satu sumber
yang gagal tidak menghentikan yang lain, dan tidak menghapus draf sebelumnya.
"""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from enum import StrEnum

from ..config import WIB, Settings
from ..repositories.files import FileStore
from ..schemas.document import Check, Document, DocumentSource, Level, Report, Status
from ..schemas.source import Access, Manifest, Permission, Source, load_summary
from ..urls import check_url
from . import validator
from .cleaner import clean, plain
from .deduplicator import content_hash
from .extractor import Page, extract
from .fetcher import FetchError, Response


class Outcome(StrEnum):
    DRAFT = "draf"
    REJECTED = "ditolak"
    WAITING = "menunggu ringkasan"
    LINK_ONLY = "tautan saja"
    FAILED = "gagal"


@dataclass(frozen=True)
class Result:
    source: Source
    outcome: Outcome
    version: int | None = None
    checks: tuple[Check, ...] = ()


class Pipeline:
    def __init__(
        self,
        manifest: Manifest,
        settings: Settings,
        store: FileStore,
        read_page: Callable[[Source], Response | None],
    ):
        """`read_page` mengambil dari internet, atau dari halaman yang tersimpan."""
        self._manifest = manifest
        self._settings = settings
        self._store = store
        self._read_page = read_page

    def run(self, only: set[str] | None = None) -> list[Result]:
        return [
            self._one(source)
            for source in self._manifest.sources
            if source.enabled and (not only or source.id in only)
        ]

    def _one(self, source: Source) -> Result:
        stage = "ambil"
        try:
            response = None
            if source.access is Access.AUTOMATIC and source.permission is not Permission.LINK_ONLY:
                response = self._read_page(source)
                if response is None:
                    raise FetchError("Halamannya belum pernah diambil. Jalankan ai:ingest dulu.")
            stage = "olah"
            result = self._process(source, response)
        except (FetchError, OSError, ValueError) as error:
            self._store.log(source.id, stage, "gagal", str(error))
            check = Check(name=stage, level=Level.ERROR, message=str(error))
            self._store.save(None, self._report(source, Status.REJECTED, None, [check]))
            return Result(source, Outcome.FAILED, checks=(check,))
        self._store.log(source.id, "periksa", result.outcome.value)
        return result

    def _process(self, source: Source, response: Response | None) -> Result:
        today = datetime.now(WIB).date()
        checks = [validator.check_permission(source)]
        page = None
        if response:
            page = extract(response)
            self._store.save_page(source, response)
            self._store.save_extracted(source.id, page.text)
            checks += validator.check_page(source, page, today)

        title, content, checked_on = source.title, None, None
        if source.permission is Permission.GRANTED and page:
            content = page.text
        elif source.permission in (Permission.FACTS_ONLY, Permission.UNCHECKED):
            summary = load_summary(self._settings.summaries_dir / f"{source.id}.md")
            if summary:
                title, content, checked_on = (
                    summary.title,
                    clean(summary.content),
                    summary.checked_on,
                )
                checks += validator.check_summary(summary, page, today)
        if content is None:
            link_only = source.permission is Permission.LINK_ONLY
            outcome = Outcome.LINK_ONLY if link_only else Outcome.WAITING
            if any(check.level is Level.ERROR for check in checks):
                outcome = Outcome.REJECTED
            status = Status.REJECTED if outcome is Outcome.REJECTED else Status.DISCOVERED
            self._store.save(None, self._report(source, status, None, checks))
            return Result(source, outcome, checks=tuple(checks))

        checks += validator.check_content(f"{title}\n{content}")
        checks += validator.check_duplicates(content, self._other_drafts(source))
        document = self._document(source, title, content, checked_on, response, page, today)
        if document.review_due_on < today:
            checks.append(
                Check(
                    name="jadwal",
                    level=Level.WARNING,
                    message=f"Harus dicocokkan lagi sejak {document.review_due_on}.",
                )
            )
        if any(check.level is Level.ERROR for check in checks):
            document.status = Status.REJECTED
        self._store.save(document, self._report(source, document.status, document.version, checks))
        outcome = Outcome.REJECTED if document.status is Status.REJECTED else Outcome.DRAFT
        return Result(source, outcome, document.version, tuple(checks))

    def _other_drafts(self, source: Source) -> list[tuple[str, str]]:
        ids = [other.id for other in self._manifest.sources if other.enabled and other != source]
        drafts = [self._store.latest_draft(other) for other in ids]
        return [(draft.document_id, draft.content) for draft in drafts if draft]

    def _document(
        self,
        source: Source,
        title: str,
        content: str,
        checked_on: date | None,
        response: Response | None,
        page: Page | None,
        today: date,
    ) -> Document:
        new_hash = content_hash(f"{title}\n{content}")
        page_hash = content_hash(plain(page.text).lower()) if page else None
        # Versi baru hanya kalau teksnya atau halaman aslinya berubah, jadi yang tidak berubah
        # tidak perlu diperiksa ulang.
        previous = self._store.latest_draft(source.id)
        version = 1
        if previous:
            same = (previous.content_hash, previous.source.page_hash) == (new_hash, page_hash)
            version = previous.version + (0 if same else 1)
        return Document(
            document_id=source.id,
            title=title,
            category=source.category,
            campus=self._manifest.campus,
            language=source.language,
            content=content,
            source=DocumentSource(
                url=source.url,
                domain=check_url(source.url, self._manifest.allowed_domains).netloc,
                retrieved_at=response.retrieved_at if response else None,
                checked_on=checked_on,
                last_modified=page.updated_on if page else None,
                page_hash=page_hash,
                permission=source.permission,
            ),
            status=Status.DRAFT,
            version=version,
            content_hash=new_hash,
            review_due_on=(checked_on or today) + timedelta(days=source.review_every_days),
        )

    @staticmethod
    def _report(source: Source, status: Status, version: int | None, checks: list[Check]) -> Report:
        return Report(
            document_id=source.id,
            url=source.url,
            checked_at=datetime.now(UTC),
            status=status,
            version=version,
            checks=checks,
        )
