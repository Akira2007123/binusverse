import { parseBody } from "@/server/request";
import { apiRoute } from "@/server/route";
import { checkInBody } from "@/server/schemas";
import { recordCheckIn } from "@/server/visitorService";

/** Demonstrasi absensi. Tidak tersambung ke sistem absensi BINUS. */
export const POST = apiRoute("POST /attendance-demo/check-in", "write", async (request) => {
  const body = await parseBody(request, checkInBody);
  return { data: await recordCheckIn(request.headers, body), status: 201 };
});
