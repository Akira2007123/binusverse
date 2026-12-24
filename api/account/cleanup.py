"""Vercel menjalankan file ini sebagai /api/account/cleanup. Isinya di auth_service/routes.py."""

from auth_service.routes import account_cleanup as app

__all__ = ["app"]
