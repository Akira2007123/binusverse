"use client";

import { useId, useState, type ClipboardEvent, type SyntheticEvent } from "react";
import { FieldProblem } from "@/components/account/fields";
import { codeBox, hint, textLink } from "@/components/account/styles";
import { ACCOUNT } from "@/content/account";
import type { Problem } from "@/lib/authApi";

/** Bagian yang sama di langkah kode pendaftaran dan lupa kata sandi. */

const t = ACCOUNT.code;

/** Sama dengan CODE_DIGITS di auth_service/settings.py. */
const EMAIL_DIGITS = 8;

export const CodeSentTo = ({ email }: { email: string }) => (
  <p className={`mt-2 ${hint}`}>
    {t.sentTo} <strong className="break-all text-white">{email}</strong>. {t.hint}
  </p>
);

/**
 * Satu kotak per angka. Isiannya tetap satu, transparan di atas kotak-kotaknya, supaya tempel,
 * isi otomatis dari HP, dan pembaca layar bekerja seperti biasa. Beri `key` baru setiap kali kode
 * baru dikirim, supaya angka yang lama tidak tertinggal.
 */
export function CodeField({
  problem,
  label = t.code,
  format = t.codeFormat,
  digits = EMAIL_DIGITS,
  autoFocus = true,
}: {
  problem: Problem | null;
  label?: string;
  format?: string;
  digits?: number;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [code, setCode] = useState("");
  const [selected, setSelected] = useState([0, 0]);
  const [shown, setShown] = useState(problem);
  const invalid = problem?.field === "code";
  const digitsOnly = (text: string) => text.normalize("NFKC").replace(/\D/g, "").slice(0, digits);
  if (problem !== shown) {
    setShown(problem);
    // Salah atau kedaluwarsa: langsung bisa diisi kode lain.
    if (invalid || problem?.code === "CODE_EXPIRED") setCode("");
  }

  /** Kursornya tidak terlihat, jadi selalu di belakang angka terakhir. */
  function onSelect({ currentTarget: input }: SyntheticEvent<HTMLInputElement>) {
    const { selectionStart, selectionEnd } = input;
    if (selectionStart === selectionEnd) input.setSelectionRange(digits, digits);
    setSelected([selectionStart ?? 0, selectionEnd ?? 0]);
  }

  /** Kode yang lengkap menggantikan yang sudah terisi. */
  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = digitsOnly(event.clipboardData.getData("text"));
    if (pasted.length < digits) return;
    event.preventDefault();
    setCode(pasted);
  }

  const [from = 0, to = 0] = selected;
  /** Kotak yang akan diisi atau, kalau ada yang diblok, yang akan diganti. */
  const isActive = (box: number) =>
    from === to ? box === Math.min(code.length, digits - 1) : box >= from && box < to;

  return (
    <div className="mt-4">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="group relative mt-1.5">
        <div aria-hidden className="grid auto-cols-fr grid-flow-col gap-1.5 lp-sm:gap-2">
          {Array.from({ length: digits }, (_, i) => (
            <span key={i} data-active={isActive(i) || undefined} className={codeBox}>
              {code[i]}
            </span>
          ))}
        </div>
        <input
          id={id}
          name="code"
          value={code}
          onChange={(event) => setCode(digitsOnly(event.target.value))}
          onPaste={onPaste}
          onSelect={onSelect}
          onClick={onSelect}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern={`[0-9]{${digits}}`}
          title={format}
          required
          autoFocus={autoFocus}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-p`}
          // Bukan opacity-0: Safari di iPhone tidak menawarkan Tempel di isian yang tembus pandang.
          className="absolute inset-0 h-full w-full bg-transparent text-base text-transparent caret-transparent outline-none! selection:bg-transparent selection:text-transparent autofill:opacity-0"
        />
      </div>
      <FieldProblem id={`${id}-p`} name="code" problem={problem} />
    </div>
  );
}

/** Tanpa `onResend` hanya ada tombol kembali ke formulir. */
export function CodeActions(props: {
  onResend?: () => Promise<{ problem?: Problem }>;
  onSent: () => void;
  onProblem: (problem: Problem | null) => void;
  onBack: () => void;
  backLabel: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  async function resend() {
    setState("sending");
    const problem = (await props.onResend?.())?.problem;
    setState(problem ? "idle" : "sent");
    // Tanpa `field`: isian yang ditolak tidak ada di langkah ini.
    props.onProblem(problem ? { message: problem.message } : null);
    if (!problem) props.onSent();
  }

  return (
    <>
      <p role="status" className={`mt-4 empty:hidden ${hint}`}>
        {state === "sent" ? t.resent : null}
      </p>
      <div className="mt-4 flex gap-6">
        {props.onResend && (
          <button
            type="button"
            onClick={resend}
            disabled={state === "sending"}
            className={textLink}
          >
            {t.resend}
          </button>
        )}
        <button type="button" onClick={props.onBack} className={textLink}>
          {props.backLabel}
        </button>
      </div>
    </>
  );
}
