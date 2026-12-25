"""
Endpoint akun. Di Vercel tiap alamat dijalankan dari file bernama sama di api/, di komputer
sendiri semuanya dari `npm run admin -- server`.

    /api/admin/session     POST masuk, DELETE keluar, GET catatan keamanan
    /api/admin/visitors    POST cari di daftar pengunjung, DELETE hapus satu
                           GET chat Support, PUT balas, PATCH tandai sudah dibaca
                           Dengan ?view=questions, POST dan DELETE untuk pertanyaan ke Ariya
    /api/account           GET data sendiri, atau chat Support dengan ?view=messages
                           POST kirim pesan, PUT tandai balasannya sudah dibaca
    /api/account/session   POST masuk, DELETE keluar
    /api/account/register  POST isi formulir (kode dikirim), PUT masukkan kode (akun jadi)
    /api/account/password  POST minta kode, PUT kode dan kata sandi baru
    /api/account/cleanup   GET buang data kedaluwarsa, dipanggil Vercel tiap hari (vercel.json)

Chat dan pertanyaan menumpang di alamat yang sudah ada, karena tiap file di api/ menjadi satu
fungsi dan paket gratis Vercel hanya memuat 12 fungsi per deploy.
"""

import re
from functools import partial

from psycopg import Cursor

from . import (
    admins,
    attempts,
    events,
    mailer,
    messages,
    questions,
    sessions,
    visitor_list,
    visitors,
)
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
    form = request.fields("username", "password")
    username = form["username"].strip().lower()
    if not form["password"] or not username:
        raise ApiError("INVALID_INPUT")
    if not USERNAME.fullmatch(username):
        raise ApiError("INVALID_CREDENTIALS")
    with database() as cursor:
        token = admins.log_in(cursor, username, form["password"], request.cookie(ADMIN_COOKIE))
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


def _admin_find(request: Request) -> Reply:
    find = _find_questions if request.query("view") == "questions" else _find_visitors
    return find(request)


def _admin_delete(request: Request) -> Reply:
    delete = _delete_question if request.query("view") == "questions" else _delete_visitor
    return delete(request)


def _find_questions(request: Request) -> Reply:
    query = questions.parse(request.fields(*questions.FIELDS))
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        return Reply(200, questions.find(cursor, query))


def _delete_question(request: Request) -> Reply:
    form = request.fields("id")
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        return Reply(200, {"deleted": questions.delete(cursor, form["id"])})


def _find_visitors(request: Request) -> Reply:
    """POST, karena alamat permintaan bisa tercatat di log, dan yang dicari bisa nama atau nomor."""
    query = visitor_list.parse(request.fields(*visitor_list.FIELDS))
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        visitors.purge_codes(cursor)
        return Reply(200, visitor_list.find(cursor, query))


def _visitor_id(text: str) -> int:
    if not _VISITOR_ID.fullmatch(text):
        raise ApiError("INVALID_INPUT")
    return int(text)


def _delete_visitor(request: Request) -> Reply:
    form = request.fields("id")
    with database() as cursor:
        admin_id = sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        visitor_id = _visitor_id(form["id"])
        with cursor.connection.transaction():
            deleted = visitors.delete(cursor, visitor_id)
            if deleted:
                name = admins.username_of(cursor, admin_id)
                # Dibaca lagi oleh prisma/backup/data.ts, jadi "ID nomor " di depan jangan diubah.
                events.record(cursor, "visitor_deleted", f"ID {visitor_id} oleh {name}")
    if deleted:
        notify()
    return Reply(200, {"deleted": deleted})


def _inbox(cursor: Cursor, visitor_id: int | None) -> Reply:
    """Semua percakapan, dan isi satu di antaranya bila dibuka."""
    chat = None if visitor_id is None else messages.thread(cursor, visitor_id)
    return Reply(200, {**messages.conversations(cursor, visitor_id), "thread": chat})


def _admin_messages(request: Request) -> Reply:
    opened = request.query("id")
    visitor_id = _visitor_id(opened) if opened else None
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        return _inbox(cursor, visitor_id)


def _admin_answer(request: Request) -> Reply:
    form = request.fields("id", "key", "text")
    visitor_id, text = _visitor_id(form["id"]), messages.parse(form["text"])
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        messages.add(cursor, visitor_id, form["key"], text, from_admin=True)
        return _inbox(cursor, visitor_id)


def _admin_mark_read(request: Request) -> Reply:
    form = request.fields("id", "last")
    visitor_id = _visitor_id(form["id"])
    with database() as cursor:
        sessions.require(cursor, ADMINS, request.cookie(ADMIN_COOKIE))
        messages.mark_read(cursor, visitor_id, form["last"], from_admin=False)
        return _inbox(cursor, visitor_id)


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


def _chatting(cursor: Cursor, request: Request) -> int:
    """Pemilik sesinya. Tiap jawaban chat memuat seluruh percakapan, jadi jumlahnya dibatasi."""
    visitor_id = sessions.require(cursor, VISITORS, request.cookie(VISITOR_COOKIE))
    request.count_chat(visitor_id)
    return visitor_id


def _profile_or_messages(request: Request) -> Reply:
    with database() as cursor:
        if request.query("view") == "messages":
            return Reply(200, messages.replies(cursor, _chatting(cursor, request)))
        visitor_id = sessions.require(cursor, VISITORS, request.cookie(VISITOR_COOKIE))
        return Reply(200, visitors.profile(cursor, visitor_id))


def _send_message(request: Request) -> Reply:
    form = request.fields("key", "text")
    text = messages.parse(form["text"])
    with database() as cursor:
        visitor_id = _chatting(cursor, request)
        messages.limit(cursor, visitor_id)
        messages.add(cursor, visitor_id, form["key"], text, from_admin=False)
        chat = messages.replies(cursor, visitor_id)
    notify(partial(messages.announce, visitor_id))
    return Reply(200, chat)


def _mark_read(request: Request) -> Reply:
    form = request.fields("last")
    with database() as cursor:
        visitor_id = _chatting(cursor, request)
        messages.mark_read(cursor, visitor_id, form["last"], from_admin=True)
        return Reply(200, messages.replies(cursor, visitor_id))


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
        request.fields("name", "email", "phone", "school", "password", "consent", "website")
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
    yang belum terkirim. Aman dipanggil siapa saja. Pertanyaan ke Ariya hanya dibuang di sini, jadi
    janji 90 hari di /privasi bergantung padanya.
    """
    with database() as cursor:
        for purge in (
            visitors.PURGE_CODES,
            VISITORS.purge,
            ADMINS.purge,
            attempts.PURGE,
        ):
            while cursor.execute(purge).rowcount:
                pass
        events.remind_backup(cursor)
    notify()
    # Terakhir dan terpisah: kalau tabelnya belum dibuat, yang di atas tetap jalan.
    with database() as cursor:
        while cursor.execute(questions.PURGE).rowcount:
            pass
    return Reply(200, {"done": True})


# Batas pengunjung lebih longgar, karena satu kelas bisa mendaftar dari satu WiFi sekolah.
admin_session = make_app(
    "admin/session",
    per_minute=20,
    handlers={"POST": _admin_log_in, "DELETE": _admin_log_out, "GET": _admin_events},
)
admin_visitors = make_app(
    "admin/visitors",
    per_minute=120,
    handlers={
        "POST": _admin_find,
        "DELETE": _admin_delete,
        "GET": _admin_messages,
        "PUT": _admin_answer,
        "PATCH": _admin_mark_read,
    },
)
# Chat yang terbuka memeriksa balasan 6 kali per menit; satu kelas bisa memakai satu WiFi.
account = make_app(
    "account",
    per_minute=300,
    handlers={"GET": _profile_or_messages, "POST": _send_message, "PUT": _mark_read},
)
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
