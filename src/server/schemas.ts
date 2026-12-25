import { z } from "zod";
import { QUESTION_LENGTH } from "@/content/assistant";

/**
 * Bentuk masukan API. Semua `strictObject`: field yang tidak dikenal ditolak,
 * termasuk `sessionId`, karena sesi hanya dibaca dari cookie.
 */
const id = z
  .string()
  .max(64)
  .regex(/^[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*$/);

export const noQuery = z.strictObject({});
export const noBody = z.strictObject({});
export const hotspotQuery = z.strictObject({ zone: id.optional() });

export const TOUR_EVENTS = ["started", "reached", "completed", "exited"] as const;
export const tourEventBody = z.strictObject({
  checkpointId: id,
  eventType: z.enum(TOUR_EVENTS),
});

/** `early` = dicoba sebelum jam kelas contohnya mulai (lihat tryAttendance). */
export const ATTENDANCE_STATUSES = ["present", "early"] as const;
export const checkInBody = z.strictObject({ status: z.enum(ATTENDANCE_STATUSES) });

export const guideSelectionBody = z.strictObject({ optionId: id });

/** Tanpa karakter yang tidak terlihat atau membalik arah tulisan, sama seperti pesan Support. */
const question = z
  .string()
  .max(QUESTION_LENGTH)
  .transform((text) => text.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}\s]+/gu, " ").trim())
  .pipe(z.string().min(1));
export const askBody = z.strictObject({
  question,
  previous: question.optional(),
  /** Bahasa halamannya, untuk pertanyaan seperti "Fashion?" yang bahasanya tidak ketahuan. */
  lang: z.enum(["id", "en"]).optional(),
});
