import { listCheckpoints } from "@/server/contentService";
import { parseQuery } from "@/server/request";
import { apiRoute } from "@/server/route";
import { noQuery } from "@/server/schemas";

/** Checkpoint tur yang terbit, sesuai urutannya. */
export const GET = apiRoute("GET /tour/checkpoints", "read", async (request) => {
  parseQuery(request, noQuery);
  return { data: await listCheckpoints(), cache: true };
});
