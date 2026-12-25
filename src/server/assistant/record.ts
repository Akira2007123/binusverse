import "server-only";
import { QUESTION_LENGTH } from "@/content/assistant";
import { guideOptionId } from "@/lib/guideOptionId";
import type { Answer } from "@/lib/assistant";
import { db } from "../db";
import { logError } from "../log";
import { assertRoom } from "../visitorService";
import { withoutPersonalData } from "./fixed";

/**
 * Mencatat pertanyaan untuk dibaca pengelola di /admin/pertanyaan, tanpa akun yang menulisnya.
 * Salam tidak dicatat. Yang dijawab dengan nomor bantuan juga tidak: isinya terlalu pribadi, dan
 * tanpa akunnya pengelola tidak bisa menolong. Pencatatan yang gagal tidak menggagalkan jawabannya.
 */
export async function recordQuestion(question: string, answer: Answer): Promise<void> {
  if (answer.kind === "greeting" || answer.kind === "help") return;
  const sources = answer.kind === "answer" ? answer.sources : [];
  try {
    await assertRoom();
    // createMany, karena create membaca lagi barisnya, dan akun website hanya boleh menambah.
    await db().assistantQuestion.createMany({
      data: [
        {
          question: withoutPersonalData(question).slice(0, QUESTION_LENGTH),
          outcome: answer.kind === "answer" ? answer.by : "none",
          sources: sources.map(({ category, option }) => guideOptionId(category, option)),
        },
      ],
    });
  } catch (error) {
    logError("catat pertanyaan Ariya", error);
  }
}
