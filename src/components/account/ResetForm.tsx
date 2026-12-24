"use client";

import { useState } from "react";
import { CodeField } from "@/components/account/RegisterForm";
import { EmailField, PasswordField, Submit } from "@/components/account/fields";
import { hint } from "@/components/account/styles";
import { useAuthForm } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { callAuth } from "@/lib/authApi";

export function ResetForm() {
  const [email, setEmail] = useState<string | null>(null);
  return email ? <NewPasswordStep email={email} /> : <EmailStep onSent={setEmail} />;
}

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const t = ACCOUNT.reset;
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("account/password", "POST", values);
    if (!result.problem) onSent(values.email ?? "");
    return result.problem;
  });
  return (
    <form {...form} className="mt-2">
      <p className={hint}>{t.note}</p>
      <EmailField label={t.email} problem={problem} />
      <Submit label={t.send} busyLabel={t.sending} busy={busy} problem={problem} />
    </form>
  );
}

function NewPasswordStep({ email }: { email: string }) {
  const t = ACCOUNT.reset;
  const { busy, problem, form } = useAuthForm(async ({ code = "", password = "" }) => {
    const result = await callAuth("account/password", "PUT", { code: code.trim(), password });
    if (!result.problem) window.location.replace("/akun");
    return result.problem;
  });
  return (
    <form {...form} className="mt-2">
      <p className={hint}>
        {ACCOUNT.code.sentTo} <strong className="break-all text-white">{email}</strong>.{" "}
        {ACCOUNT.code.hint}
      </p>
      <CodeField problem={problem} />
      <PasswordField
        isNew
        minLength={12}
        label={t.newPassword}
        hint={ACCOUNT.register.passwordHint}
        problem={problem}
      />
      <Submit label={t.submit} busyLabel={t.saving} busy={busy} problem={problem} />
    </form>
  );
}
