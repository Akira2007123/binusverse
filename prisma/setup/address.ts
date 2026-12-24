/** Alamat proyek Supabase dan isi file env, tanpa menyentuh jaringan atau file. */

/** Shared pooler Supabase: `host` untuk semua koneksi, `ref` kode proyeknya. */
export type Pooler = { host: string; ref: string };

/** Port 5432 satu koneksi tetap (migrasi); 6543 dibagi per transaksi (website di Vercel). */
export const SESSION = 5432;
export const TRANSACTION = 6543;

/** Mencari alamat pooler di teks yang ditempel. Kata sandi atau contohnya di sana diabaikan. */
export function findPooler(text: string): Pooler {
  const host = /[a-z0-9-]+\.pooler\.supabase\.com\b/i.exec(text)?.[0].toLowerCase();
  const ref = /\bpostgres\.([a-z0-9]{20})\b/i.exec(text)?.[1]?.toLowerCase();
  if (host && ref) return { host, ref };
  if (/\bdb\.[a-z0-9]{20}\.supabase\.co\b/i.test(text)) {
    throw new Error(
      "Itu alamat Direct connection, yang tidak bisa dipakai dari kebanyakan WiFi. " +
        "Di jendela Connect pilih Session pooler, lalu salin alamatnya.",
    );
  }
  throw new Error(
    "Alamat Session pooler tidak ditemukan. Bentuknya postgresql://postgres.xxxx:...",
  );
}

export const poolerUrl = ({ host, ref }: Pooler, role: string, password: string, port: number) =>
  `postgresql://${role}.${ref}:${encodeURIComponent(password)}@${host}:${port}/postgres`;

/** Kata sandi yang tersimpan, asal alamatnya memang milik akun `role` di proyek yang sama. */
export function savedPassword(saved: string | undefined, { host, ref }: Pooler, role: string) {
  if (!saved || !URL.canParse(saved)) return undefined;
  const url = new URL(saved);
  if (url.hostname !== host || url.username !== `${role}.${ref}`) return undefined;
  return decodeURIComponent(url.password) || undefined;
}

export const envLines = (values: Record<string, string>) =>
  Object.entries(values)
    .map(([name, value]) => `${name}="${value}"\n`)
    .join("");

/** Isi file env dengan nilai baru di bawahnya. Baris lama dengan nama yang sama dibuang. */
export function withValues(text: string, values: Record<string, string>): string {
  const names = Object.keys(values).join("|");
  const value = `("[^"]*"|'[^']*'|[^\\r\\n]*)[^\\r\\n]*`;
  const old = new RegExp(
    `^[ \\t]*(export[ \\t]+)?(${names})[ \\t]*=[ \\t]*${value}(\\r?\\n|$)`,
    "gm",
  );
  const kept = text.replace(old, "").trimEnd();
  return `${kept}${kept && "\n\n"}${envLines(values)}`;
}
