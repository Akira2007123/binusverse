"""Vercel menjalankan file ini sebagai /api/account/session. Isinya di auth_service/routes.py."""

from auth_service.routes import account_session as app

__all__ = ["app"]
