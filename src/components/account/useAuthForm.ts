"use client";

import { useState, type FormEvent } from "react";
import type { Problem } from "@/lib/authApi";

/** Isi formulir sebagai teks; kotak yang tidak dicentang tidak ikut. */
export type Values = Record<string, string>;

/**
 * Pengiriman formulir akun: satu permintaan pada satu waktu, lalu isian yang
 * ditolak difokus. `send` mengembalikan masalahnya, atau null bila berhasil.
 */
export function useAuthForm(send: (values: Values) => Promise<Problem | null | undefined>) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(
      [...new FormData(form)].map(([name, value]) => [name, String(value)]),
    );
    setBusy(true);
    setProblem(null);
    const failed = await send(values);
    if (!failed) return; // tetap sibuk: halamannya sedang berpindah
    setBusy(false);
    setProblem(failed);
    const field = failed.field ?? (failed.code === "INVALID_CREDENTIALS" ? "password" : null);
    if (field) form.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus();
  }

  // method="post": kalau dikirim sebelum JavaScript siap, kata sandi tidak masuk ke alamat.
  return { busy, problem, setProblem, form: { method: "post", onSubmit } as const };
}
