"""Vercel menjalankan file ini sebagai /api/admin/visitors. Isinya di auth_service/routes.py."""

from auth_service.routes import admin_visitors as app

__all__ = ["app"]
