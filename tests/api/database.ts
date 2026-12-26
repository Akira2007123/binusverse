import { execFileSync } from "node:child_process";
import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "@/server/createPrisma";
import { ACCOUNTS, setUpAccount } from "../../prisma/accounts";
import { SEED } from "../../prisma/seed/content";
import { syncContent } from "../../prisma/seed/sync";

/**
 * Database khusus tes. DIHAPUS dan dibuat ulang di awal tiap file tes, jadi
 * namanya tetap dan server-nya harus di komputer sendiri.
 *
 *   TEST_DATABASE_SERVER="postgresql://postgres:password@127.0.0.1:5432" npm run test:api
 */
const NAME = "binusverse_tes";
/** Nama lain untuk akun di prisma/accounts.ts: akun PostgreSQL berlaku di semua database. */
export const WEB = "bv_web_tes";
const LOGIN = "bv_login_tes";
const PASSWORD = "password";

function server(): URL {
  const value = process.env.TEST_DATABASE_SERVER;
  if (!value) throw new Error("TEST_DATABASE_SERVER belum diisi. Lihat docs/database.md.");
  const url = new URL(value);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("Tes API hanya boleh memakai PostgreSQL di komputer sendiri.");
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
export const webUrl = () => address(NAME, WEB, PASSWORD);
/** Akun layanan Python (auth_service/). */
export const loginUrl = () => address(NAME, LOGIN, PASSWORD);

export async function prepareDatabase() {
  const root = createPrisma(address("postgres"));
  await root.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`);
  await root.$executeRawUnsafe(`CREATE DATABASE ${NAME}`);
  for (const role of [WEB, LOGIN]) await root.$executeRawUnsafe(`DROP ROLE IF EXISTS ${role}`);
  await root.$disconnect();

  // Perintah yang sama dengan yang dijalankan ke database produksi.
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_ADMIN_URL: adminUrl() },
    stdio: "pipe",
  });
  admin = createPrisma(adminUrl());
  await setUpAccount(admin, ACCOUNTS.web, PASSWORD, WEB);
  await setUpAccount(admin, ACCOUNTS.login, PASSWORD, LOGIN);
  await syncContent(admin, SEED, { overwrite: true });

  process.env.DATABASE_URL = webUrl();
}

/** Tutup semua koneksi, supaya proses tes selesai. */
export async function closeDatabase() {
  await admin?.$disconnect();
  await (globalThis as { bvPrisma?: PrismaClient }).bvPrisma?.$disconnect();
}

/** Mengosongkan sesi dan kejadiannya di antara tes. */
export const clearVisitors = () => admin.anonymousSession.deleteMany();

/** Jenis catatan keamanan, dari yang paling lama. */
export const eventKinds = async () =>
  (await admin.securityEvent.findMany({ orderBy: { createdAt: "asc" } })).map(({ kind }) => kind);
