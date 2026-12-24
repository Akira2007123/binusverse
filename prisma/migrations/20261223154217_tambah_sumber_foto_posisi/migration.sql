BEGIN;

-- AlterTable
ALTER TABLE "GuideOption" ADD COLUMN "content_version" VARCHAR(50),
    ADD COLUMN "review_status" VARCHAR(50) NOT NULL DEFAULT 'draft',
    ADD COLUMN "reviewed_at" TIMESTAMP(3),
    ADD COLUMN "source_name" VARCHAR(150),
    ADD COLUMN "source_url" TEXT;

-- AlterTable
ALTER TABLE "Hotspot" ADD COLUMN "image_url" TEXT;

-- AlterTable
ALTER TABLE "TourCheckpoint" ADD COLUMN "position_x" DOUBLE PRECISION,
    ADD COLUMN "position_y" DOUBLE PRECISION,
    ADD COLUMN "position_z" DOUBLE PRECISION,
    ADD COLUMN "radius" DOUBLE PRECISION;

COMMIT;
