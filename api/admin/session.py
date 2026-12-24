"""Vercel menjalankan file ini sebagai /api/admin/session. Isinya di auth_service/routes.py."""

from auth_service.routes import admin_session as app

__all__ = ["app"]
