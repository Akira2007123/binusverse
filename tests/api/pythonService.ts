import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { adminUrl, closeDatabase, loginUrl, prepareDatabase } from "./database";

/** Layanan Python (auth_service/) sungguhan, dengan akun database berhak minimum. */

const cli = ["run", "python", "-m", "auth_service"];
const env = (extra: Record<string, string> = {}) => ({
  ...process.env,
  DATABASE_ADMIN_URL: adminUrl(),
  DATABASE_LOGIN_URL: loginUrl(),
  // Email tidak pernah dikirim saat tes, hanya tampil di log layanan.
  MAIL_USER: "",
  MAIL_PASSWORD: "",
  NEXT_PUBLIC_ACCOUNTS: "1",
  SITE_MODE: "",
  ...extra,
});

/** Perintah `npm run admin -- ...`, kata sandinya lewat stdin. */
export const command = (args: string[], input = "") =>
  execFileSync("uv", [...cli, ...args], { env: env(), input, encoding: "utf8", stdio: "pipe" });

/** Potongan kode Python. */
export const python = (script: string) =>
  execFileSync("uv", ["run", "python", "-c", script], { env: env(), encoding: "utf8" });

const services: ChildProcess[] = [];

/** Mengembalikan pembaca log-nya. */
export async function startService(
  port: number,
  args: string[] = [],
  extra?: Record<string, string>,
) {
  const child = spawn("uv", [...cli, "server", "--port", String(port), ...args], {
    env: env(extra),
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  services.push(child);
  let log = "\n";
  child.stderr!.on("data", (chunk) => (log += chunk));
  await new Promise<void>((resolve, reject) => {
    child.stdout!.once("data", () => resolve());
    child.once("exit", () => reject(new Error(`Layanan Python berhenti: ${log}`)));
  });
  return () => log;
}

function stopServices() {
  // `uv run` menjalankan Python sebagai proses anak, jadi keduanya dihentikan.
  for (const { pid } of services) {
    if (process.platform === "win32") execFileSync("taskkill", ["/pid", `${pid}`, "/T", "/F"]);
    else process.kill(-pid!);
  }
}

export const ADMIN = { username: "admin", password: "kuda baterai staples benar" };

/** Database baru berisi satu admin, lalu layanannya di `port`. Mengembalikan pembaca log-nya. */
export async function startWithAdmin(port: number) {
  await prepareDatabase();
  command(["buat", ADMIN.username], `${ADMIN.password}\n${ADMIN.password}\n`);
  return startService(port);
}

export async function stopAll() {
  try {
    stopServices();
  } finally {
    await closeDatabase();
  }
}

export type Options = {
  method?: string;
  headers?: Record<string, string | undefined>;
  body?: string;
  port?: number;
};

let visitor = 0;
/** Header bernilai `undefined` dihapus. Tiap permintaan memakai alamat IP baru, bila tidak diisi. */
export async function request(
  path: string,
  { method = "POST", headers = {}, body, port }: Options & { port: number },
) {
  visitor += 1;
  const all = {
    origin: `http://127.0.0.1:${port}`,
    "content-type": "application/json",
    "x-real-ip": `2001:db8::${visitor.toString(16)}`,
    ...headers,
  };
  const response = await fetch(`http://127.0.0.1:${port}/api/${path}`, {
    method,
    headers: Object.entries(all).filter((h): h is [string, string] => h[1] !== undefined),
    body,
  });
  const text = await response.text();
  const json = JSON.parse(text) as {
    data?: unknown;
    error?: { code: string; message: string; field?: string };
  };
  const cookies = response.headers.getSetCookie();
  const cookie = cookies[0] ?? "";
  const token = /^[^=]+=([\w-]{43});/.exec(cookie)?.[1];
  const { code, field } = json.error ?? {};
  return {
    ...{ status: response.status, code, field, data: json.data, text },
    ...{ cookie, cookies, token, response },
  };
}

/** Permintaan ke layanan di `port`, dengan isi header Cookie bila perlu. */
export const sender =
  (port: number) => (path: string, method: string, body?: object, cookie?: string) =>
    request(path, { port, method, headers: { cookie }, body: body && JSON.stringify(body) });

/** Isi header Cookie admin yang baru login. */
export async function adminCookie(port: number): Promise<string> {
  const { token } = await sender(port)("admin/session", "POST", ADMIN);
  return `bv_admin=${token}`;
}
