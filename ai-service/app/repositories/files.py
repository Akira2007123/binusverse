"""
Penyimpanan di folder datasets/, yang tidak ikut ke GitHub: halaman aslinya hanya untuk
mencocokkan, dan hak ciptanya milik BINUS.

raw/         halaman terakhir yang diambil
extracted/   isinya sebagai Markdown
normalized/  draf, satu berkas per versi
rejected/    dokumen terakhir yang ditolak
reports/     hasil pemeriksaan terakhir
log.jsonl    catatan setiap langkah
"""

import json
from datetime import UTC, datetime
from pathlib import Path

import httpx
from pydantic import BaseModel

from ..ingestion.fetcher import Response
from ..schemas.document import Document, Report, Status
from ..schemas.source import Source


class FileStore:
    def __init__(self, folder: Path):
        self._folder = folder

    def _write(self, name: str, content: bytes) -> None:
        """Lewat berkas sementara, supaya program yang terhenti tidak meninggalkan berkas rusak."""
        path = self._folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_name(f"{path.name}.tmp")
        temporary.write_bytes(content)
        temporary.replace(path)

    def _write_json(self, name: str, model: BaseModel) -> None:
        self._write(name, f"{model.model_dump_json(indent=2)}\n".encode())

    def save_page(self, source: Source, response: Response) -> None:
        meta = {
            "url": source.url,
            "status": response.status,
            "retrieved_at": response.retrieved_at.isoformat(),
            "content_type": response.headers.get("content-type", ""),
            "robots": response.headers.get("x-robots-tag", ""),
        }
        self._write(f"raw/{source.id}.html", response.body)
        self._write(f"raw/{source.id}.json", f"{json.dumps(meta, indent=2)}\n".encode())

    def load_page(self, source: Source) -> Response | None:
        """Halaman yang terakhir diambil dari alamat ini, bukan dari alamatnya yang lama."""
        path = self._folder / "raw" / f"{source.id}.json"
        meta = json.loads(path.read_text("utf-8")) if path.exists() else {}
        if meta.get("url") != source.url:
            return None
        return Response(
            url=meta["url"],
            status=meta["status"],
            headers=httpx.Headers(
                {"content-type": meta["content_type"], "x-robots-tag": meta["robots"]}
            ),
            body=path.with_suffix(".html").read_bytes(),
            retrieved_at=datetime.fromisoformat(meta["retrieved_at"]),
        )

    def save_extracted(self, source_id: str, text: str) -> None:
        self._write(f"extracted/{source_id}.md", f"{text}\n".encode())

    def latest_draft(self, document_id: str) -> Document | None:
        paths = (self._folder / "normalized" / document_id).glob("v*.json")
        versions = (path for path in paths if path.stem[1:].isdecimal())
        latest = max(versions, key=lambda path: int(path.stem[1:]), default=None)
        if not latest:
            return None
        try:
            return Document.model_validate_json(latest.read_text("utf-8-sig"))
        except ValueError:
            raise ValueError(f"{latest} rusak. Hapus berkasnya, lalu jalankan lagi.") from None

    def save(self, document: Document | None, report: Report) -> None:
        name = report.document_id
        self._write_json(f"reports/{name}.json", report)
        if document and document.status is Status.DRAFT:
            self._write_json(f"normalized/{name}/v{document.version}.json", document)
        if document and document.status is Status.REJECTED:
            self._write_json(f"rejected/{name}.json", document)
        else:
            (self._folder / "rejected" / f"{name}.json").unlink(missing_ok=True)

    def log(self, document_id: str, stage: str, status: str, message: str = "") -> None:
        entry = {
            "created_at": datetime.now(UTC).isoformat(timespec="seconds"),
            "document_id": document_id,
            "stage": stage,
            "status": status,
            "message": message,
        }
        self._folder.mkdir(parents=True, exist_ok=True)
        with (self._folder / "log.jsonl").open("a", encoding="utf-8", newline="\n") as file:
            file.write(f"{json.dumps(entry, ensure_ascii=False)}\n")
