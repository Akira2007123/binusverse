BEGIN;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "binusverse";

-- CreateTable
CREATE TABLE "CampusZone" (
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "display_order" INTEGER NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampusZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hotspot" (
    "id" VARCHAR(64) NOT NULL,
    "zone_id" VARCHAR(64) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL,
    "position_x" DOUBLE PRECISION NOT NULL,
    "position_y" DOUBLE PRECISION NOT NULL,
    "position_z" DOUBLE PRECISION NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Hotspot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourCheckpoint" (
    "id" VARCHAR(64) NOT NULL,
    "zone_id" VARCHAR(64) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TourCheckpoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Asset" (
    "id" VARCHAR(64) NOT NULL,
    "zone_id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "asset_url" TEXT NOT NULL,
    "asset_type" VARCHAR(50) NOT NULL,
    "version" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnonymousSession" (
    "id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnonymousSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TourEvent" (
    "id" VARCHAR(64) NOT NULL,
    "session_id" VARCHAR(64) NOT NULL,
    "checkpoint_id" VARCHAR(64) NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TourEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceDemo" (
    "id" VARCHAR(64) NOT NULL,
    "session_id" VARCHAR(64) NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "checked_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceDemo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuideCategory" (
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuideCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuideOption" (
    "id" VARCHAR(64) NOT NULL,
    "category_id" VARCHAR(64) NOT NULL,
    "parent_option_id" VARCHAR(64),
    "title" VARCHAR(150) NOT NULL,
    "response_text" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuideOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuideSelection" (
    "id" VARCHAR(64) NOT NULL,
    "session_id" VARCHAR(64) NOT NULL,
    "option_id" VARCHAR(64) NOT NULL,
    "selected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuideSelection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CampusZone_slug_key" ON "CampusZone"("slug");

-- CreateIndex
CREATE INDEX "CampusZone_is_published_display_order_idx" ON "CampusZone"("is_published", "display_order");

-- CreateIndex
CREATE INDEX "Hotspot_zone_id_is_published_idx" ON "Hotspot"("zone_id", "is_published");

-- CreateIndex
CREATE UNIQUE INDEX "TourCheckpoint_sequence_key" ON "TourCheckpoint"("sequence");

-- CreateIndex
CREATE INDEX "TourCheckpoint_zone_id_idx" ON "TourCheckpoint"("zone_id");

-- CreateIndex
CREATE INDEX "Asset_zone_id_idx" ON "Asset"("zone_id");

-- CreateIndex
CREATE INDEX "AnonymousSession_created_at_idx" ON "AnonymousSession"("created_at");

-- CreateIndex
CREATE INDEX "AnonymousSession_expires_at_idx" ON "AnonymousSession"("expires_at");

-- CreateIndex
CREATE INDEX "TourEvent_session_id_created_at_idx" ON "TourEvent"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "TourEvent_checkpoint_id_idx" ON "TourEvent"("checkpoint_id");

-- CreateIndex
CREATE INDEX "AttendanceDemo_session_id_created_at_idx" ON "AttendanceDemo"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "GuideCategory_is_published_display_order_idx" ON "GuideCategory"("is_published", "display_order");

-- CreateIndex
CREATE INDEX "GuideOption_category_id_display_order_idx" ON "GuideOption"("category_id", "display_order");

-- CreateIndex
CREATE INDEX "GuideOption_parent_option_id_idx" ON "GuideOption"("parent_option_id");

-- CreateIndex
CREATE INDEX "GuideSelection_session_id_created_at_idx" ON "GuideSelection"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "GuideSelection_option_id_idx" ON "GuideSelection"("option_id");

-- AddForeignKey
ALTER TABLE "Hotspot" ADD CONSTRAINT "Hotspot_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "CampusZone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourCheckpoint" ADD CONSTRAINT "TourCheckpoint_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "CampusZone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "CampusZone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourEvent" ADD CONSTRAINT "TourEvent_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "AnonymousSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourEvent" ADD CONSTRAINT "TourEvent_checkpoint_id_fkey" FOREIGN KEY ("checkpoint_id") REFERENCES "TourCheckpoint"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceDemo" ADD CONSTRAINT "AttendanceDemo_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "AnonymousSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideOption" ADD CONSTRAINT "GuideOption_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "GuideCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideOption" ADD CONSTRAINT "GuideOption_parent_option_id_fkey" FOREIGN KEY ("parent_option_id") REFERENCES "GuideOption"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "GuideSelection" ADD CONSTRAINT "GuideSelection_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "AnonymousSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuideSelection" ADD CONSTRAINT "GuideSelection_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "GuideOption"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
