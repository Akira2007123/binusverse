"use client";

import Link from "next/link";
import { useEffect } from "react";
import { EmailField, PasswordField, Submit } from "@/components/account/fields";
import { hint, textLink } from "@/components/account/styles";
import { useAuthForm } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { callAuth, CAMPUS_QUERY, REGISTRATION_OPEN } from "@/lib/authApi";
import { startReset } from "@/lib/pendingCode";
import { enterAccount, resumeCampus, useWantsCampus } from "@/lib/signedIn";

export function SignInForm() {
  const t = ACCOUNT.signIn;
  const forCampus = useWantsCampus();
  const keep = forCampus ? CAMPUS_QUERY : "";
  useEffect(() => {
    if (forCampus) void resumeCampus();
  }, [forCampus]);
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("account/session", "POST", values);
    if (!result.problem) enterAccount();
    return result.problem;
  });
  return (
    <>
      {forCampus && (
        <p role="status" className="mt-2 text-sm leading-relaxed text-amber-200">
          {REGISTRATION_OPEN ? t.forCampusNew : t.forCampus}
        </p>
      )}
      <form {...form} className="mt-2">
        <EmailField label={t.email} autoComplete="username" problem={problem} />
        <PasswordField problem={problem} />
        <Submit label={t.submit} busyLabel={t.sending} busy={busy} problem={problem} />
        <Link
          href={`/lupa-sandi${keep}`}
          onClick={(event) => {
            const form = new FormData(event.currentTarget.closest("form")!);
            startReset(String(form.get("email")).trim());
          }}
          className={`mt-4 inline-block ${textLink}`}
        >
          {t.forgot}
        </Link>
      </form>
      {REGISTRATION_OPEN && (
        <p className={`mt-2 ${hint}`}>
          {t.noAccount}{" "}
          <Link href={`/daftar${keep}`} className={textLink}>
            {t.register}
          </Link>
        </p>
      )}
    </>
  );
}
