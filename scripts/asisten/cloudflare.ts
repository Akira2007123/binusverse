/**
 * Alamat dan bentuk kunci Cloudflare Workers AI. Kode situsnya sendiri tidak bergantung pada
 * penyedia tertentu (src/server/assistant/model.ts).
 */

/** Model gratis yang dipakai. Cloudflare kadang memensiunkan model; gantinya cukup di env. */
export const MODEL = "@cf/google/gemma-4-26b-a4b-it";

/** Account ID, juga kalau yang ditempel alamat dashboard-nya. */
export const accountId = (text: string) => /\b[0-9a-f]{32}\b/i.exec(text)?.[0].toLowerCase();

/** Bentuknya pernah berubah, jadi hanya panjang dan hurufnya yang diperiksa. */
export const isToken = (text: string) => /^[\w-]{35,200}$/.test(text);

export const apiUrl = (account: string) =>
  `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1`;
