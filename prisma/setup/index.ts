import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import type { PrismaClient } from "@/generated/prisma/client";
import { createPrisma } from "@/server/createPrisma";
import { errorCodes } from "@/server/errors";
import { accountExists, ACCOUNTS, newPassword, setUpAccount } from "../accounts";
import { SEED } from "../seed/content";
import { syncContent } from "../seed/sync";
import { envLines, findPooler, poolerUrl, savedPassword, withValues } from "./address";
import { SESSION, TRANSACTION, type Pooler } from "./address";
import { ask, askHidden, assertTerminal } from "./ask";

/**
 * Menyambungkan BINUSVERSE ke proyek Supabase: tabel, isi kampus, dua akun database berhak
 * minimum, dan file env-nya. Aman diulang, misalnya setelah ada tabel baru.
 *
 *   npm run db:setup
 *   npm run db:setup -- --sandi-baru     juga mengganti kata sandi bv_web dan bv_login, dan
 *                                        mengeluarkan semua yang sedang login
 */
const LOCAL = ".env.local";
const VERCEL = ".env.vercel";
const NEW_PASSWORDS = process.argv.includes("--sandi-baru");
const CONNECT = "https://supabase.com/dashboard/project/_?showConnect=true&method=session";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const localText = existsSync(LOCAL) ? readFileSync(LOCAL, "utf8") : "";
const saved = parseEnv(localText);
// Sertifikat resmi Supabase, bukan rahasia. Dibaca createPrisma() dan perintah migrasi.
const ca = readFileSync("prisma/supabase-ca.crt", "utf8").trim().replace(/\r?\n/g, "\\n");
process.env.DATABASE_CA_CERT = ca;

/** Penolakan masuk: dari PostgreSQL, atau dari pooler yang belum mengenal akunnya. */
const DENIED = ["28P01", "28000", "08P01", "XX000"];

async function using<T>(url: string, work: (prisma: PrismaClient) => Promise<T>): Promise<T> {
  const prisma = createPrisma(url);
  try {
    return await work(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

/** true bila bisa masuk, false bila ditolak. Galat lain, misalnya jaringan, diteruskan. */
async function canSignIn(url: string): Promise<boolean> {
  try {
    await using(url, (prisma) => prisma.$queryRaw`SELECT 1`);
    return true;
  } catch (error) {
    if (errorCodes(error).some((code) => DENIED.includes(code))) return false;
    throw error;
  }
}

/** Alamat dan kata sandi pemilik database, dari .env.local atau ditanyakan. */
async function signIn(): Promise<{ pooler: Pooler; admin: string }> {
  let pooler: Pooler | undefined;
  try {
    pooler = findPooler(saved.DATABASE_ADMIN_URL ?? "");
  } catch {
    console.log("Buka alamat ini, pilih Session pooler, lalu salin alamat databasenya:");
    console.log(`  ${CONNECT}\n`);
  }
  while (!pooler) {
    try {
      pooler = findPooler(await ask("Tempel alamatnya di sini: "));
    } catch (error) {
      console.log(`${(error as Error).message}\n`);
    }
  }
  console.log(`Proyek: ${pooler.ref}`);

  const stored = savedPassword(saved.DATABASE_ADMIN_URL, pooler, "postgres");
  // Setelah 10 kali ditolak, pooler menutup diri 2 menit untuk alamat internet ini.
  for (let tries = stored ? 0 : 1; tries <= 3; tries += 1) {
    const password = (tries === 0 && stored) || (await askHidden("Kata sandi database: "));
    if (!password) continue;
    const admin = poolerUrl(pooler, "postgres", password, SESSION);
    if (await canSignIn(admin)) return { pooler, admin };
    console.log("Ditolak. Kata sandinya bukan ini, atau proyeknya sedang dijeda.\n");
  }
  throw new Error(
    "Buka proyeknya di dashboard Supabase. Kalau tertulis Paused, tekan Resume project. Kalau kata " +
      "sandinya lupa, tekan Connect > Reset database password, lalu ulangi perintah ini.",
  );
}

function createTables(admin: string) {
  const migrate = (...args: string[]) => {
    const { status, stdout, stderr, error } = spawnSync(
      process.execPath,
      ["node_modules/prisma/build/index.js", "migrate", ...args],
      { encoding: "utf8", env: { ...process.env, DATABASE_ADMIN_URL: admin }, windowsHide: true },
    );
    return status === 0 ? undefined : `${stdout}\n${stderr}\n${error?.message ?? ""}`.trim();
  };
  let problem = migrate("deploy");
  // Terputus di tengah: tiap migrasi satu transaksi, jadi belum ada yang terpasang darinya.
  const unfinished = problem?.includes("P3009") && /The `(\w+)` migration/.exec(problem)?.[1];
  if (unfinished) problem = migrate("resolve", "--rolled-back", unfinished) ?? migrate("deploy");
  if (problem) {
    throw new Error(`Tabelnya gagal dibuat. Kalau internetnya putus, ulangi saja.\n${problem}`);
  }
}

/** Kata sandi yang dipakai, dan apakah harus dipasang di database. */
async function choosePassword(prisma: PrismaClient, pooler: Pooler, role: string, url?: string) {
  if (NEW_PASSWORDS) return { password: newPassword(), install: true };
  const password = savedPassword(url, pooler, role);
  if (password) {
    // Proyek yang pernah dijeda bisa kehilangan kata sandi akunnya. Yang tersimpan dipasang lagi.
    const works = await canSignIn(poolerUrl(pooler, role, password, TRANSACTION));
    return { password, install: !works };
  }
  if (!(await accountExists(prisma, role))) return { password: newPassword(), install: true };
  throw new Error(
    `Akun ${role} sudah ada, tapi kata sandinya tidak ada di ${LOCAL} laptop ini. Untuk ` +
      "menggantinya: npm run db:setup -- --sandi-baru\nSesudah itu isi Vercel harus ikut " +
      `diganti dari ${VERCEL}, karena situsnya masih memakai kata sandi lama.`,
  );
}

function saveEnv(values: Record<string, string>) {
  const text = withValues(localText, values);
  if (text === localText) return;
  if (localText) copyFileSync(LOCAL, `${LOCAL}.lama`);
  writeFileSync(LOCAL, text, { mode: 0o600 });
}

/** Memeriksa lewat jalan yang sama dengan website, dengan kedua akun barunya. */
async function check(web: string, login: string) {
  // Pooler bisa butuh beberapa detik sampai mengenal kata sandi baru.
  for (let tries = 1; !(await canSignIn(web)) || !(await canSignIn(login)); tries += 1) {
    if (tries === 4) throw new Error("Akun baru masih ditolak. Tunggu 2 menit, lalu ulangi.");
    await wait(5000);
  }
  await using(web, async (prisma) => {
    if ((await prisma.campusZone.count()) === 0) throw new Error("Isi kampus tidak terbaca.");
    const leaked = await prisma.visitor.count().then(
      () => true,
      (error: unknown) => !errorCodes(error).includes("42501"),
    );
    if (leaked) throw new Error("Akun website bisa membaca data pengunjung. Jangan dipakai dulu.");
  });
  await using(login, (prisma) => prisma.adminUser.count());
}

/** Setelah kata sandi bocor: sesi dan kode yang mungkin ditanam lewat akun lama ikut dibuang. */
async function signEveryoneOut(prisma: PrismaClient) {
  const roles = Object.values(ACCOUNTS).map(({ role }) => role);
  const terminate = prisma.$queryRaw`
    SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = ANY(${roles})`;
  await terminate.catch(() => {
    console.log("    Koneksi lama tidak bisa diputus dari sini. Sesudah ini tekan Restart project");
    console.log("    di dashboard Supabase, Project Settings > General.");
  });
  await prisma.adminSession.deleteMany();
  await prisma.visitorSession.deleteMany();
  await prisma.visitorCode.deleteMany();
}

/** Akun `anon` dan `authenticated` milik Data API Supabase bisa dipakai siapa saja. */
async function assertPrivate(prisma: PrismaClient) {
  const open = await prisma.$queryRaw<{ rolname: string }[]>`
    SELECT rolname::text FROM pg_roles
    WHERE rolname IN ('anon', 'authenticated')
      AND has_schema_privilege(rolname, 'binusverse', 'USAGE')`;
  if (open.length > 0) throw new Error("Tabelnya terbuka lewat Data API. Jangan dipakai dulu.");
}

async function main() {
  assertTerminal();
  console.log("Menyambungkan BINUSVERSE ke Supabase\n");
  const { pooler, admin } = await signIn();

  console.log("1/4 Tabel");
  createTables(admin);

  await using(admin, async (prisma) => {
    console.log("2/4 Isi kampus");
    const reports = await syncContent(prisma, SEED, { overwrite: false });
    if (reports.some(({ changed, extra }) => changed.length > 0 || extra.length > 0)) {
      console.log("    Ada isi yang berbeda dari src/content/. Lihat dengan: npm run db:seed");
    }

    console.log("3/4 Akun database");
    await assertPrivate(prisma);
    const web = await choosePassword(prisma, pooler, ACCOUNTS.web.role, saved.DATABASE_URL);
    const login = await choosePassword(
      prisma,
      pooler,
      ACCOUNTS.login.role,
      saved.DATABASE_LOGIN_URL,
    );
    const forVercel = {
      DATABASE_URL: poolerUrl(pooler, ACCOUNTS.web.role, web.password, TRANSACTION),
      DATABASE_LOGIN_URL: poolerUrl(pooler, ACCOUNTS.login.role, login.password, TRANSACTION),
      DATABASE_CA_CERT: ca,
    };
    const unchanged =
      saved.DATABASE_URL === forVercel.DATABASE_URL &&
      saved.DATABASE_LOGIN_URL === forVercel.DATABASE_LOGIN_URL;
    // Disimpan sebelum dipasang: kalau perintah ini terputus, kata sandinya tidak hilang.
    saveEnv({ DATABASE_ADMIN_URL: admin, ...forVercel });
    writeFileSync(VERCEL, envLines(forVercel), { mode: 0o600 });
    await setUpAccount(prisma, ACCOUNTS.web, web.install ? web.password : undefined);
    await setUpAccount(prisma, ACCOUNTS.login, login.install ? login.password : undefined);
    if (NEW_PASSWORDS) await signEveryoneOut(prisma);

    console.log("4/4 Memeriksa");
    await check(forVercel.DATABASE_URL, forVercel.DATABASE_LOGIN_URL);

    console.log("\nSelesai. Database Supabase siap dipakai.\n");
    console.log(`  ${LOCAL}    dipakai laptop ini`);
    console.log(`  ${VERCEL}   untuk Vercel, lihat docs/database.md`);
    if (NEW_PASSWORDS) console.log("\nIsi Vercel harus diganti sekarang, lalu deploy ulang.");
    else
      console.log(
        `                 ${unchanged ? "(tidak berubah)" : "(baru, belum ada di Vercel)"}`,
      );
    console.log("\nKedua file berisi kata sandi: jangan dikirim, difoto, atau dimasukkan ke Git.");
  });
}

/** Pesan untuk galat yang umum. Pesan aslinya bisa memuat nama akun, jadi hanya kodenya. */
function explain(error: unknown): string {
  const codes = errorCodes(error);
  const has = (pattern: RegExp) => codes.some((code) => pattern.test(code));
  if (codes.length === 0 && error instanceof Error) return error.message;
  if (has(/^TlsConnectionError$/)) {
    return `Sertifikatnya bukan milik Supabase (${codes.join(", ")}). Coba jaringan lain, atau matikan pemeriksaan HTTPS di antivirus.`;
  }
  if (has(/^(DatabaseNotReachable|ConnectionClosed|SocketTimeout|CONNECTION_LOST)$/)) {
    return `Supabase tidak bisa dihubungi (${codes.join(", ")}). Periksa internet. Kalau memakai WiFi kampus atau kantor, coba hotspot HP.`;
  }
  return `Gagal dengan kode ${codes.join(", ")}. ${error instanceof Error ? error.name : ""}`;
}

main().catch((error: unknown) => {
  console.error(`\nBERHENTI: ${explain(error)}`);
  process.exitCode = 1;
});
