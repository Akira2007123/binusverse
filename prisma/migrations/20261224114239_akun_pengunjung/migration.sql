BEGIN;

-- CreateTable
CREATE TABLE "Visitor" (
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "email_key" VARCHAR(64) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "school" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitorCredential" (
    "visitor_id" VARCHAR(64) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitorCredential_pkey" PRIMARY KEY ("visitor_id")
);

-- CreateTable
CREATE TABLE "VisitorConsent" (
    "id" VARCHAR(64) NOT NULL,
    "visitor_id" VARCHAR(64) NOT NULL,
    "policy_version" VARCHAR(20) NOT NULL,
    "age_basis" VARCHAR(20) NOT NULL,
    "agreed_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitorConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitorSession" (
    "id" VARCHAR(64) NOT NULL,
    "visitor_id" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitorSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitorCode" (
    "id" VARCHAR(64) NOT NULL,
    "purpose" VARCHAR(20) NOT NULL,
    "email_key" VARCHAR(64) NOT NULL,
    "code_hash" VARCHAR(64) NOT NULL,
    "payload" JSONB,
    "tries" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitorCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Visitor_email_key_key" ON "Visitor"("email_key");

-- CreateIndex
CREATE INDEX "Visitor_created_at_idx" ON "Visitor"("created_at");

-- CreateIndex
CREATE INDEX "VisitorConsent_visitor_id_idx" ON "VisitorConsent"("visitor_id");

-- CreateIndex
CREATE INDEX "VisitorSession_visitor_id_idx" ON "VisitorSession"("visitor_id");

-- CreateIndex
CREATE INDEX "VisitorSession_expires_at_idx" ON "VisitorSession"("expires_at");

-- CreateIndex
CREATE INDEX "VisitorCode_email_key_idx" ON "VisitorCode"("email_key");

-- CreateIndex
CREATE INDEX "VisitorCode_expires_at_idx" ON "VisitorCode"("expires_at");

-- AddForeignKey
ALTER TABLE "VisitorCredential" ADD CONSTRAINT "VisitorCredential_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitorConsent" ADD CONSTRAINT "VisitorConsent_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitorSession" ADD CONSTRAINT "VisitorSession_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
