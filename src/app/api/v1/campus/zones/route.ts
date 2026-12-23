import { listZones } from "@/server/contentService";
import { parseQuery } from "@/server/request";
import { apiRoute } from "@/server/route";
import { noQuery } from "@/server/schemas";

/** Zona kampus yang terbit, sesuai urutan tampil. */
export const GET = apiRoute("GET /campus/zones", "read", async (request) => {
  parseQuery(request, noQuery);
  return { data: await listZones(), cache: true };
});
