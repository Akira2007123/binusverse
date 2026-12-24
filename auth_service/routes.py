"""
Endpoint akun. Di Vercel tiap alamat dijalankan dari file bernama sama di api/, di komputer
sendiri semuanya dari `npm run admin -- server`.

    /api/admin/session     POST masuk (dua langkah), DELETE keluar, GET catatan keamanan
    /api/admin/visitors    POST cari di daftar pengunjung, DELETE hapus satu
    /api/account           GET data sendiri
    /api/account/session   POST masuk, DELETE keluar
    /api/account/register  POST isi formulir (kode dikirim), PUT masukkan kode (akun jadi)
    /api/account/password  POST minta kode, PUT kode dan kata sandi baru
    /api/account/cleanup   GET buang data kedaluwarsa, dipanggil Vercel tiap hari (vercel.json)
"""

import re

from . import admins, attempts, events, mailer, sessions, visitor_list, visitors
from .admins import ADMINS, USERNAME
from .database import database
from .errors import ApiError
from .registration import parse, parse_email
from .settings import (
    ADMIN_SESSION_HOURS,
    CODE_MINUTES,
    VISITOR_SESSION_HOURS,
    registration_open,
)
from .visitors import VISITORS
from .web import Reply, Request, make_app, notify

# Harus sama dengan ADMIN_COOKIE di src/server/adminSession.ts.
ADMIN_COOKIE = "bv_admin"
VISITOR_COOKIE = "bv_account"
CODE_COOKIE = "bv_code"

_VISITOR_ID = re.compile(r"0|[1-9][0-9]{0,8}")


def _admin_log_in(request: Request) -> Reply:
    """Tanpa `code`: kata sandinya diperiksa dulu, lalu kode dari HP diminta."""
    form = request.fields("username", "password", "code")
    username = form["username"].strip().lower()
    if not form["password"] or not username:
        raise ApiError("INVALID_INPUT")
    if not USERNAME.fullmatch(username):
        raise ApiError("INVALID_CREDENTIALS")
    with database() as cursor:
        if not form["code"]:
            setup = admins.ask_code(cursor, username, form["password"])
            return Reply(200, {"signedIn": False, "setup": setup})
        token = admins.log_in(
            cursor, username, form["password"], form["code"], request.cookie(ADMIN_COOKIE)
        )
    notify()
    return Reply(200, {"signedIn": True}).set_cookie(
        ADMIN_COOKIE, token, ADMIN_SESSION_HOURS * 3600
    )


def _admin_log_out(request: Request) -> Reply:
    with database() as cursor:
        sessions.log_out(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
    return Reply(200, {"signedIn": False}).drop_cookie(ADMIN_COOKIE)


def _admin_events(request: Request) -> Reply:
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        return Reply(200, {"events": events.latest(cursor)})


def _admin_find_visitors(request: Request) -> Reply:
    """POST, karena alamat permintaan bisa tercatat di log, dan yang dicari bisa nama atau nomor."""
    query = visitor_list.parse(request.fields(*visitor_list.FIELDS))
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        visitors.purge_codes(cursor)
        return Reply(200, visitor_list.find(cursor, query))


def _admin_delete_visitor(request: Request) -> Reply:
    form = request.fields("id")
    with database() as cursor:
        admin_id = sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        if not _VISITOR_ID.fullmatch(form["id"]):
            raise ApiError("INVALID_INPUT")
        with cursor.connection.transaction():
            deleted = visitors.delete(cursor, int(form["id"]))
            if deleted:
                name = admins.username_of(cursor, admin_id)
                events.record(cursor, "visitor_deleted", f"ID {form['id']} oleh {name}")
        return Reply(200, {"deleted": deleted})


def _signed_in(token: str) -> Reply:
    return Reply(200, {"signedIn": True}).set_cookie(
        VISITOR_COOKIE, token, VISITOR_SESSION_HOURS * 3600
    )


def _log_in(request: Request) -> Reply:
    form = request.fields("email", "password")
    _, key = parse_email(form["email"])
    with database() as cursor:
        return _signed_in(
            sessions.log_in(cursor, VISITORS, key, form["password"], request.cookie(VISITOR_COOKIE))
        )


def _log_out(request: Request) -> Reply:
    with database() as cursor:
        sessions.log_out(cursor, VISITORS, request.cookie(VISITOR_COOKIE))
    return Reply(200, {"signedIn": False}).drop_cookie(VISITOR_COOKIE)


def _profile(request: Request) -> Reply:
    with database() as cursor:
        visitor_id = sessions.require(cursor, VISITORS, request.cookie(VISITOR_COOKIE))
        return Reply(200, visitors.profile(cursor, visitor_id))


def _send_code(pending: visitors.Pending) -> Reply:
    """Dikirim setelah koneksi database ditutup, karena server email bisa lambat."""
    try:
        if pending.mail:
            mailer.send(pending.mail)
    except Exception:
        with database() as cursor:
            visitors.cancel(cursor, pending)
        raise
    return Reply(202, {"sent": True}).set_cookie(CODE_COOKIE, pending.token, CODE_MINUTES * 60)


def _register(request: Request) -> Reply:
    if not registration_open():
        raise ApiError("REGISTRATION_CLOSED")
    form = parse(
        request.fields("name", "email", "phone", "school", "password", "age", "consent", "website")
    )
    request.count_mail(form.email_key)
    mailer.account()
    with database() as cursor:
        pending = visitors.start_registration(cursor, form)
    return _send_code(pending)


def _confirm_registration(request: Request) -> Reply:
    form = request.fields("code")
    with database() as cursor:
        token = visitors.finish_registration(cursor, request.cookie(CODE_COOKIE), form["code"])
    return _signed_in(token).drop_cookie(CODE_COOKIE)


def _forgot_password(request: Request) -> Reply:
    email, key = parse_email(request.fields("email")["email"])
    request.count_mail(key)
    mailer.account()
    with database() as cursor:
        pending = visitors.start_reset(cursor, email, key)
    return _send_code(pending)


def _reset_password(request: Request) -> Reply:
    form = request.fields("code", "password")
    with database() as cursor:
        token = visitors.finish_reset(
            cursor, request.cookie(CODE_COOKIE), form["code"], form["password"]
        )
    return _signed_in(token).drop_cookie(CODE_COOKIE)


def _clean_up(_request: Request) -> Reply:
    """
    Data kedaluwarsa biasanya dibuang saat ada permintaan lain. Ini untuk hari yang sepi, supaya
    data pendaftaran yang tidak diselesaikan tidak tertinggal, dan untuk mengirim catatan keamanan
    yang belum terkirim. Aman dipanggil siapa saja.
    """
    with database() as cursor:
        for purge in (visitors.PURGE_CODES, VISITORS.purge, ADMINS.purge, attempts.PURGE):
            while cursor.execute(purge).rowcount:
                pass
        events.remind_backup(cursor)
    notify()
    return Reply(200, {"done": True})


# Batas pengunjung lebih longgar, karena satu kelas bisa mendaftar dari satu WiFi sekolah.
admin_session = make_app(
    "admin/session",
    per_minute=20,
    handlers={"POST": _admin_log_in, "DELETE": _admin_log_out, "GET": _admin_events},
)
admin_visitors = make_app(
    "admin/visitors",
    per_minute=60,
    handlers={"POST": _admin_find_visitors, "DELETE": _admin_delete_visitor},
)
account = make_app("account", per_minute=60, handlers={"GET": _profile})
account_session = make_app(
    "account/session", per_minute=60, handlers={"POST": _log_in, "DELETE": _log_out}
)
account_register = make_app(
    "account/register", per_minute=60, handlers={"POST": _register, "PUT": _confirm_registration}
)
account_password = make_app(
    "account/password", per_minute=30, handlers={"POST": _forgot_password, "PUT": _reset_password}
)
account_cleanup = make_app("account/cleanup", per_minute=5, handlers={"GET": _clean_up})

ROUTES = {
    "/api/admin/session": admin_session,
    "/api/admin/visitors": admin_visitors,
    "/api/account": account,
    "/api/account/session": account_session,
    "/api/account/register": account_register,
    "/api/account/password": account_password,
    "/api/account/cleanup": account_cleanup,
}
