"""
Satu permintaan HTTPS yang aman, tanpa mengikuti pengalihan.

Yang dicegah: program ini dipakai untuk menjangkau alamat di dalam jaringan (SSRF). Nama domain
diubah menjadi alamat IP sekali saja, alamat itu diperiksa, lalu koneksinya dibuka ke alamat yang
sama. Jadi jawaban DNS yang berganti di antara pemeriksaan dan koneksi tidak berpengaruh.
"""

import ipaddress
import socket
import time
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, datetime

import httpcore
import httpx

from ..config import Settings
from ..urls import check_url


class FetchError(Exception):
    """Halamannya tidak diambil. Pesannya untuk dibaca orang."""


@dataclass(frozen=True)
class Response:
    url: str
    status: int
    headers: httpx.Headers
    body: bytes
    retrieved_at: datetime

    @property
    def media_type(self) -> str:
        return self.headers.get("content-type", "").split(";")[0].strip().lower()


def resolve(host: str) -> list[str]:
    """Hanya IPv4: alamat IPv6 punya banyak cara untuk membungkus alamat IPv4 di dalam jaringan."""
    found = socket.getaddrinfo(host, 443, socket.AF_INET, socket.SOCK_STREAM)
    return [address[4][0] for address in found]


def public_address(host: str) -> str:
    try:
        addresses = resolve(host)
    except OSError as error:
        raise FetchError(f"domain {host} tidak ditemukan") from error
    for address in addresses:
        ip = ipaddress.ip_address(address)
        if not ip.is_global or ip.is_multicast:
            raise FetchError(f"domain {host} mengarah ke alamat di dalam jaringan, ditolak")
    return addresses[0]


class _Stream(httpcore.NetworkStream):
    """Memastikan batas waktunya untuk seluruh permintaan, bukan per potongan data."""

    def __init__(self, stream: httpcore.NetworkStream, deadline: float):
        self._stream = stream
        self._deadline = deadline

    def _left(self) -> float:
        left = self._deadline - time.monotonic()
        if left <= 0:
            raise httpcore.ReadTimeout("batas waktu habis")
        return left

    def read(self, max_bytes: int, timeout: float | None = None) -> bytes:
        return self._stream.read(max_bytes, self._left())

    def write(self, buffer: bytes, timeout: float | None = None) -> None:
        self._stream.write(buffer, self._left())

    def close(self) -> None:
        self._stream.close()

    def start_tls(self, ssl_context, server_hostname=None, timeout=None) -> "_Stream":
        stream = self._stream.start_tls(ssl_context, server_hostname, self._left())
        return _Stream(stream, self._deadline)

    def get_extra_info(self, info: str) -> object:
        return self._stream.get_extra_info(info)


class _PublicBackend(httpcore.SyncBackend):
    """Membuka koneksi langsung ke alamat IP yang sudah diperiksa."""

    def __init__(self, deadline: float):
        self._deadline = deadline

    def connect_tcp(self, host, port, timeout=None, local_address=None, socket_options=None):
        address = public_address(host)
        left = max(self._deadline - time.monotonic(), 0.001)
        stream = super().connect_tcp(address, port, left, local_address, socket_options)
        return _Stream(stream, self._deadline)


class _Transport(httpx.HTTPTransport):
    """Transport httpx dengan koneksi di atas. Sertifikat tetap dicocokkan dengan nama domainnya."""

    def __init__(self, deadline: float):
        self._pool = httpcore.ConnectionPool(
            ssl_context=ssl_context(), network_backend=_PublicBackend(deadline)
        )


def ssl_context():
    return httpx.create_ssl_context(trust_env=False)


def get(url: str, domains: Iterable[str], settings: Settings) -> Response:
    """Mengambil satu alamat. Pengalihan dikembalikan apa adanya (status 3xx)."""
    try:
        check_url(url, domains)
    except ValueError as error:
        raise FetchError(str(error)) from error
    # Tanpa kompresi, supaya data kecil yang mengembang menjadi raksasa tidak mungkin terjadi.
    headers = {"user-agent": settings.user_agent, "accept-encoding": "identity"}
    deadline = time.monotonic() + settings.timeout_seconds
    try:
        with (
            # trust_env=False: proxy dari lingkungan akan melewati pemeriksaan alamat IP.
            httpx.Client(transport=_Transport(deadline), trust_env=False) as client,
            client.stream("GET", url, headers=headers) as response,
        ):
            if response.headers.get("content-encoding", "identity").lower() != "identity":
                raise FetchError(f"{url} mengirim isi yang dikompres padahal tidak diminta")
            body = bytearray()
            for part in response.iter_raw():
                body += part
                if len(body) > settings.max_bytes:
                    raise FetchError(f"{url} lebih besar dari {settings.max_bytes} byte")
    except httpx.TimeoutException as error:
        raise FetchError(f"{url} tidak selesai dalam {settings.timeout_seconds:g} detik") from error
    except httpx.HTTPError as error:
        raise FetchError(f"{url} tidak bisa dibuka: {error}") from error
    return Response(url, response.status_code, response.headers, bytes(body), datetime.now(UTC))
