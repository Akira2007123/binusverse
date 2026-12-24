"""Setelan pengumpul sumber. Semuanya punya nilai bawaan, dan tidak ada yang rahasia."""

from datetime import timedelta, timezone
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent
# Tanggal di halaman BINUS dan di ringkasan ditulis dalam waktu Indonesia bagian barat.
WIB = timezone(timedelta(hours=7))


class Settings(BaseSettings):
    """Bisa diganti lewat variabel lingkungan berawalan INGEST_, misalnya INGEST_DELAY_SECONDS."""

    model_config = SettingsConfigDict(env_prefix="INGEST_", env_ignore_empty=True)

    user_agent: str = Field("campus-knowledge-fetcher/0.1", min_length=3)
    # Jeda antarpermintaan. Crawl-delay di robots.txt yang lebih lama selalu diikuti.
    delay_seconds: float = Field(5, ge=1)
    # Untuk satu halaman dari menyambung sampai selesai, bukan per potongan data. Pencarian DNS
    # diatur sistem operasi dan tidak ikut dihitung.
    timeout_seconds: float = Field(20, gt=0, le=60)
    max_bytes: int = Field(500_000, gt=0, le=10_000_000)
    data_dir: Path = ROOT / "datasets"
    manifest: Path = ROOT / "manifests" / "official_sources.yaml"
    summaries_dir: Path = ROOT / "summaries"
