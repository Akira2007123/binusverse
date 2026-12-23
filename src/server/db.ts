import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "./createPrisma";
import { ApiError } from "./errors";

/** Disimpan di globalThis supaya `next dev` tidak membuka koneksi baru tiap kali kode berubah. */
const store = globalThis as typeof globalThis & { bvPrisma?: PrismaClient };

/** Koneksi baru dibuat saat pertama kali dipakai, jadi build tidak butuh database. */
export function db(): PrismaClient {
  if (store.bvPrisma) return store.bvPrisma;
  const url = process.env.DATABASE_URL;
  if (!url) throw new ApiError("DATABASE_UNAVAILABLE");
  store.bvPrisma = createPrisma(url);
  return store.bvPrisma;
}
