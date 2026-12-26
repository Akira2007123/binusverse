"""Bagian yang sama untuk semua endpoint: aplikasi WSGI tanpa framework, batas, dan galat."""

import json
import smtplib
import sys
import threading
import time
import traceback
import uuid
from collections.abc import Callable, Iterable
from http import HTTPStatus
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import psycopg

from . import events, mailer, settings
from .database import database
from .errors import ApiError
from .settings import MAILS_PER_NETWORK, MAILS_PER_NETWORK_AND_ADDRESS, MAX_BODY_BYTES

Environ = dict[str, object]
App = Callable[[Environ, Callable], Iterable[bytes]]


class _Counter:
    """
    Hitungan per jendela waktu, hanya di memori server ini; alamat IP tidak pernah disimpan atau
    ditulis di log.
    """

    def __init__(self, seconds: int):
        self.seconds = seconds
        self._lock = threading.Lock()
        self._counts: dict[tuple[str, ...], int] = {}
        self._window = 0

    def add(self, *key: str) -> int:
        window = int(time.monotonic() // self.seconds)
        with self._lock:
            if window != self._window or len(self._counts) >= 10_000:
                self._counts.clear()
                self._window = window
            self._counts[key] = self._counts.get(key, 0) + 1
            return self._counts[key]


_requests = _Counter(60)
_chats = _Counter(60)
_mails = _Counter(3600)
_reports = _Counter(3600)


def _address(environ: Environ) -> str:
    """
    Di Vercel REMOTE_ADDR diisi dari header yang ditulis Vercel sendiri. Kunci HTTP_X_REAL_IP
    tidak dipakai, karena pengunjung bisa menimpanya dengan header `X_Real_Ip` (garis bawah).
    """
    address = environ.get("REMOTE_ADDR")
    if settings.local:  # supaya tes bisa meniru banyak pengunjung
        address = environ.get("HTTP_X_REAL_IP") or address
    return str(address or "").split(",")[0].strip()


class Request:
    def __init__(self, environ: Environ):
        self._environ = environ

    def count_mail(self, email_key: str) -> None:
        """Satu jaringan tidak boleh menghabiskan jatah email seluruh situs."""
        address = _address(self._environ)
        if (
            _mails.add(address, email_key) > MAILS_PER_NETWORK_AND_ADDRESS
            or _mails.add(address) > MAILS_PER_NETWORK
        ):
            raise ApiError("MAIL_LIMIT", retry_after=_mails.seconds)

    def count_chat(self, visitor_id: int) -> None:
        if _chats.add(str(visitor_id)) > settings.CHATS_PER_MINUTE:
            raise ApiError("RATE_LIMITED", retry_after=_chats.seconds)

    def fields(self, *names: str) -> dict[str, str]:
        """Isi JSON. Harus tepat memuat `names`, semuanya teks."""
        media_type = str(self._environ.get("CONTENT_TYPE", "")).split(";")[0].strip().lower()
        if media_type != "application/json":
            raise ApiError("UNSUPPORTED_MEDIA")
        length = str(self._environ.get("CONTENT_LENGTH") or "0")
        if not length.isdecimal():
            raise ApiError("INVALID_INPUT")
        if int(length) > MAX_BODY_BYTES:
            raise ApiError("PAYLOAD_TOO_LARGE")
        try:
            body = json.loads(self._environ["wsgi.input"].read(int(length)))
        except (ValueError, RecursionError):
            raise ApiError("INVALID_INPUT") from None
        if (
            not isinstance(body, dict)
            or body.keys() != set(names)
            or not all(isinstance(value, str) for value in body.values())
        ):
            raise ApiError("INVALID_INPUT")
        try:
            # JSON boleh memuat separuh emoji (\ud83d), yang tidak bisa diubah menjadi byte.
            "".join(body.values()).encode()
        except UnicodeEncodeError:
            raise ApiError("INVALID_INPUT") from None
        return body

    def query(self, name: str) -> str:
        """Isian di alamat, atau kosong. Alamat bisa tercatat di log: jangan untuk data pribadi."""
        try:
            values = parse_qs(str(self._environ.get("QUERY_STRING", "")), max_num_fields=10)
        except ValueError:
            raise ApiError("INVALID_INPUT") from None
        return values.get(name, [""])[0]

    def cookie(self, name: str) -> str | None:
        """SimpleCookie tidak dipakai: satu cookie lain yang aneh membuatnya membuang semuanya."""
        for part in str(self._environ.get("HTTP_COOKIE", "")).split(";"):
            key, _, value = part.strip().partition("=")
            if key == cookie_name(name):
                return value
        return None


class Reply:
    def __init__(self, status: int, data: object):
        self.status, self.data = status, data
        self.cookies: list[str] = []

    def set_cookie(self, name: str, value: str, seconds: int) -> "Reply":
        secure = "" if settings.dev_cookies else "; Secure"
        self.cookies.append(
            f"{cookie_name(name)}={value}; Path=/; Max-Age={seconds}; HttpOnly;"
            f" SameSite=Strict{secure}"
        )
        return self

    def drop_cookie(self, name: str) -> "Reply":
        return self.set_cookie(name, "", 0)


Handler = Callable[[Request], Reply]


def cookie_name(name: str) -> str:
    """Awalan __Host- membuat browser hanya menerimanya lewat HTTPS dari situs ini sendiri."""
    return name if settings.dev_cookies else f"__Host-{name}"


def _assert_same_origin(environ: Environ) -> None:
    """Perlindungan CSRF, bersama cookie SameSite=Strict. Browser selalu mengirim Origin."""
    host = environ.get("HTTP_X_FORWARDED_HOST") or environ.get("HTTP_HOST")
    try:
        origin = urlsplit(str(environ.get("HTTP_ORIGIN", ""))).netloc
    except ValueError:
        origin = ""
    if not origin or origin != host:
        raise ApiError("FORBIDDEN_ORIGIN")


def _database_causes(cause: psycopg.Error) -> list[str]:
    """
    Kode galatnya, atau potongan pesan yang dikenal bila koneksinya gagal sebelum ada kode. Pesan
    lengkapnya bisa memuat nama akun dan alamat server.
    """
    if cause.sqlstate:
        return [cause.sqlstate]
    known = (
        *("password authentication failed", "tenant or user not found", "certificate"),
        *(
            "connection refused",
            "resolve host",
            "timeout",
            "server closed the connection",
            "connection is closed",
        ),
    )
    message = str(cause).lower()
    return [text for text in known if text in message]


_FOLDER = str(Path(__file__).parent)


def _log(level: str, route: str, request_id: str, code: str, cause: Exception | None) -> None:
    """Satu baris JSON. Isian, IP, dan pesan galat asli sengaja tidak ditulis."""
    line = {"level": level, "route": route, "requestId": request_id, "code": code}
    if cause:
        line["type"] = type(cause).__name__
        if isinstance(cause, psycopg.Error):
            line["causes"] = _database_causes(cause)
        if isinstance(cause, smtplib.SMTPResponseException):
            line["causes"] = [str(cause.smtp_code)]
        if code == "INTERNAL":  # kesalahan di kode kita sendiri: cukup tempatnya, tanpa isinya
            own = [f for f in traceback.extract_tb(cause.__traceback__) if _FOLDER in f.filename]
            line["at"] = f"{Path(own[-1].filename).name}:{own[-1].lineno}"
    print(json.dumps(line), file=sys.stderr, flush=True)
    if cause and settings.local:
        traceback.print_exception(cause)


def _code_for(cause: Exception) -> str:
    """Kode galat untuk log dan pengunjung, menurut asal kegagalannya."""
    if isinstance(cause, ApiError):
        return cause.code
    if isinstance(cause, psycopg.Error):
        return "DATABASE_UNAVAILABLE"
    if isinstance(cause, smtplib.SMTPException | OSError):
        return "MAIL_UNAVAILABLE"
    return "INTERNAL"


# Dicatat supaya percobaan pembobolan terlihat di log Vercel.
_WATCHED = {
    *("INVALID_CREDENTIALS", "ACCOUNT_LOCKED", "ACCOUNT_LOCKED_TODAY", "INVALID_CODE"),
    *("MAIL_LIMIT", "MAIL_QUOTA"),
}


def notify(deliver: Callable[[], None] = events.deliver) -> None:
    """
    Email pemberitahuan ke pengelola. Kalau gagal, permintaan yang sedang dilayani tidak ikut
    gagal. Catatan keamanan dicoba lagi oleh pembersihan harian.
    """
    try:
        deliver()
    except mailer.MailSettingsError:
        pass  # website admin boleh tanpa akun email: dikirim oleh pembersihan harian situs publik
    except Exception as cause:
        _log("error", "notify", "", _code_for(cause), cause)


def _report(route: str, code: str) -> None:
    """Catatan keamanan dari jawaban galat, paling banyak satu per jam untuk tiap jenis."""
    kind = events.for_error(route, code)
    if not kind or _reports.add(kind, route) > 1:
        return
    try:
        with database() as cursor:
            events.record(cursor, kind, route if kind == "server_error" else "", every_hours=1)
    except Exception as cause:
        _log("error", "events", "", "DATABASE_UNAVAILABLE", cause)
        return
    if code != "MAIL_UNAVAILABLE":  # server emailnya baru saja tidak menjawab
        notify()


def make_app(route: str, per_minute: int, handlers: dict[str, Handler]) -> App:
    """`per_minute`: batas permintaan per alamat IP."""

    def handle(environ: Environ, request_id: str) -> Reply:
        if not settings.serves(route):
            raise ApiError("NOT_FOUND")
        method = str(environ["REQUEST_METHOD"])
        if method not in handlers:
            raise ApiError("METHOD_NOT_ALLOWED")
        if _requests.add(route, _address(environ)) > per_minute:
            raise ApiError("RATE_LIMITED", retry_after=_requests.seconds)
        if method != "GET":
            _assert_same_origin(environ)
        try:
            return handlers[method](Request(environ))
        except ApiError:
            raise
        except Exception as cause:
            code = _code_for(cause)
            _log("error", route, request_id, code, cause)
        raise ApiError(code)

    def app(environ: Environ, start_response: Callable) -> Iterable[bytes]:
        request_id = str(uuid.uuid4())
        headers = [
            ("Content-Type", "application/json"),
            ("X-Content-Type-Options", "nosniff"),  # tidak pernah dibaca sebagai halaman HTML
            ("Cache-Control", "no-store"),
            ("X-Request-Id", request_id),
        ]
        try:
            reply = handle(environ, request_id)
            status = reply.status
            body: object = {"data": reply.data}
            headers += [("Set-Cookie", cookie) for cookie in reply.cookies]
        except ApiError as error:
            if error.code in _WATCHED:
                _log("warn", route, request_id, error.code, None)
            _report(route, error.code)
            status = error.status
            details = {"code": error.code, "message": error.message, "requestId": request_id}
            if error.field:
                details["field"] = error.field
            body = {"error": details}
            if error.retry_after:
                headers.append(("Retry-After", str(error.retry_after)))
            if status == HTTPStatus.METHOD_NOT_ALLOWED:
                headers.append(("Allow", ", ".join(handlers)))
        payload = json.dumps(body).encode()
        headers.append(("Content-Length", str(len(payload))))
        start_response(f"{status} {HTTPStatus(status).phrase}", headers)
        return [payload]

    return app
