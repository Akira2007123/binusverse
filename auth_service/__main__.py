"""
Perintah admin di komputer sendiri. Lewat npm: `npm run admin -- <perintah>`.

    daftar          nama semua akun admin
    buat <nama>     akun baru, kata sandinya diketik saat diminta
    sandi <nama>    ganti kata sandi, semua sesinya dikeluarkan
    hapus <nama>    hapus akun
    server          layanan akun untuk `npm run dev`

`server` memakai DATABASE_LOGIN_URL, yang lain DATABASE_ADMIN_URL; tanpa itu keduanya memakai
DATABASE_URL. Alamatnya dibaca dari terminal, .env.local, lalu .env.
"""

import argparse
import getpass
import os
import sys
from collections.abc import Callable, Iterable
from socketserver import ThreadingMixIn
from urllib.parse import urlsplit
from wsgiref.simple_server import WSGIServer, make_server

from dotenv import load_dotenv

from . import admins, events, settings
from .database import connect
from .passwords import admin_password_problem, normalize
from .routes import ROUTES

# Dipakai rewrites di next.config.ts.
PORT = 8001


def _database_url(name: str) -> str:
    url = os.environ.get(name) or os.environ.get("DATABASE_URL")
    if not url:
        sys.exit(f"{name} atau DATABASE_URL belum diisi di .env.local. Lihat docs/akun.md.")
    return url


def _ask_password(username: str) -> str:
    """Diketik, bukan ditulis di perintah, supaya tidak tersimpan di riwayat terminal."""

    interactive = sys.stdin.isatty()
    if not interactive:  # tes, atau Git Bash di Windows
        sys.stdin.reconfigure(encoding="utf-8")

    def ask(label: str) -> str:
        if interactive:
            return getpass.getpass(label)
        print(f"{label}(yang diketik akan terlihat)", file=sys.stderr, flush=True)
        return sys.stdin.readline().rstrip("\r\n")

    password = normalize(ask("Kata sandi baru: "))
    if problem := admin_password_problem(password, username):
        sys.exit(problem)
    if normalize(ask("Ulangi kata sandi: ")) != password:
        sys.exit("Kedua kata sandi tidak sama. Tidak ada yang diubah.")
    return password


def _dispatch(environ: dict, start_response: Callable) -> Iterable[bytes]:
    app = ROUTES.get(environ["PATH_INFO"])
    if app:
        return app(environ, start_response)
    start_response("404 Not Found", [("Content-Length", "0")])
    return [b""]


def _serve(port: int, production_cookie: bool) -> None:
    os.environ["DATABASE_LOGIN_URL"] = _database_url("DATABASE_LOGIN_URL")
    settings.local = True
    settings.dev_cookies = not production_cookie
    server_class = type("Server", (ThreadingMixIn, WSGIServer), {"daemon_threads": True})
    with make_server("127.0.0.1", port, _dispatch, server_class) as server:
        print(f"Layanan akun siap di port {port}. Ctrl+C untuk berhenti.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print()


def _manage(command: str, username: str | None) -> None:
    url = _database_url("DATABASE_ADMIN_URL")
    parts = urlsplit(url)
    print(f"Database: {parts.path[1:]} di {parts.hostname}", flush=True)
    with connect(url, os.environ.get("DATABASE_CA_CERT")) as connection:
        with connection.cursor() as cursor:
            names = admins.list_admins(cursor)
        if command == "daftar":
            print("\n".join(names) or "Belum ada akun admin.")
            return
        username = (username or "").strip().lower()
        if not admins.USERNAME.fullmatch(username):
            sys.exit("Nama akun: 3 sampai 32 huruf kecil, angka, titik, - atau _. Bukan email.")
        if command == "buat" and username in names:
            sys.exit(f"Akun {username} sudah ada. Untuk mengganti kata sandinya pakai: sandi")
        if command != "buat" and username not in names:
            sys.exit(f"Akun {username} tidak ada.")
    if command == "hapus":
        # "nama dihapus" di catatannya dibaca lagi oleh prisma/backup/data.ts: jangan diubah.
        action, done = lambda cursor: admins.delete_admin(cursor, username), "dihapus"
    else:
        # Koneksi baru dibuka setelah kata sandi diketik, karena yang lama bisa sudah diputus.
        password = _ask_password(username)
        change = admins.create_admin if command == "buat" else admins.change_password
        action = lambda cursor: change(cursor, username, password)  # noqa: E731
        done = "dibuat" if command == "buat" else "diganti kata sandinya, semua sesinya dikeluarkan"
    with (
        connect(url, os.environ.get("DATABASE_CA_CERT")) as connection,
        connection.transaction(),
        connection.cursor() as cursor,
    ):
        action(cursor)
        events.record(cursor, "admin_account", f"{username} {done}")
    print(f"Akun {username} {done}.")


def main() -> None:
    for file in (".env.local", ".env"):
        load_dotenv(file, interpolate=False)
    parser = argparse.ArgumentParser(
        prog="npm run admin --",
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("perintah", choices=["daftar", "buat", "sandi", "hapus", "server"])
    parser.add_argument("nama", nargs="?")
    parser.add_argument(
        "--produksi", action="store_true", help="server: cookie seperti di website (npm start)"
    )
    parser.add_argument("--port", type=int, default=PORT, help="server: port lain, untuk tes")
    args = parser.parse_args()
    if args.perintah == "server":
        _serve(args.port, args.produksi)
    else:
        _manage(args.perintah, args.nama)


if __name__ == "__main__":
    main()
