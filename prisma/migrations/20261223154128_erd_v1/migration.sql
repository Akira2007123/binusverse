-- CreateTable
CREATE TABLE `CampusZone` (
    `id` VARCHAR(64) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `display_order` INTEGER NOT NULL,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `CampusZone_slug_key`(`slug`),
    INDEX `CampusZone_is_published_display_order_idx`(`is_published`, `display_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Hotspot` (
    `id` VARCHAR(64) NOT NULL,
    `zone_id` VARCHAR(64) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NOT NULL,
    `position_x` FLOAT NOT NULL,
    `position_y` FLOAT NOT NULL,
    `position_z` FLOAT NOT NULL,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Hotspot_zone_id_is_published_idx`(`zone_id`, `is_published`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TourCheckpoint` (
    `id` VARCHAR(64) NOT NULL,
    `zone_id` VARCHAR(64) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NOT NULL,
    `sequence` INTEGER NOT NULL,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `TourCheckpoint_sequence_key`(`sequence`),
    INDEX `TourCheckpoint_zone_id_idx`(`zone_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Asset` (
    `id` VARCHAR(64) NOT NULL,
    `zone_id` VARCHAR(64) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `asset_url` TEXT NOT NULL,
    `asset_type` VARCHAR(50) NOT NULL,
    `version` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Asset_zone_id_idx`(`zone_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AnonymousSession` (
    `id` VARCHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expires_at` DATETIME(3) NOT NULL,
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AnonymousSession_created_at_idx`(`created_at`),
    INDEX `AnonymousSession_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TourEvent` (
    `id` VARCHAR(64) NOT NULL,
    `session_id` VARCHAR(64) NOT NULL,
    `checkpoint_id` VARCHAR(64) NOT NULL,
    `event_type` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `TourEvent_session_id_created_at_idx`(`session_id`, `created_at`),
    INDEX `TourEvent_checkpoint_id_idx`(`checkpoint_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceDemo` (
    `id` VARCHAR(64) NOT NULL,
    `session_id` VARCHAR(64) NOT NULL,
    `status` VARCHAR(50) NOT NULL,
    `checked_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AttendanceDemo_session_id_created_at_idx`(`session_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GuideCategory` (
    `id` VARCHAR(64) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `display_order` INTEGER NOT NULL,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GuideCategory_is_published_display_order_idx`(`is_published`, `display_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GuideOption` (
    `id` VARCHAR(64) NOT NULL,
    `category_id` VARCHAR(64) NOT NULL,
    `parent_option_id` VARCHAR(64) NULL,
    `title` VARCHAR(150) NOT NULL,
    `response_text` TEXT NOT NULL,
    `display_order` INTEGER NOT NULL,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GuideOption_category_id_display_order_idx`(`category_id`, `display_order`),
    INDEX `GuideOption_parent_option_id_idx`(`parent_option_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GuideSelection` (
    `id` VARCHAR(64) NOT NULL,
    `session_id` VARCHAR(64) NOT NULL,
    `option_id` VARCHAR(64) NOT NULL,
    `selected_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GuideSelection_session_id_created_at_idx`(`session_id`, `created_at`),
    INDEX `GuideSelection_option_id_idx`(`option_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Hotspot` ADD CONSTRAINT `Hotspot_zone_id_fkey` FOREIGN KEY (`zone_id`) REFERENCES `CampusZone`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TourCheckpoint` ADD CONSTRAINT `TourCheckpoint_zone_id_fkey` FOREIGN KEY (`zone_id`) REFERENCES `CampusZone`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Asset` ADD CONSTRAINT `Asset_zone_id_fkey` FOREIGN KEY (`zone_id`) REFERENCES `CampusZone`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TourEvent` ADD CONSTRAINT `TourEvent_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `AnonymousSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TourEvent` ADD CONSTRAINT `TourEvent_checkpoint_id_fkey` FOREIGN KEY (`checkpoint_id`) REFERENCES `TourCheckpoint`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceDemo` ADD CONSTRAINT `AttendanceDemo_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `AnonymousSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuideOption` ADD CONSTRAINT `GuideOption_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `GuideCategory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuideOption` ADD CONSTRAINT `GuideOption_parent_option_id_fkey` FOREIGN KEY (`parent_option_id`) REFERENCES `GuideOption`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `GuideSelection` ADD CONSTRAINT `GuideSelection_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `AnonymousSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuideSelection` ADD CONSTRAINT `GuideSelection_option_id_fkey` FOREIGN KEY (`option_id`) REFERENCES `GuideOption`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
