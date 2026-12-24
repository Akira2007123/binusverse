"""
Memeriksa ulang tanpa internet, memakai halaman yang terakhir diambil. Dipakai setelah mengubah
ringkasan atau manifest:

  npm run ai:validate
"""

import sys

from .ingest import main

if __name__ == "__main__":
    sys.exit(main(offline=True))
