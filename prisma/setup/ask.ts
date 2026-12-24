import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

/** Pertanyaan di terminal. Hanya CMD, PowerShell, atau terminal biasa, supaya kata sandi tidak tampil. */
export function assertTerminal() {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("Jalankan perintah ini langsung di CMD atau PowerShell, bukan di Git Bash.");
  }
}

export async function ask(label: string): Promise<string> {
  const terminal = createInterface({ input: stdin, output: stdout });
  terminal.on("SIGINT", () => process.exit(130));
  try {
    return (await terminal.question(label)).trim();
  } finally {
    terminal.close();
  }
}

/** Yang diketik tampil sebagai bintang. Kata sandi tidak pernah diminta sebagai isi perintah. */
export function askHidden(label: string): Promise<string> {
  return new Promise((resolve) => {
    let typed = "";
    const finish = () => {
      stdin.off("data", read);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
    };
    const read = (data: Buffer | string) => {
      const text = String(data);
      if (text.startsWith("\x1b")) return; // panah dan tombol khusus lainnya
      for (const key of text) {
        if (key === "\r" || key === "\n") {
          finish();
          return resolve(typed.trim());
        }
        if (key === "\x03") {
          finish();
          process.exit(130);
        }
        if (key === "\b" || key === "\x7f") {
          if (typed) stdout.write("\b \b");
          typed = typed.slice(0, -1);
        } else if (key === "\x16") {
          stdout.write(`\nCtrl+V tidak jalan di sini. Klik kanan untuk menempel.\n${label}`);
          typed = "";
        } else if (key >= " ") {
          typed += key;
          stdout.write("*");
        }
      }
    };
    stdout.write(label);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.on("data", read);
    stdin.resume();
  });
}
