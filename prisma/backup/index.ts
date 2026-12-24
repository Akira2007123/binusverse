import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { adminDatabaseUrl } from "../env";
import { run, using } from "../run";
import { ask, askHidden, assertTerminal } from "../setup/ask";
import { parseBackup, plan, readBackup, record, restore, type Backup } from "./data";
import { lock, unlock } from "./file";

/**
 * Cadangan data pendaftar, admin, dan catatan keamanan dalam satu file yang terkunci kata sandi.
 * Disimpan di luar folder repo, supaya tidak pernah ikut ke GitHub. Lihat docs/database.md.
 *
 *   npm run db:backup
 *   npm run db:restore                    dari cadangan terbaru di folder yang sama
 *   npm run db:restore -- <alamat file>
 */
const FOLDER = join("..", "binusverse-cadangan");
const ENDING = ".cadangan";
const MIN_PASSWORD = 15;

function database(): string {
  if (!adminDatabaseUrl) throw new Error("Jalankan npm run db:setup dulu.");
  const { hostname, username } = new URL(adminDatabaseUrl);
  console.log(`Database: ${username.replace("postgres.", "")} di ${hostname}\n`);
  return adminDatabaseUrl;
}
const withDatabase = <T>(work: Parameters<typeof using<T>>[1]) =>
  using(database(), work, { query_timeout: 120_000 });

const time = (date: Date) =>
  date.toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" });
const numbers = (visitors: Backup["visitors"]) => visitors.map(({ id }) => id).join(", ");

async function choosePassword(): Promise<string> {
  console.log(`Buat kata sandi untuk file cadangannya, minimal ${MIN_PASSWORD} karakter.`);
  console.log("Tanpa kata sandi ini filenya tidak bisa dibuka siapa pun, termasuk kamu.");
  console.log(
    "Simpan di pengelola kata sandi, dan boleh dipakai lagi untuk cadangan berikutnya.\n",
  );
  for (;;) {
    const password = await askHidden("Kata sandi cadangan: ");
    if (password.length < MIN_PASSWORD) {
      console.log(`Terlalu pendek, minimal ${MIN_PASSWORD} karakter.\n`);
    } else if ((await askHidden("Ketik sekali lagi:   ")) !== password) {
      console.log("Keduanya tidak sama.\n");
    } else return password;
  }
}

async function backUp() {
  await withDatabase(async (prisma) => {
    const password = await choosePassword();
    const text = JSON.stringify(await readBackup(prisma));
    const { visitors, admins, events, madeAt } = parseBackup(text);

    // Jam WIB, misalnya binusverse-2026-12-25-0210.cadangan
    const stamp = madeAt.toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" });
    const name = `binusverse-${stamp.slice(0, 16).replace(" ", "-").replace(":", "")}${ENDING}`;
    const target = resolve(FOLDER, name);
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(`${target}.sementara`, lock(text, password), { mode: 0o600 });
    // Yang diperiksa adalah file di disk, dibuka seperti saat memulihkan.
    if (unlock(readFileSync(`${target}.sementara`), password) !== text) {
      throw new Error("File cadangannya tidak terbaca dengan benar. Ulangi perintah ini.");
    }
    renameSync(`${target}.sementara`, target);
    await record(prisma, "backup_made", visitors.length);

    console.log("\nSelesai. File cadangannya sudah dicoba dibuka lagi, dan isinya lengkap:");
    console.log(`  ${visitors.length} pendaftar, ${admins.length} admin, ${events.length} catatan`);
    console.log(`  ${target}`);
    console.log("\nSalin juga ke flashdisk atau Google Drive, supaya aman kalau laptopnya rusak.");
    console.log("Hapus yang lebih lama dari 30 hari: isinya masih memuat akun yang sudah dihapus.");
  });
}

function findFile(): string {
  const given = process.argv[3];
  if (given) {
    if (!existsSync(given)) throw new Error(`File ini tidak ada: ${resolve(given)}`);
    return given;
  }
  const files = existsSync(FOLDER) ? readdirSync(FOLDER) : [];
  const newest = files
    .filter((file) => file.endsWith(ENDING))
    .sort()
    .at(-1);
  if (newest) return resolve(FOLDER, newest);
  throw new Error(`Belum ada file cadangan di ${resolve(FOLDER)}`);
}

const agrees = async (question: string) =>
  (await ask(`${question} Ketik ya atau tidak: `)).toLowerCase() === "ya";

async function bringBack() {
  const file = findFile();
  await withDatabase(async (prisma) => {
    console.log(`File: ${basename(file)}`);
    const content = readFileSync(file);
    const backup = parseBackup(unlock(content, await askHidden("Kata sandi cadangan: ")));
    const { lost, deleted, taken, admins, events } = await plan(prisma, backup);

    console.log(`\nCadangan dari ${time(backup.madeAt)} WIB, isinya:`);
    console.log(`  ${backup.visitors.length} pendaftar, ${backup.admins.length} admin`);
    console.log("Yang tidak ada lagi di database sekarang:");
    const names = admins.map(({ username }) => username).join(", ");
    console.log(
      `  ${lost.length + deleted.length} pendaftar, ${admins.length} admin${names && ` (${names})`}`,
    );
    if (taken.length > 0) {
      console.log(
        `Tidak bisa dipulihkan, karena nomor atau emailnya sudah dipakai pendaftar baru:`,
      );
      console.log(`  ID ${numbers(taken)}`);
    }
    const visitors = [...lost];
    if (deleted.length > 0) {
      console.log("Dihapus admin sesudah cadangan ini dibuat, mungkin atas permintaan pemiliknya:");
      console.log(`  ID ${numbers(deleted)}`);
      if (await agrees("Kembalikan juga yang ini?")) visitors.push(...deleted);
    }
    if (visitors.length + admins.length + events.length === 0) {
      console.log("\nTidak ada yang perlu dipulihkan. Tidak ada yang diubah.");
      return;
    }
    console.log("\nYang masih ada di database tidak akan diubah.");
    const counts = `${visitors.length} pendaftar, ${admins.length} admin, ${events.length} catatan`;
    if (!(await agrees(`Pulihkan ${counts}?`))) {
      console.log("Dibatalkan. Tidak ada yang diubah.");
      return;
    }
    await restore(prisma, backup, { visitors, admins, events });
    console.log("\nSelesai. Yang dipulihkan bisa login lagi dengan kata sandi lamanya.");
  });
}

void run(async () => {
  assertTerminal();
  await (process.argv[2] === "pulihkan" ? bringBack() : backUp());
});
