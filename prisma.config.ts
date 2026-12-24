import { defineConfig } from "prisma/config";
import { adminDatabaseUrl, assertSafeCommand, cliDatabaseUrl } from "./prisma/env";

const shadowDatabaseUrl = process.env.DATABASE_SHADOW_URL;
if (adminDatabaseUrl) assertSafeCommand(process.argv.slice(2), adminDatabaseUrl);

/**
 * Pengaturan perintah `prisma`. `prisma generate` tidak butuh alamat database,
 * jadi `npm install` dan build tetap jalan tanpa database.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(adminDatabaseUrl && {
    datasource: {
      url: cliDatabaseUrl(adminDatabaseUrl),
      ...(shadowDatabaseUrl && { shadowDatabaseUrl: cliDatabaseUrl(shadowDatabaseUrl) }),
    },
  }),
});
