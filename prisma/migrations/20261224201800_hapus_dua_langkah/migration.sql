BEGIN;

-- Login admin kembali cukup dengan kata sandi. Isinya hanya kunci kode HP yang tidak dipakai lagi.
-- Kode yang lama masih membaca tabel ini, jadi pasang setelah kode barunya selesai di-deploy.
-- IF EXISTS: kalau internetnya putus tepat sesudahnya, db:setup bisa diulang.

-- DropTable
DROP TABLE IF EXISTS "AdminTwoFactor";

COMMIT;
