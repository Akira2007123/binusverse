"use client";

import { useState } from "react";
import { CodeActions, CodeField, CodeSentTo } from "@/components/account/CodeStep";
import { EmailField, PasswordField, Submit } from "@/components/account/fields";
import { hint } from "@/components/account/styles";
import { useAuthForm } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { callAuth } from "@/lib/authApi";
import {
  forgetPendingCode,
  setPendingCode,
  usePendingCode,
  useResetEmail,
} from "@/lib/pendingCode";
import { enterAccount } from "@/lib/signedIn";

export function ResetForm() {
  const email = usePendingCode("sandi");
  return email ? <NewPasswordStep email={email} /> : <EmailStep />;
}

function EmailStep() {
  const t = ACCOUNT.reset;
  const typed = useResetEmail();
  const { busy, problem, form } = useAuthForm(async ({ email = "" }) => {
    const result = await callAuth("account/password", "POST", { email });
    if (!result.problem) setPendingCode("sandi", email.trim());
    return result.problem;
  });
  return (
    <form {...form} className="mt-2">
      <p className={hint}>{t.note}</p>
      {/* `key`: Next.js menyimpan halaman ini, jadi isian yang lama harus diganti sendiri. */}
      <EmailField key={typed} label={t.email} defaultValue={typed} problem={problem} />
      <Submit label={t.send} busyLabel={t.sending} busy={busy} problem={problem} />
    </form>
  );
}

function NewPasswordStep({ email }: { email: string }) {
  const t = ACCOUNT.reset;
  const [codesSent, setCodesSent] = useState(1);
  const { busy, problem, setProblem, form } = useAuthForm(async ({ code = "", password = "" }) => {
    const result = await callAuth("account/password", "PUT", { code, password });
    if (!result.problem) {
      forgetPendingCode("sandi");
      enterAccount();
    }
    return result.problem;
  });
  return (
    <>
      <CodeSentTo email={email} />
      <form {...form} className="mt-2">
        {/* Untuk pengelola kata sandi di browser. Tanpa `name`, jadi tidak ikut dikirim. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <CodeField key={codesSent} problem={problem} />
        <PasswordField
          isNew
          label={t.newPassword}
          hint={ACCOUNT.register.passwordHint}
          problem={problem}
        />
        <Submit label={t.submit} busyLabel={t.saving} busy={busy} problem={problem} />
      </form>
      <CodeActions
        onResend={() => callAuth("account/password", "POST", { email })}
        onSent={() => setCodesSent((n) => n + 1)}
        onProblem={setProblem}
        onBack={() => setPendingCode("sandi", null)}
        backLabel={t.edit}
      />
    </>
  );
}
