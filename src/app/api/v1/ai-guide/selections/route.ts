import { parseBody } from "@/server/request";
import { apiRoute } from "@/server/route";
import { guideSelectionBody } from "@/server/schemas";
import { recordGuideSelection } from "@/server/visitorService";

/** Mencatat pilihan menu Ariya dan mengembalikan teks yang sudah disiapkan. */
export const POST = apiRoute("POST /ai-guide/selections", "write", async (request) => {
  const body = await parseBody(request, guideSelectionBody);
  return { data: await recordGuideSelection(request.headers, body), status: 201 };
});
