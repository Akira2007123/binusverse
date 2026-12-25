import { answer } from "@/server/assistant/answer";
import { mayNeedHelp, needsHelp } from "@/server/assistant/fixed";
import { recordQuestion } from "@/server/assistant/record";
import { ASSISTANT_LIMITS as limits } from "@/server/config";
import { ApiError } from "@/server/errors";
import { limit } from "@/server/rateLimit";
import { parseBody, readCookie } from "@/server/request";
import { apiRoute } from "@/server/route";
import { askBody } from "@/server/schemas";
import { sessionKey } from "@/server/sessionToken";
import { isSignedIn, VISITOR_COOKIE } from "@/server/visitorSession";

const HELP = { data: { kind: "help" } };

/** Hanya yang sudah login, dan sebanyak jatahnya. */
async function allow(token: string | undefined) {
  if (!(await isSignedIn(token))) throw new ApiError("SESSION_REQUIRED");
  const visitor = sessionKey(token);
  limit(`ask-minute:${visitor}`, limits.perMinute, 60_000);
  limit(`ask-hour:${visitor}`, limits.perHour, 3_600_000);
}

/** Tanya Ariya. Hanya untuk yang sudah login. Pertanyaannya dicatat tanpa pemiliknya. */
export const POST = apiRoute("POST /assistant", "ask", async (request) => {
  const { question, previous, lang } = await parseBody(request, askBody);
  // Nomor bantuan tidak menunggu login, database, atau jatah pertanyaan.
  if (needsHelp(question)) return HELP;
  try {
    await allow(readCookie(request.headers, VISITOR_COOKIE));
  } catch (error) {
    if (mayNeedHelp(question)) return HELP;
    throw error;
  }
  const data = await answer(question, previous, lang);
  await recordQuestion(question, data);
  return { data };
});
