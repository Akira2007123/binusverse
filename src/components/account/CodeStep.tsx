"use client";

import { useState } from "react";
import { Field } from "@/components/account/fields";
import { hint, textLink } from "@/components/account/styles";
import { ACCOUNT } from "@/content/account";
import type { Problem } from "@/lib/authApi";

/** Bagian yang sama di langkah kode pendaftaran dan lupa kata sandi. */

const t = ACCOUNT.code;

export const CodeSentTo = ({ email }: { email: string }) => (
  <p className={`mt-2 ${hint}`}>
    {t.sentTo} <strong className="break-all text-white">{email}</strong>. {t.hint}
  </p>
);

export const CodeField = ({ problem }: { problem: Problem | null }) => (
  <Field
    name="code"
    label={t.code}
    inputMode="numeric"
    autoComplete="one-time-code"
    pattern="\s*([0-9]\s*){8}"
    title={t.codeFormat}
    autoFocus
    problem={problem}
  />
);

/** Tanpa `onResend` hanya ada tombol kembali ke formulir. */
export function CodeActions(props: {
  onResend?: () => Promise<{ problem?: Problem }>;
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
