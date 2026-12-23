import { guideOptionId } from "./guideOptionId";

/**
 * Mencatat kejadian anonim ke /api/v1 (F-17): pilihan menu Ariya dan hasil
 * simulasi absen. Hanya jalan bila NEXT_PUBLIC_BACKEND="1"; tanpa itu tidak ada
 * permintaan ke server dan tidak ada cookie, sama seperti sebelum ada database.
 *
 * Situs tidak pernah menunggu atau bergantung pada hasilnya. Teks Ariya tetap
 * dari src/content/guide.ts, jadi database yang mati tidak terasa oleh
 * pengunjung.
 */
export const BACKEND_ENABLED = process.env.NEXT_PUBLIC_BACKEND === "1";

function post(path: string, body: Record<string, string>): Promise<Response> {
  return fetch(`/api/v1/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    // Tetap terkirim walau pengunjung langsung pindah halaman.
    keepalive: true,
  });
}

/** Dipisah dari BACKEND_ENABLED supaya bisa dites. Situs memakai yang di bawah. */
export function createVisitorApi(enabled: boolean) {
  /** Sesi baru dibuat saat kejadian pertama, bukan saat halaman dibuka. */
  let session: Promise<number> | null = null;
  /** Server tidak siap atau menolak: berhenti mencoba sampai halaman dimuat ulang. */
  let stopped = false;

  /** Status jawaban terakhir. Kejadiannya hanya dikirim bila sesinya siap. */
  async function attempt(path: string, body: Record<string, string>): Promise<number> {
    session ??= post("sessions", {}).then((res) => res.status);
    const status = await session;
    if (status !== 200 && status !== 201) {
      session = null;
      return status;
    }
    return (await post(path, body)).status;
  }

  async function send(path: string, body: Record<string, string>) {
    if (!enabled || stopped) return;
    try {
      let status = await attempt(path, body);
      if (status === 401) {
        // Sesi berakhir selama halaman terbuka: buat yang baru, sekali saja.
        session = null;
        status = await attempt(path, body);
      }
      // Yang lain, misalnya 429 saat satu kelas memakai WiFi yang sama, hanya
      // melewatkan kejadian ini.
      if (status === 401 || status === 403 || status >= 500) stopped = true;
    } catch {
      stopped = true;
    }
  }

  return {
    /** Hanya untuk pilihan yang sudah terbit; server menolak yang masih draf. */
    recordGuideSelection(categoryId: string, optionId: string) {
      void send("ai-guide/selections", { optionId: guideOptionId(categoryId, optionId) });
    },
    /** Tanpa nama kelas atau ruangan. `early` = dicoba sebelum jam kelas contohnya mulai. */
    recordCheckIn(status: "present" | "early") {
      void send("attendance-demo/check-in", { status });
    },
  };
}

export const { recordGuideSelection, recordCheckIn } = createVisitorApi(BACKEND_ENABLED);
