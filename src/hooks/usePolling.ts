import { useEffect } from "react";

const FAST_MS = 10_000;
/** Setelah 5 menit tanpa yang baru, supaya tab yang ditinggal tidak terus bertanya ke server. */
const SLOW_MS = 30_000;
const CALM_AFTER_MS = 5 * 60_000;

type Options = {
  active: boolean;
  /** Hanya mencoba lagi saat tabnya dibuka kembali, misalnya setelah login di tab lain. */
  signedOut: boolean;
  /** Yang berganti langsung memuat ulang. */
  subject?: number | null;
};

/**
 * Memanggil `load` sekarang juga, lalu berkala selama `active` dan tabnya terlihat. `load`
 * mengembalikan tanda isi terbarunya.
 */
export function usePolling(
  load: () => Promise<string | undefined>,
  { active, signedOut, subject }: Options,
) {
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let loading = false;
    let timer: number | undefined;
    let newest: string | undefined;
    let changedAt = Date.now();
    const run = async () => {
      window.clearTimeout(timer);
      // Tab yang terlihat lagi memanggil run() lewat visibilitychange.
      if (loading || document.hidden) return;
      loading = true;
      const now = await load();
      loading = false;
      if (stopped || signedOut) return;
      if (now !== newest) changedAt = Date.now();
      newest = now;
      const calm = Date.now() - changedAt > CALM_AFTER_MS;
      timer = window.setTimeout(run, calm ? SLOW_MS : FAST_MS);
    };
    if (!signedOut) void run();
    document.addEventListener("visibilitychange", run);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, [load, active, signedOut, subject]);
}
