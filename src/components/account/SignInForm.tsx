"use client";

import Link from "next/link";
import { EmailField, PasswordField, Submit } from "@/components/account/fields";
import { hint, textLink } from "@/components/account/styles";
import { useAuthForm } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { callAuth, REGISTRATION_OPEN } from "@/lib/authApi";

export function SignInForm() {
  const t = ACCOUNT.signIn;
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("account/session", "POST", values);
    // Pindah halaman penuh, supaya tidak ada sisa tampilan sebelum masuk.
    if (!result.problem) window.location.replace("/akun");
    return result.problem;
  });
  return (
    <>
      <form {...form} className="mt-2">
        <EmailField label={t.email} autoComplete="username" problem={problem} />
        <PasswordField problem={problem} />
        <Submit label={t.submit} busyLabel={t.sending} busy={busy} problem={problem} />
      </form>
      <Link href="/lupa-sandi" className={`mt-4 inline-block ${textLink}`}>
        {t.forgot}
      </Link>
      {REGISTRATION_OPEN && (
        <p className={`mt-2 ${hint}`}>
          {t.noAccount}{" "}
          <Link href="/daftar" className={textLink}>
            {t.register}
          </Link>
        </p>
      )}
    </>
  );
}
