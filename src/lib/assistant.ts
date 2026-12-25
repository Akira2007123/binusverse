import type { ASSISTANT } from "@/content/assistant";
import type { Lang } from "./locale";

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

/** Teksnya di content/assistant.ts, dipilih saat ditampilkan supaya mengikuti bahasa halamannya. */
export type AskProblem = keyof typeof ASSISTANT.problems;

/** `lang`: bahasa halamannya. */
export async function askAriya(
  question: string,
  previous: string | undefined,
  lang: Lang,
): Promise<{ data: Answer } | { problem: AskProblem }> {
  let response: Response;
  try {
    response = await fetch("/api/v1/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, previous, lang }),
    });
  } catch {
    return { problem: "offline" };
  }
  const json = (await response.json().catch(() => null)) as { data?: Answer } | null;
  if (response.ok && json?.data) return { data: json.data };
  if (response.status === 401) return { problem: "signedOut" };
  if (response.status === 429) return { problem: "crowded" };
  return { problem: "unavailable" };
}
