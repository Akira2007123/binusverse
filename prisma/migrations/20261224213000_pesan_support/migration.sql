BEGIN;

-- Chat menu Support. Hanya tabel baru, jadi kode yang lama tetap jalan selama menunggu deploy.
-- IF NOT EXISTS: kalau internetnya putus tepat sesudahnya, db:setup bisa diulang.

-- CreateTable
CREATE TABLE IF NOT EXISTS "SupportMessage" (
    "id" VARCHAR(64) NOT NULL,
    "visitor_id" INTEGER NOT NULL,
    "from_admin" BOOLEAN NOT NULL,
    "body" VARCHAR(1000) NOT NULL,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SupportMessage_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SupportMessage_visitor_id_created_at_idx" ON "SupportMessage"("visitor_id", "created_at");

COMMIT;
