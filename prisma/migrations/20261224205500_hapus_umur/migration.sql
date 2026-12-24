BEGIN;

-- Umur tidak ditanyakan dan tidak disimpan lagi. Isinya terhapus permanen; cadangan lama
-- masih memuatnya sampai filenya dihapus.
-- Kolomnya wajib diisi, jadi kode yang baru tidak bisa mendaftarkan orang selama kolom ini ada:
-- pasang tepat sebelum push. Kode yang lama masih membacanya sampai deploy-nya selesai.
-- IF EXISTS: kalau internetnya putus tepat sesudahnya, db:setup bisa diulang.

-- AlterTable
ALTER TABLE "VisitorConsent" DROP COLUMN IF EXISTS "age_basis";

COMMIT;
