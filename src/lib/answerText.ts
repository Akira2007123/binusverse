import type { GuideAnswer } from "@/content/guide";

/** Satu jawaban menu Ariya sebagai teks biasa. */
export function answerText({ paragraphs, list = [] }: GuideAnswer): string {
  return [...paragraphs, ...list.map((item) => `- ${item}`)].join("\n");
}
