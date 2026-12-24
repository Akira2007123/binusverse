BEGIN;

-- Kunci utama pendaftar menjadi nomor urut: 0, 1, 2, dan seterusnya. Yang sudah terdaftar
-- dinomori menurut waktu mendaftarnya. Urutan kuncinya sama dengan layanan akun, supaya login dan
-- pendaftaran yang sedang berjalan selesai dulu.
LOCK TABLE "VisitorCode", "VisitorCredential", "VisitorSession", "VisitorConsent", "Visitor";

-- Kode ganti kata sandi yang sedang menunggu menyimpan ID lama; pemiliknya cukup meminta lagi.
DELETE FROM "VisitorCode" WHERE "purpose" = 'sandi';

-- Kata sandi, persetujuan, dan sesinya ikut lewat ON UPDATE CASCADE.
UPDATE "Visitor" SET "id" = "numbered"."number"
FROM (
    SELECT "id", row_number() OVER (ORDER BY "created_at", "id") - 1 AS "number" FROM "Visitor"
) AS "numbered"
WHERE "Visitor"."id" = "numbered"."id";

-- DropForeignKey
ALTER TABLE "VisitorCredential" DROP CONSTRAINT "VisitorCredential_visitor_id_fkey";
ALTER TABLE "VisitorConsent" DROP CONSTRAINT "VisitorConsent_visitor_id_fkey";
ALTER TABLE "VisitorSession" DROP CONSTRAINT "VisitorSession_visitor_id_fkey";

-- AlterTable
ALTER TABLE "Visitor" ALTER COLUMN "id" TYPE INTEGER USING "id"::integer;
ALTER TABLE "VisitorCredential" ALTER COLUMN "visitor_id" TYPE INTEGER USING "visitor_id"::integer;
ALTER TABLE "VisitorConsent" ALTER COLUMN "visitor_id" TYPE INTEGER USING "visitor_id"::integer;
ALTER TABLE "VisitorSession" ALTER COLUMN "visitor_id" TYPE INTEGER USING "visitor_id"::integer;

-- AddForeignKey
ALTER TABLE "VisitorCredential" ADD CONSTRAINT "VisitorCredential_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VisitorConsent" ADD CONSTRAINT "VisitorConsent_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VisitorSession" ADD CONSTRAINT "VisitorSession_visitor_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "Visitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Nomor berikutnya diberi oleh PostgreSQL. Yang akunnya dihapus tidak dipakai lagi.
ALTER TABLE "Visitor" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (MINVALUE 0 START 0);
SELECT setval(pg_get_serial_sequence('"Visitor"', 'id'), count(*), false) FROM "Visitor";

COMMIT;
