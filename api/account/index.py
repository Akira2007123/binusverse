"""Vercel menjalankan file ini sebagai /api/account. Isinya di auth_service/routes.py."""

from auth_service.routes import account as app

__all__ = ["app"]
