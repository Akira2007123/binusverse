import { defineConfig } from "prisma/config";
import { adminDatabaseUrl } from "./prisma/env";

/**
 * Pengaturan perintah `prisma`. `prisma generate` tidak butuh alamat database,
 * jadi `npm install` dan build tetap jalan tanpa database.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(adminDatabaseUrl && {
    datasource: { url: adminDatabaseUrl, shadowDatabaseUrl: process.env.DATABASE_SHADOW_URL },
  }),
});
