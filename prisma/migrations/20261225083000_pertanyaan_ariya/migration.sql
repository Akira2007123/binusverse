BEGIN;

-- Pertanyaan yang diketik ke Ariya, tanpa pemiliknya. Hanya tabel baru, jadi kode yang lama tetap
-- jalan selama menunggu deploy.
-- IF NOT EXISTS: kalau internetnya putus tepat sesudahnya, db:setup bisa diulang.

-- CreateTable
CREATE TABLE IF NOT EXISTS "AssistantQuestion" (
    "id" VARCHAR(64) NOT NULL,
    "question" VARCHAR(300) NOT NULL,
    "outcome" VARCHAR(10) NOT NULL,
    "sources" VARCHAR(64)[] DEFAULT ARRAY[]::VARCHAR(64)[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssistantQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AssistantQuestion_created_at_idx" ON "AssistantQuestion"("created_at");

COMMIT;
