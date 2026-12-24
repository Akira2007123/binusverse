import { guideMenu } from "@/server/contentService";
import { parseQuery } from "@/server/request";
import { apiRoute } from "@/server/route";
import { noQuery } from "@/server/schemas";

/** Menu Ariya yang terbit, tanpa teks jawabannya. */
export const GET = apiRoute("GET /ai-guide/options", "read", async (request) => {
  parseQuery(request, noQuery);
  return { data: await guideMenu(), cache: true };
});
