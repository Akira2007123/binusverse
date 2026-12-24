"use client";

import { Field, PasswordField, Submit } from "@/components/account/fields";
import { useAuthForm } from "@/components/account/useAuthForm";
import { ADMIN } from "@/content/admin";
import { callAuth } from "@/lib/authApi";

export function LoginForm() {
  const t = ADMIN.login;
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("admin/session", "POST", values);
    // Pindah halaman penuh, supaya tidak ada sisa tampilan sebelum masuk.
    if (!result.problem) window.location.replace("/admin");
    return result.problem;
  });
  return (
    <form {...form} className="mt-2">
      <Field
        name="username"
        label={t.username}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={32}
      />
      <PasswordField />
      <Submit label={t.submit} busyLabel={t.sending} busy={busy} problem={problem} />
    </form>
  );
}
