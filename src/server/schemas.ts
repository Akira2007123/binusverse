import { z } from "zod";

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
