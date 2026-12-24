import { createHmac } from "node:crypto";
import { admin } from "./database";

/** Aplikasi authenticator di HP admin, ditulis ulang dari RFC 6238 tanpa memakai kode Python. */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Kode yang sedang tampil, atau `shift` kode sebelum dan sesudahnya. */
export function phoneCode(secret: string, shift = 0, now = Date.now()): string {
  const bits = [...secret].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, "0")).join("");
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30_000) + shift));
  const digest = createHmac("sha1", bytes).update(counter).digest();
  const number = digest.readUInt32BE(digest.at(-1)! & 15) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, "0");
}

const KEY = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

/** Memasang verifikasi dua langkah untuk akun ini, seperti yang sudah lama dipakai. */
export async function enrol(username: string) {
  const { id: adminId } = await admin.adminUser.findUniqueOrThrow({ where: { username } });
  await admin.adminTwoFactor.create({
    data: { adminId, secret: KEY, confirmedAt: new Date() },
  });
}

/** Isi POST /api/admin/session yang lengkap. Kode yang sama boleh dipakai lagi oleh tes berikutnya. */
export async function adminLogin(username: string, password: string) {
  await admin.adminTwoFactor.updateMany({ where: { secret: KEY }, data: { lastStep: 0 } });
  return { username, password, code: phoneCode(KEY) };
}
