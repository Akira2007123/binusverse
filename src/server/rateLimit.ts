import "server-only";
import { LIMITS } from "./config";
import { ApiError } from "./errors";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
/** Batas isi memori. Lewat dari ini, hitungan yang sudah kedaluwarsa dibuang. */
const MAX_BUCKETS = 10_000;

/**
 * Alamat pengunjung, hanya untuk hitungan di memori. Di Vercel kedua header ini
 * ditulis ulang oleh Vercel sendiri, jadi tidak bisa dipalsukan pengunjung.
 */
function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal"
  );
}

/** Menolak dengan RATE_LIMITED bila alamat ini melewati jatah per menitnya. */
export function limitByIp(headers: Headers, kind: keyof typeof LIMITS.perIp, now = Date.now()) {
  if (buckets.size >= MAX_BUCKETS) {
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
    // Masih penuh = sedang dibanjiri dari banyak alamat: mulai dari awal lagi.
    if (buckets.size >= MAX_BUCKETS) buckets.clear();
  }
  const key = `${kind}:${clientIp(headers)}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + LIMITS.windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > LIMITS.perIp[kind]) throw new ApiError("RATE_LIMITED");
}
