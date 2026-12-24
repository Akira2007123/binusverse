import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import type { PrismaClient } from "@/generated/prisma/client";

/** Dua akun database berhak minimum. Haknya ada di prisma/sql/. */
export const ACCOUNTS = {
  web: { role: "bv_web", grants: "prisma/sql/akun-website.sql" },
  login: { role: "bv_login", grants: "prisma/sql/akun-login.sql" },
} as const;

export const newPassword = () => randomBytes(24).toString("base64url");

/**
 * Bentuk kata sandi yang disimpan PostgreSQL (SCRAM-SHA-256). Dihitung di sini,
 * karena Supabase mencatat perintah CREATE ROLE di log beserta isinya.
 */
function verifier(password: string): string {
  const salt = randomBytes(16);
  const rounds = 4096;
  const salted = pbkdf2Sync(password, salt, rounds, 32, "sha256");
  const hmac = (text: string) => createHmac("sha256", salted).update(text).digest();
  const stored = createHash("sha256").update(hmac("Client Key")).digest("base64");
  const server = hmac("Server Key").toString("base64");
  return `SCRAM-SHA-256$${rounds}:${salt.toString("base64")}$${stored}:${server}`;
}

export async function accountExists(prisma: PrismaClient, role: string): Promise<boolean> {
  const found = await prisma.$queryRaw<unknown[]>`SELECT 1 FROM pg_roles WHERE rolname = ${role}`;
  return found.length > 0;
}

/**
 * Membuat akunnya bila belum ada, lalu memasang ulang haknya: hak lama yang sudah
 * tidak ada di file ikut dicabut. Tanpa `password`, kata sandi yang lama tetap berlaku.
 * `role` hanya diganti oleh tes.
 */
export async function setUpAccount(
  prisma: PrismaClient,
  account: (typeof ACCOUNTS)[keyof typeof ACCOUNTS],
  password?: string,
  role: string = account.role,
) {
  const statements = readFileSync(account.grants, "utf8")
    .replace(/^--.*$/gm, "")
    .replaceAll(account.role, role)
    .split(";")
    .filter((statement) => statement.trim());
  // Akun bisa mengubah pengaturannya sendiri, jadi yang lama dibuang dulu.
  const [{ name }] = await prisma.$queryRaw<[{ name: string }]>`
    SELECT quote_ident(current_database()) AS name`;
  statements.unshift(
    `ALTER ROLE ${role} RESET ALL`,
    `ALTER ROLE ${role} IN DATABASE ${name} RESET ALL`,
  );
  if (password) {
    const verb = (await accountExists(prisma, role)) ? "ALTER" : "CREATE";
    statements.unshift(`${verb} ROLE ${role} LOGIN PASSWORD '${verifier(password)}'`);
  }
  // Perintah untuk akun tidak menerima parameter. Isinya hanya dari file di repo ini dan verifier().
  await prisma.$transaction(
    async (tx) => {
      // eslint-disable-next-line no-restricted-syntax
      for (const statement of statements) await tx.$executeRawUnsafe(statement);
    },
    { maxWait: 10_000, timeout: 60_000 }, // internet yang lambat: dua puluhan perintah satu per satu
  );
}
