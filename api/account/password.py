"""Vercel menjalankan file ini sebagai /api/account/password. Isinya di auth_service/routes.py."""

from auth_service.routes import account_password as app

__all__ = ["app"]
