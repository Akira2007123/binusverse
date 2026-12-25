import type { Result } from "./authApi";
import { ASSISTANT } from "@/content/assistant";

/** Jawaban POST /api/v1/assistant. Selain "answer", teksnya tetap dan ada di content/assistant.ts. */
export type Answer =
  | {
      kind: "answer";
      /** "menu": teks yang sudah disiapkan, ditampilkan apa adanya. */
      by: "ai" | "menu";
      text: string;
      /** Jawaban menu yang dipakai. Menekannya membuka jawaban itu di panel yang sama. */
      sources: { title: string; category: string; option: string }[];
    }
  | { kind: "greeting" | "none" | "help" };

const { problems } = ASSISTANT;

export async function askAriya(question: string, previous?: string): Promise<Result<Answer>> {
  let response: Response;
  try {
    response = await fetch("/api/v1/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, previous }),
    });
  } catch {
    return { problem: { message: problems.offline } };
  }
  const json = (await response.json().catch(() => null)) as { data?: Answer } | null;
  if (response.ok && json?.data) return { data: json.data };
  if (response.status === 401)
    return { problem: { message: problems.signedOut, code: "SIGNED_OUT" } };
  if (response.status === 429) return { problem: { message: problems.crowded } };
  return { problem: { message: problems.unavailable, code: "UNAVAILABLE" } };
}
