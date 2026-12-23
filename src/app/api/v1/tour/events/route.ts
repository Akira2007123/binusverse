import { parseBody } from "@/server/request";
import { apiRoute } from "@/server/route";
import { tourEventBody } from "@/server/schemas";
import { recordTourEvent } from "@/server/visitorService";

/** Mencatat kejadian tur milik sesi di cookie. */
export const POST = apiRoute("POST /tour/events", "write", async (request) => {
  const body = await parseBody(request, tourEventBody);
  return { data: await recordTourEvent(request.headers, body), status: 201 };
});
