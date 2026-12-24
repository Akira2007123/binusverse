import { listHotspots } from "@/server/contentService";
import { parseQuery } from "@/server/request";
import { apiRoute } from "@/server/route";
import { hotspotQuery } from "@/server/schemas";

/** Hotspot yang terbit. `?zone=<slug>` membatasi ke satu zona. */
export const GET = apiRoute("GET /campus/hotspots", "read", async (request) => {
  const { zone } = parseQuery(request, hotspotQuery);
  return { data: await listHotspots(zone), cache: true };
});
