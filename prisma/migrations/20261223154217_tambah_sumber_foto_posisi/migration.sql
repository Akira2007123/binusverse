-- AlterTable
ALTER TABLE `GuideOption` ADD COLUMN `content_version` VARCHAR(50) NULL,
    ADD COLUMN `review_status` VARCHAR(50) NOT NULL DEFAULT 'draft',
    ADD COLUMN `reviewed_at` DATETIME(3) NULL,
    ADD COLUMN `source_name` VARCHAR(150) NULL,
    ADD COLUMN `source_url` TEXT NULL;

-- AlterTable
ALTER TABLE `Hotspot` ADD COLUMN `image_url` TEXT NULL;

-- AlterTable
ALTER TABLE `TourCheckpoint` ADD COLUMN `position_x` FLOAT NULL,
    ADD COLUMN `position_y` FLOAT NULL,
    ADD COLUMN `position_z` FLOAT NULL,
    ADD COLUMN `radius` FLOAT NULL;
