import { POST as startSession } from "@/app/api/v1/sessions/route";

const SITE = "https://binusverse.test";
let visitor = 0;

/** Alamat baru untuk tiap permintaan, supaya batas per alamat tidak ikut campur. */
const nextIp = () => {
  visitor += 1;
  return `2001:db8::${visitor.toString(16)}`;
};

export const get = (path: string, headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/v1/${path}`, {
    headers: { host: "binusverse.test", "x-real-ip": nextIp(), ...headers },
  });

/** Header bernilai `undefined` dihapus dari permintaan. */
export function post(
  path: string,
  body: unknown,
  headers: Record<string, string | undefined> = {},
): Request {
  const all = {
    host: "binusverse.test",
    origin: SITE,
    "content-type": "application/json",
    "x-real-ip": nextIp(),
    ...headers,
  };
  return new Request(`${SITE}/api/v1/${path}`, {
    method: "POST",
    headers: Object.entries(all).filter((h): h is [string, string] => h[1] !== undefined),
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

type ErrorBody = { code: string; message: string; requestId: string; fields?: string[] };
export async function read<T>(response: Response) {
  const json = (await response.json()) as { data: T; error?: ErrorBody };
  return { status: response.status, data: json.data, error: json.error };
}

/** Sesi baru; mengembalikan isi header Cookie untuk permintaan berikutnya. */
export async function newSession(): Promise<string> {
  const response = await startSession(post("sessions", {}));
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  if (response.status !== 201 || !cookie) throw new Error(`Sesi gagal: ${response.status}`);
  return cookie;
}
