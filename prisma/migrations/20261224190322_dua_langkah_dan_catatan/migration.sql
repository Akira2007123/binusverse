BEGIN;

-- Verifikasi dua langkah untuk admin dan catatan keamanan. Hanya tabel baru, jadi kode lama tetap
-- jalan selama menunggu deploy.

-- CreateTable
CREATE TABLE "AdminTwoFactor" (
    "admin_id" VARCHAR(64) NOT NULL,
    "secret" VARCHAR(64) NOT NULL,
    "confirmed_at" TIMESTAMP(3),
    "last_step" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminTwoFactor_pkey" PRIMARY KEY ("admin_id")
);

-- CreateTable
CREATE TABLE "SecurityEvent" (
    "id" VARCHAR(64) NOT NULL,
    "kind" VARCHAR(30) NOT NULL,
    "detail" VARCHAR(100) NOT NULL DEFAULT '',
    "notified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SecurityEvent_created_at_idx" ON "SecurityEvent"("created_at");

-- AddForeignKey
ALTER TABLE "AdminTwoFactor" ADD CONSTRAINT "AdminTwoFactor_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Sesi yang dibuka tanpa kode dari HP tidak berlaku lagi: admin login ulang.
DELETE FROM "AdminSession";

COMMIT;
