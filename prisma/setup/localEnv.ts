import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { envLines, withValues } from "./address";

/** Berisi kata sandi, jadi hanya di laptop ini dan tidak pernah masuk Git. */
export const LOCAL = ".env.local";
const read = () => (existsSync(LOCAL) ? readFileSync(LOCAL, "utf8") : "");

export const localEnv = () => parseEnv(read());

/** Menyimpan nilai baru di .env.local. Isi lamanya disalin dulu ke .env.local.lama. */
export function saveLocalEnv(values: Record<string, string>) {
  const old = read();
  const text = withValues(old, values);
  if (text === old) return;
  if (old) copyFileSync(LOCAL, `${LOCAL}.lama`);
  writeFileSync(LOCAL, text, { mode: 0o600 });
}

/** File berisi `values` saja, untuk diimpor di Vercel. */
export const saveVercelEnv = (file: string, values: Record<string, string>) =>
  writeFileSync(file, envLines(values), { mode: 0o600 });
