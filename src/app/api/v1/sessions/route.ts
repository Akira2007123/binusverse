import { parseBody } from "@/server/request";
import { apiRoute } from "@/server/route";
import { noBody } from "@/server/schemas";
import { startSession } from "@/server/visitorService";

/** Membuat sesi anonim, atau memakai lagi yang masih berlaku. ID-nya hanya ada di cookie. */
export const POST = apiRoute("POST /sessions", "session", async (request) => {
  await parseBody(request, noBody);
  const { expiresAt, cookie } = await startSession(request.headers);
  return {
    data: { expiresAt },
    status: cookie ? 201 : 200,
    headers: cookie ? { "Set-Cookie": cookie } : undefined,
  };
});
