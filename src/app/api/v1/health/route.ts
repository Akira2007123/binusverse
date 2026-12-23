import { db } from "@/server/db";
import { apiRoute } from "@/server/route";

/** 200 bila database menjawab, 503 bila tidak. Tidak menyebut versi atau alamat server. */
export const GET = apiRoute("GET /health", "read", async () => {
  await db().$queryRaw`SELECT 1`;
  return { data: { status: "ok", database: "ok" } };
});
