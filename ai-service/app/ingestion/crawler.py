"""
Mengambil halaman yang terdaftar di manifest, satu per satu. Tautan di dalam halaman tidak pernah
diikuti. robots.txt dibaca lagi setiap kali program dijalankan.
"""

import re
import time
from urllib.parse import urljoin, urlsplit

from protego import Protego

from ..config import Settings
from ..schemas.source import Manifest, Source
from ..urls import same_page
from . import fetcher
from .fetcher import FetchError, Response

MAX_REDIRECTS = 3
MAX_PAUSE = 60
MAX_ROBOTS_BYTES = 50_000
HTML = ("text/html", "application/xhtml+xml")
# Tanda dari pemilik situs bahwa isinya tidak boleh dipakai untuk jawaban AI (contentsignals.org).
NO_AI_INPUT = re.compile(r"^[ \t]*content-signal[ \t]*:.*\bai-input[ \t]*=[ \t]*no\b", re.I | re.M)


class Crawler:
    def __init__(self, manifest: Manifest, settings: Settings):
        self._manifest = manifest
        self._settings = settings
        self._robots: dict[str, Protego] = {}
        self._last_request: float | None = None

    def fetch(self, source: Source) -> Response:
        """Halaman sumber ini, atau FetchError berisi alasannya."""
        url = source.url
        for _ in range(MAX_REDIRECTS + 1):
            self._check_robots(url)
            response = self._get(url)
            if response.status not in (301, 302, 303, 307, 308):
                break
            url = self._redirect(url, response)
        else:
            raise FetchError(f"{source.url} dialihkan lebih dari {MAX_REDIRECTS} kali")
        if response.status != 200:
            raise FetchError(f"{url} menjawab {response.status}")
        if response.media_type not in HTML:
            raise FetchError(f"{url} bukan halaman web, tetapi {response.media_type or 'kosong'}")
        return response

    def _redirect(self, url: str, response: Response) -> str:
        """Hanya antara alamat dengan dan tanpa garis miring di ujungnya."""
        target = urljoin(url, response.headers.get("location", ""))
        if not same_page(target, url):
            raise FetchError(
                f"{url} dialihkan ke {target}. "
                "Periksa halaman itu, lalu perbarui alamatnya di manifest."
            )
        return target

    def _get(self, url: str) -> Response:
        if self._last_request is not None:
            wait = self._last_request + self._pause(urlsplit(url).netloc) - time.monotonic()
            time.sleep(max(0, wait))
        try:
            return fetcher.get(url, self._manifest.allowed_domains, self._settings)
        finally:
            self._last_request = time.monotonic()

    def _pause(self, host: str) -> float:
        rules = self._robots.get(host)
        asked = (rules and rules.crawl_delay(self._settings.user_agent)) or 0
        if asked > MAX_PAUSE:
            raise FetchError(f"robots.txt {host} meminta jeda {asked:g} detik, jadi dilewati")
        return max(asked, self._settings.delay_seconds)

    def _check_robots(self, url: str) -> None:
        host = urlsplit(url).netloc
        if host not in self._robots:
            self._robots[host] = self._read_robots(host)
        if not self._robots[host].can_fetch(url, self._settings.user_agent):
            raise FetchError(f"robots.txt {host} melarang {url}")

    def _read_robots(self, host: str) -> Protego:
        """Tidak terbaca dianggap melarang. Hanya 404 dan 410 yang berarti tanpa aturan."""
        response = self._get(f"https://{host}/robots.txt")
        if response.status in (404, 410):
            return Protego.parse("")
        if response.status != 200 or response.media_type != "text/plain":
            raise FetchError(
                f"robots.txt {host} tidak terbaca "
                f"({response.status}, {response.media_type or 'tanpa jenis'}), jadi dilewati"
            )
        try:
            text = response.body.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = "\0"
        if "\0" in text or len(response.body) > MAX_ROBOTS_BYTES:
            raise FetchError(f"robots.txt {host} rusak atau terlalu besar, jadi dilewati")
        if NO_AI_INPUT.search(text):
            raise FetchError(f"robots.txt {host} melarang isinya dipakai untuk jawaban AI")
        return Protego.parse(text)
