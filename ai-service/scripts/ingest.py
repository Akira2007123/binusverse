"""
Mengambil halaman yang terdaftar dan membuat drafnya:

  npm run ai:ingest                             semua sumber yang aktif
  npm run ai:ingest -- --only sejarah-kampus    satu sumber saja

Hasilnya di ai-service/datasets/. Tidak ada yang dikirim ke database atau ke website.
"""

import argparse
import sys

from app.config import Settings
from app.ingestion.crawler import Crawler
from app.ingestion.pipeline import Outcome, Pipeline, Result
from app.repositories.files import FileStore
from app.schemas.document import Level
from app.schemas.source import load_manifest


def show(result: Result) -> None:
    version = f" v{result.version}" if result.version else ""
    print(f"\n{result.source.id}: {result.outcome.value.upper()}{version}")
    for check in result.checks:
        if check.level is not Level.OK:
            # Sebagian isinya dari situs lain, dan bisa memuat kode yang mengubah tampilan CMD.
            message = "".join(char if char.isprintable() else "?" for char in check.message)
            print(f"  {'SALAH ' if check.level is Level.ERROR else 'CEK   '} {message}")


def main(offline: bool = False) -> int:
    # Nama di halaman bisa memuat karakter yang tidak dikenal CMD.
    sys.stdout.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(description="Membuat draf dari sumber resmi yang terdaftar.")
    parser.add_argument("--only", action="append", metavar="ID", help="hanya sumber dengan id ini")
    only = set(parser.parse_args().only or ())

    settings = Settings()
    try:
        manifest = load_manifest(settings.manifest)
    except (OSError, ValueError) as error:
        sys.exit(f"Manifestnya belum bisa dipakai. {error}")
    if unknown := only - {source.id for source in manifest.sources if source.enabled}:
        parser.error(f"tidak ada sumber aktif bernama {', '.join(sorted(unknown))}")
    store = FileStore(settings.data_dir)
    read = store.load_page if offline else Crawler(manifest, settings).fetch
    results = Pipeline(manifest, settings, store, read).run(only)

    for result in results:
        show(result)
    outcomes = [result.outcome for result in results]
    counts = ", ".join(f"{outcomes.count(outcome)} {outcome.value}" for outcome in Outcome)
    print(f"\nSelesai: {counts}.\nLaporan lengkap: {settings.data_dir / 'reports'}")
    return int(bool({Outcome.FAILED, Outcome.REJECTED} & set(outcomes)))


if __name__ == "__main__":
    sys.exit(main())
