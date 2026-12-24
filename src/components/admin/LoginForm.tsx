"use client";

import { useState } from "react";
import { Field, PasswordField, Submit } from "@/components/account/fields";
import { CodeField } from "@/components/account/CodeStep";
import { hint, textLink } from "@/components/account/styles";
import { useAuthForm } from "@/components/account/useAuthForm";
import { TwoFactorSetup, type Setup } from "@/components/admin/TwoFactorSetup";
import { ADMIN } from "@/content/admin";
import { callAuth } from "@/lib/authApi";

type Credentials = { username: string; password: string };
/** `setup` hanya ada sampai kode dari HP dipasang. */
type Answer = { signedIn: boolean; setup?: Setup | null };

const signIn = (credentials: Credentials, code: string) =>
  callAuth<Answer>("admin/session", "POST", { ...credentials, code });

/** Dua langkah: nama akun dan kata sandi, lalu kode dari aplikasi authenticator di HP. */
export function LoginForm() {
  /** Kata sandinya hanya diingat halaman ini, karena langkah kedua mengirimnya sekali lagi. */
  const [checked, setChecked] = useState<{ credentials: Credentials; setup: Setup | null }>();
  return checked ? (
    <CodeForm {...checked} onBack={() => setChecked(undefined)} />
  ) : (
    <CredentialsForm onChecked={(credentials, setup) => setChecked({ credentials, setup })} />
  );
}

function CredentialsForm(props: {
  onChecked: (credentials: Credentials, setup: Setup | null) => void;
}) {
  const t = ADMIN.login;
  const { busy, problem, form } = useAuthForm(async ({ username = "", password = "" }) => {
    const result = await signIn({ username, password }, "");
    if (result.data) props.onChecked({ username, password }, result.data.setup ?? null);
    return result.problem;
  });
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.note}</p>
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
    </>
  );
}

function CodeForm(props: { credentials: Credentials; setup: Setup | null; onBack: () => void }) {
  const { credentials, setup, onBack } = props;
  const t = ADMIN.twoFactor;
  const { busy, problem, form } = useAuthForm(async ({ code = "" }) => {
    const result = await signIn(credentials, code);
    // Pindah halaman penuh, supaya tidak ada sisa tampilan sebelum masuk.
    if (!result.problem) window.location.replace("/admin");
    return result.problem;
  });
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold">{setup ? t.setupTitle : t.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{setup ? t.setupNote : t.note}</p>
      {setup && <TwoFactorSetup setup={setup} />}
      <form {...form} className="mt-2">
        <CodeField
          digits={6}
          problem={problem}
          label={setup ? t.enter : t.code}
          format={t.format}
          // Saat memasang, petunjuk di atasnya dibaca dulu.
          autoFocus={!setup}
        />
        <Submit
          label={setup ? t.activate : t.submit}
          busyLabel={ADMIN.login.sending}
          busy={busy}
          problem={problem}
        />
      </form>
      <button type="button" onClick={onBack} className={`mt-4 ${textLink}`}>
        {t.back}
      </button>
      {!setup && <p className={`mt-4 ${hint}`}>{t.lost}</p>}
    </>
  );
}
