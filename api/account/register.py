"""Vercel menjalankan file ini sebagai /api/account/register. Isinya di auth_service/routes.py."""

from auth_service.routes import account_register as app

__all__ = ["app"]
