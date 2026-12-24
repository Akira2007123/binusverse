import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

/**
 * Isi file cadangan: tanda pengenal, salt, nonce, tag, lalu datanya yang dikunci dengan
 * AES-256-GCM. Kuncinya dihitung dari kata sandi, dan file yang diubah satu bit pun ditolak.
 */
const MAGIC = Buffer.from("BINUSVERSE-CADANGAN-1\n");
const SALT = 16;
const NONCE = 12;
const TAG = 16;
const START = MAGIC.length + SALT + NONCE + TAG;

/** Angka scrypt dari OWASP: sekitar 128 MB per tebakan, jadi menebaknya mahal. */
const keyFrom = (password: string, salt: Buffer) =>
  scryptSync(password.normalize("NFC"), salt, 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 });

export function lock(text: string, password: string): Buffer {
  const salt = randomBytes(SALT);
  const nonce = randomBytes(NONCE);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(password, salt), nonce).setAAD(MAGIC);
  const data = Buffer.concat([cipher.update(gzipSync(text)), cipher.final()]);
  return Buffer.concat([MAGIC, salt, nonce, cipher.getAuthTag(), data]);
}

export function unlock(file: Buffer, password: string): string {
  if (file.length < START || !file.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new Error("Ini bukan file cadangan BINUSVERSE.");
  }
  const salt = file.subarray(MAGIC.length, MAGIC.length + SALT);
  const nonce = file.subarray(MAGIC.length + SALT, START - TAG);
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(password, salt), nonce)
    .setAAD(MAGIC)
    .setAuthTag(file.subarray(START - TAG, START));
  try {
    const data = Buffer.concat([decipher.update(file.subarray(START)), decipher.final()]);
    return gunzipSync(data).toString("utf8");
  } catch {
    throw new Error("Kata sandinya salah, atau filenya rusak.");
  }
}
