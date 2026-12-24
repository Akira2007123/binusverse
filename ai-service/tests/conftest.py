"""
Server HTTPS sungguhan di komputer ini, yang berpura-pura menjadi domain di manifest. Hanya dua hal
yang diganti: jawaban DNS, dan ke mana koneksinya akhirnya dibuka.
"""

import ssl
import threading
import time
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import httpcore
import pytest
import trustme

from app.config import Settings
from app.ingestion import fetcher
from app.schemas.source import Manifest

PUBLIC_IP = "8.8.8.8"
HOST = "kampus.example"
WORDS = " ".join(f"kata{number}" for number in range(60))


@dataclass
class Site:
    """Isi situs: alamat -> (status, header, isi). Isi boleh berupa fungsi yang menulis sendiri."""

    pages: dict = field(default_factory=dict)
    requests: list = field(default_factory=list)
    connections: list = field(default_factory=list)
    dns: dict = field(default_factory=dict)

    def html(self, path: str, body: str, status: int = 200, **headers: str) -> None:
        headers = {name.replace("_", "-"): value for name, value in headers.items()}
        self.pages[path] = (
            status,
            {"content-type": "text/html; charset=utf-8", **headers},
            body.encode(),
        )

    def article(self, path: str, body: str, updated: str = "1 December 2026", **options) -> None:
        self.html(
            path,
            f"<html><head><title>Judul - Situs</title></head><body><nav>Menu</nav><main><article>"
            f"<h1>Judul</h1><p>Last Updated: {updated} 10:00</p>{body}<p>{WORDS}</p>"
            f"</article></main><footer>Hak cipta</footer></body></html>",
            **options,
        )

    def robots(self, text: str, status: int = 200, kind: str = "text/plain") -> None:
        self.pages["/robots.txt"] = (status, {"content-type": kind}, text.encode())


@pytest.fixture
def site(monkeypatch):
    site = Site()
    site.robots("User-agent: *\nDisallow: /tertutup/\n")

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            site.requests.append((self.headers["host"], self.path, dict(self.headers)))
            missing = (404, {"content-type": "text/plain"}, b"")
            status, headers, body = site.pages.get(self.path, missing)
            self.send_response(status)
            for name, value in headers.items():
                self.send_header(name, value)
            if callable(body):
                self.end_headers()
                body(self.wfile)
            else:
                self.send_header("content-length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        def log_message(self, *args):
            pass

    class Server(ThreadingHTTPServer):
        daemon_threads = True

        def handle_error(self, *args):
            """Klien yang memutus koneksi memang yang diuji."""

    authority = trustme.CA()
    server_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    authority.issue_cert(HOST, "lain.example").configure_cert(server_context)
    server = Server(("127.0.0.1", 0), Handler)
    server.socket = server_context.wrap_socket(server.socket, server_side=True)
    threading.Thread(target=server.serve_forever, args=(0.01,), daemon=True).start()

    client_context = ssl.create_default_context()
    authority.configure_trust(client_context)
    connect = httpcore.SyncBackend.connect_tcp

    def to_this_computer(self, host, port, *args):
        site.connections.append((host, port))
        return connect(self, *server.server_address, *args)

    monkeypatch.setattr(httpcore.SyncBackend, "connect_tcp", to_this_computer)
    monkeypatch.setattr(fetcher, "ssl_context", lambda: client_context)
    monkeypatch.setattr(fetcher, "resolve", lambda host: site.dns.get(host, [PUBLIC_IP]))
    yield site
    server.shutdown()
    server.server_close()


@pytest.fixture
def sleeps(monkeypatch):
    """Jeda dicatat, tidak ditunggu."""
    found = []
    monkeypatch.setattr(time, "sleep", found.append)
    return found


@pytest.fixture
def settings(tmp_path, monkeypatch):
    for name in ("USER_AGENT", "DELAY_SECONDS", "TIMEOUT_SECONDS", "MAX_BYTES", "DATA_DIR"):
        monkeypatch.delenv(f"INGEST_{name}", raising=False)
    (tmp_path / "ringkasan").mkdir()
    return Settings(
        data_dir=tmp_path / "datasets",
        summaries_dir=tmp_path / "ringkasan",
        timeout_seconds=5,
        max_bytes=100_000,
    )


def source(name="halaman", path="/halaman/", **options) -> dict:
    return {
        "id": name,
        "url": f"https://{HOST}{path}",
        "title": "Judul",
        "category": "campus",
        "language": "id",
        "permission": "facts_only",
        "permission_note": "Untuk tes.",
        "must_contain": ["Judul"],
        **options,
    }


def manifest(*sources: dict) -> Manifest:
    return Manifest.model_validate(
        {"campus": "Kampus tes", "allowed_domains": [HOST], "sources": sources or [source()]}
    )
