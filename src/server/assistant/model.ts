import "server-only";
import { ASSISTANT_LIMITS as limits } from "../config";
import { logError } from "../log";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Penyedia AI, lewat alamat yang bentuknya sama dengan OpenAI (/chat/completions), jadi bisa diganti
 * tanpa mengubah kode. Kuncinya hanya dibaca di server. Tanpa salah satunya, AI mati dan Ariya
 * menjawab dari teks yang sudah disiapkan. Memasangnya: docs/asisten-kampus.md.
 */
function settings() {
  const { ASSISTANT_API_URL: url, ASSISTANT_API_KEY: key, ASSISTANT_MODEL: model } = process.env;
  return url && key && model ? { url: url.replace(/\/+$/, ""), key, model } : null;
}

type Reply = { choices?: { message?: { content?: unknown }; finish_reason?: unknown }[] };

export class ModelError extends Error {
  readonly code: string;
  constructor(readonly status: number) {
    super("Penyedia AI menolak");
    this.name = "ModelError";
    this.code = `HTTP_${status}`;
  }
}

/**
 * Satu pertanyaan ke penyedianya. Melempar galat, jadi situsnya memakai askModel(). Biasanya selesai
 * dalam 1-4 detik, tetapi kadang ada yang tersangkut, jadi yang terlalu lama diulang sekali.
 */
export async function requestModel(messages: ChatMessage[]): Promise<string | null> {
  try {
    return await send(messages);
  } catch (error) {
    if (!(error instanceof Error && error.name === "TimeoutError")) throw error;
    return send(messages);
  }
}

async function send(messages: ChatMessage[]): Promise<string | null> {
  const config = settings();
  if (!config) return null;
  const { protocol, hostname } = new URL(config.url);
  if (protocol !== "https:" && hostname !== "127.0.0.1") throw new Error("Harus https");
  const response = await fetch(`${config.url}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.key}` },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.2,
      max_completion_tokens: limits.answerTokens,
      // Model yang bisa "berpikir" dulu jadi lambat, dan jatah hurufnya habis sebelum menjawab.
      chat_template_kwargs: { enable_thinking: false },
    }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(limits.timeoutMs),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new ModelError(response.status);
  }
  const [choice] = ((await response.json()) as Reply | null)?.choices ?? [];
  const text = choice?.message?.content;
  // "length": terpotong di tengah, jadi artinya bisa berubah.
  return typeof text === "string" && choice?.finish_reason !== "length" ? text : null;
}

/** Kuota habis atau layanannya mati: jangan ditanya lagi sampai waktu ini. */
let pausedUntil = 0;

/** Teks jawabannya, atau null bila AI mati, terlalu lama, atau menolak. Tidak pernah melempar galat. */
export async function askModel(messages: ChatMessage[], now = Date.now()): Promise<string | null> {
  if (now < pausedUntil) return null;
  try {
    return await requestModel(messages);
  } catch (caught) {
    // 400 dan sejenisnya hanya tentang pertanyaan ini; yang lain akan terulang.
    const status = caught instanceof ModelError ? caught.status : 0;
    if ([401, 403, 404, 429].includes(status) || status >= 500) pausedUntil = now + limits.pauseMs;
    // Pertanyaan dan kuncinya tidak ikut dicatat, hanya jenis galat dan status HTTP-nya.
    logError("asisten: penyedia AI", caught);
    return null;
  }
}

/** Untuk tes. */
export const resumeModel = () => {
  pausedUntil = 0;
};
