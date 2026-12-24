import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "@/server/createPrisma";
import { syncContent } from "../../prisma/seed/sync";
import { SEED } from "../../prisma/seed/content";

/**
 * Database khusus tes. DIHAPUS dan dibuat ulang di awal tiap file tes, jadi
 * namanya tetap dan server-nya harus di komputer sendiri.
 *
 *   TEST_DATABASE_SERVER="mysql://root:password@127.0.0.1:3306" npm run test:api
 */
const NAME = "binusverse_tes";
/** Akun database di prisma/sql/ dan nama tiruannya untuk tes. */
const ACCOUNTS = {
  "akun-website.sql": ["bv_web", "bv_web_tes"],
  "akun-login.sql": ["bv_login", "bv_login_tes"],
} as const;
const WEB_PASSWORD = "password";

function server(): URL {
  const value = process.env.TEST_DATABASE_SERVER;
  if (!value) throw new Error("TEST_DATABASE_SERVER belum diisi. Lihat docs/database.md.");
  const url = new URL(value);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("Tes API hanya boleh memakai MySQL di komputer sendiri.");
  }
  return url;
}

function address(database: string, user?: string, password?: string): string {
  const url = server();
  url.pathname = `/${database}`;
  if (user) url.username = user;
  if (password) url.password = password;
  return url.href;
}

/** Akun admin, untuk menyiapkan dan memeriksa isi. API sendiri memakai akun website. */
export let admin: PrismaClient;
export const adminUrl = () => address(NAME);
export const webUrl = () => address(NAME, ACCOUNTS["akun-website.sql"][1], WEB_PASSWORD);
/** Akun layanan Python (auth_service/). */
export const loginUrl = () => address(NAME, ACCOUNTS["akun-login.sql"][1], WEB_PASSWORD);

export async function prepareDatabase() {
  const root = createPrisma(address("mysql"));
  await root.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${NAME}`);
  await root.$executeRawUnsafe(`CREATE DATABASE ${NAME}`);
  for (const [, user] of Object.values(ACCOUNTS)) {
    await root.$executeRawUnsafe(`DROP USER IF EXISTS '${user}'@'%'`);
  }

  // Perintah yang sama dengan yang dijalankan ke database produksi.
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_ADMIN_URL: adminUrl() },
    stdio: "pipe",
  });
  for (const [file, [user, testUser]] of Object.entries(ACCOUNTS)) {
    const grants = readFileSync(`prisma/sql/${file}`, "utf8")
      .replace(/^--.*$/gm, "")
      .replaceAll("binusverse.", `${NAME}.`)
      .replaceAll(`'${user}'`, `'${testUser}'`)
      .replaceAll("GANTI-KATA-SANDI-INI", WEB_PASSWORD);
    for (const statement of grants.split(";")) {
      if (statement.trim()) await root.$executeRawUnsafe(statement);
    }
  }
  await root.$disconnect();

  process.env.DATABASE_URL = webUrl();
  admin = createPrisma(adminUrl());
  await syncContent(admin, SEED, { overwrite: true });
}

/** Tutup semua koneksi, supaya proses tes selesai. */
export async function closeDatabase() {
  await admin?.$disconnect();
  await (globalThis as { bvPrisma?: PrismaClient }).bvPrisma?.$disconnect();
}

/** Mengosongkan sesi dan kejadiannya di antara tes. */
export const clearVisitors = () => admin.anonymousSession.deleteMany();
