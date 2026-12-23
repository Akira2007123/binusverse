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

/** Sesi baru dibuat saat kejadian pertama, bukan saat halaman dibuka. */
let session: Promise<boolean> | null = null;
/** Server tidak siap atau menolak: berhenti mencoba sampai halaman dimuat ulang. */
let stopped = false;

function post(path: string, body: Record<string, string>): Promise<Response> {
  return fetch(`/api/v1/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    // Tetap terkirim walau pengunjung langsung pindah halaman.
    keepalive: true,
  });
}

function openSession(): Promise<boolean> {
  session ??= post("sessions", {}).then((res) => res.ok);
  return session;
}

async function send(path: string, body: Record<string, string>) {
  if (!BACKEND_ENABLED || stopped) return;
  try {
    if (!(await openSession())) throw new Error("sesi ditolak");
    let res = await post(path, body);
    if (res.status === 401) {
      // Sesi berakhir selama halaman terbuka: buat yang baru, sekali saja.
      session = null;
      if (!(await openSession())) throw new Error("sesi ditolak");
      res = await post(path, body);
    }
    if (res.status === 401 || res.status === 429 || res.status >= 500) stopped = true;
  } catch {
    stopped = true;
  }
}

/** Hanya untuk pilihan yang sudah terbit; server menolak yang masih draf. */
export function recordGuideSelection(categoryId: string, optionId: string) {
  void send("ai-guide/selections", { optionId: guideOptionId(categoryId, optionId) });
}

/** Tanpa nama kelas atau ruangan. `early` = dicoba sebelum jam kelas contohnya mulai. */
export function recordCheckIn(status: "present" | "early") {
  void send("attendance-demo/check-in", { status });
}
