import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import "./env";
import { isEnglish } from "@/lib/language";
import { decide, prompt, readReply } from "@/server/assistant/answer";
import { ModelError, requestModel } from "@/server/assistant/model";
import { envLines, withValues } from "../../prisma/setup/address";
import { ask, askHidden, assertTerminal } from "../../prisma/setup/ask";
import { run } from "../../prisma/run";
import { accountId, apiUrl, isToken, MODEL } from "./cloudflare";
import { CHECKS } from "./questions";

/**
 * Menyambungkan Ariya ke Cloudflare Workers AI, lalu mencobanya dengan pertanyaan sungguhan.
 * Kuncinya diketik di sini, bukan di chat. Aman diulang; pengulangan hanya mencoba lagi.
 *
 *   npm run ai:setup
 *   npm run ai:setup -- --ganti-kunci
 */
const LOCAL = ".env.local";
const VERCEL = ".env.vercel-ai";
const REPLACE = process.argv.includes("--ganti-kunci");

const localText = existsSync(LOCAL) ? readFileSync(LOCAL, "utf8") : "";
const saved = parseEnv(localText);

async function settings(): Promise<Record<string, string>> {
  const { ASSISTANT_API_URL: url, ASSISTANT_API_KEY: key, ASSISTANT_MODEL: model } = saved;
  if (url && key && !REPLACE) {
    return { ASSISTANT_API_URL: url, ASSISTANT_API_KEY: key, ASSISTANT_MODEL: model || MODEL };
  }
  console.log("Buka https://dash.cloudflare.com/?to=/:account/ai/workers-ai lalu tekan REST API.");
  console.log("(di menu kiri: AI > Workers AI). Di sana:");
  console.log("  1. Create a Workers AI API Token > Create API Token > Copy API Token.");
  console.log("     Tokennya hanya tampil sekali, jadi biarkan halamannya terbuka.");
  console.log("  2. Get Account ID, salin nilainya. Alamat halamannya juga boleh ditempel.\n");
  let account: string | undefined;
  while (!account) {
    account = accountId(await ask("Tempel Account ID: "));
    if (!account) console.log("Account ID berisi 32 huruf dan angka. Coba salin lagi.\n");
  }
  let token = "";
  while (!isToken(token)) {
    token = await askHidden("Tempel token (klik kanan, tampil sebagai bintang): ");
    if (!isToken(token)) console.log("Itu bukan token Cloudflare. Coba salin lagi.\n");
  }
  return {
    ASSISTANT_API_URL: apiUrl(account),
    ASSISTANT_API_KEY: token,
    ASSISTANT_MODEL: MODEL,
  };
}

function save(values: Record<string, string>) {
  const text = withValues(localText, values);
  if (text !== localText) {
    if (localText) copyFileSync(LOCAL, `${LOCAL}.lama`);
    writeFileSync(LOCAL, text, { mode: 0o600 });
  }
  writeFileSync(VERCEL, envLines(values), { mode: 0o600 });
}

/** Penolakan yang akan terulang di semua pertanyaan, dengan cara memperbaikinya. */
function explain(error: unknown, model: string): Error {
  if (!(error instanceof ModelError)) {
    return new Error("Cloudflare tidak bisa dihubungi. Periksa internet, lalu ulangi.");
  }
  const { status } = error;
  const again = "npm run ai:setup -- --ganti-kunci";
  if (status === 401) {
    return new Error(`Cloudflare menolak tokennya. Buat token baru, lalu jalankan: ${again}`);
  }
  if (status === 429) {
    return new Error(
      "Cloudflare sedang penuh, atau jatah gratis hari ini habis. Ulangi beberapa menit lagi. Kalau " +
        "masih sama, tunggu jam 07.00 WIB.",
    );
  }
  if (status >= 500) {
    return new Error(`Cloudflare sedang bermasalah (HTTP ${status}). Coba lagi nanti.`);
  }
  return new Error(
    `Cloudflare menolak permintaannya (HTTP ${status}). Kemungkinannya:\n` +
      `  - Token atau Account ID-nya salah. Isi lagi dengan: ${again}\n` +
      `  - Model ${model} sudah tidak ada atau tidak untuk paket gratis. Ganti ASSISTANT_MODEL di ` +
      `${LOCAL}, lalu ulangi npm run ai:setup.`,
  );
}

/** Sekali ini saja, dari sini atau dari Cloudflare. Pertanyaan berikutnya tetap dicoba. */
const isTimeout = (error: unknown) =>
  error instanceof ModelError
    ? error.status === 408
    : error instanceof Error && error.name === "TimeoutError";
const indent = (text: string) => text.trim().replace(/\n+/g, "\n      ");
const idOf = ({ category, option }: { category: string; option: string }) =>
  `${category}.${option}`;

async function main() {
  assertTerminal();
  console.log("Menyambungkan Ariya ke Cloudflare Workers AI\n");
  const values = await settings();
  Object.assign(process.env, values);

  console.log(`Mencoba ${CHECKS.length} pertanyaan ke ${values.ASSISTANT_MODEL}\n`);
  let passed = 0;
  let stored = false;
  const keep = () => {
    if (!stored) save(values);
    stored = true;
  };
  for (const { question, previous, kind, from } of CHECKS) {
    const started = Date.now();
    let reply: string | null = null;
    let late = false;
    try {
      reply = await requestModel(prompt(question, previous));
    } catch (error) {
      late = isTimeout(error);
      // Selain token yang ditolak, tidak perlu diketik lagi nanti.
      if (!(error instanceof ModelError) || error.status !== 401) keep();
      if (!late) throw explain(error, values.ASSISTANT_MODEL!);
    }
    keep();

    // Sama dengan yang tampil di situs.
    const result = decide(question, reply);
    const sources = result.kind === "answer" ? result.sources.map(idOf) : [];
    const foreign =
      result.kind === "answer" && isEnglish(question, previous) !== isEnglish(result.text);
    const good =
      result.kind === kind &&
      !foreign &&
      // Tanpa ini yang dinilai daftar pola di fixed.ts, bukan AI-nya.
      (kind !== "help" || (reply !== null && readReply(reply)?.kind === "help")) &&
      (result.kind !== "answer" ||
        (result.by === "ai" && from!.some((id) => sources.includes(id))));
    if (good) passed += 1;
    console.log(
      `${good ? "OK   " : "CEK  "} ${question}  (${((Date.now() - started) / 1000).toFixed(1)} dtk)`,
    );
    if (result.kind === "answer") {
      const by = result.by === "ai" ? "AI" : "Teks menu";
      console.log(`      ${by} [${sources.join(", ")}]: ${indent(result.text)}`);
    } else console.log(`      ${MEANING[result.kind]}`);
    if (foreign) console.log("      (Bahasa jawabannya berbeda dari pertanyaannya)");
    if (late) console.log("      (AI-nya terlalu lama menjawab, sudah dicoba dua kali)");
    else if (!good) console.log(`      Tulisan asli AI: ${indent((reply ?? "").slice(0, 400))}`);
  }

  console.log(
    `\n${passed} dari ${CHECKS.length} sesuai harapan. Baca juga jawabannya: benar dan enak dibaca?`,
  );
  console.log(`Kuncinya tersimpan di ${LOCAL}. Untuk website, impor ${VERCEL} di Vercel.`);
  console.log("Kedua file itu rahasia: jangan dikirim, difoto, atau dimasukkan ke Git.");
}

const MEANING = {
  greeting: "Dikenali sebagai salam",
  none: "Mengaku tidak tahu dan menawarkan Live Agent",
  help: "Menampilkan nomor bantuan",
};

void run(main);
