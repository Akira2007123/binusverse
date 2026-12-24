"use client";

import Link from "next/link";
import { useState } from "react";
import { EmailField, Field, PasswordField, Submit } from "@/components/account/fields";
import { hint, textLink } from "@/components/account/styles";
import { useAuthForm, type Values } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { callAuth } from "@/lib/authApi";

/** Dua langkah: isi data, lalu kode dari email. Akunnya baru dibuat setelah kodenya benar. */
export function RegisterForm() {
  const [values, setValues] = useState<Values | null>(null);
  const [sent, setSent] = useState(false);

  if (sent && values) return <CodeStep values={values} onEdit={() => setSent(false)} />;
  return (
    <DetailsStep
      values={values}
      onSent={(next) => {
        setValues(next);
        setSent(true);
      }}
    />
  );
}

const choice = "mt-0.5 h-5 w-5 shrink-0 accent-orange-500";

function DetailsStep(props: { values: Values | null; onSent: (values: Values) => void }) {
  const t = ACCOUNT.register;
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("account/register", "POST", values);
    if (!result.problem) props.onSent(values);
    return result.problem;
  });
  const old = props.values;
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{t.title}</h1>
      <p className={`mt-2 ${hint}`}>{ACCOUNT.independent}</p>
      <form {...form} className="relative mt-2 overflow-hidden px-0.5 pb-0.5">
        <Field
          name="name"
          label={t.name}
          autoComplete="name"
          maxLength={100}
          defaultValue={old?.name}
          problem={problem}
        />
        <EmailField
          label={t.email}
          hint={t.emailHint}
          defaultValue={old?.email}
          problem={problem}
        />
        <Field
          name="phone"
          label={t.phone}
          type="tel"
          autoComplete="tel"
          maxLength={30}
          defaultValue={old?.phone}
          problem={problem}
        />
        <Field
          name="school"
          label={t.school}
          autoComplete="organization"
          maxLength={150}
          defaultValue={old?.school}
          problem={problem}
        />
        <PasswordField isNew minLength={12} hint={t.passwordHint} problem={problem} />
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">{t.age}</legend>
          {(["adult", "guardian"] as const).map((age) => (
            <label key={age} className="mt-2 flex gap-3 text-sm leading-relaxed">
              <input
                type="radio"
                name="age"
                value={age}
                required
                defaultChecked={old?.age === age}
                className={choice}
              />
              {t.ages[age]}
            </label>
          ))}
        </fieldset>
        <label className="mt-5 flex gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            name="consent"
            value="yes"
            required
            defaultChecked={Boolean(old)}
            className={choice}
          />
          <span>
            {t.consent}{" "}
            <a
              href="/privasi"
              target="_blank"
              className="font-semibold text-orange-300 underline underline-offset-4"
            >
              {t.privacy} <span className="sr-only">{t.newTab}</span>
            </a>
            .
          </span>
        </label>
        {/* Isian jebakan: tidak terlihat dan tidak bisa dicapai orang, tapi diisi banyak bot. */}
        <div aria-hidden className="absolute top-0 left-[200%]">
          <label>
            {t.honeypot}
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <Submit label={t.submit} busyLabel={t.sending} busy={busy} problem={problem} />
      </form>
      <p className={`mt-5 ${hint}`}>
        {t.haveAccount}{" "}
        <Link href="/masuk" className={textLink}>
          {t.signIn}
        </Link>
      </p>
    </>
  );
}

function CodeStep({ values, onEdit }: { values: Values; onEdit: () => void }) {
  const t = ACCOUNT.code;
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const { busy, problem, setProblem, form } = useAuthForm(async ({ code = "" }) => {
    const result = await callAuth("account/register", "PUT", { code: code.trim() });
    if (!result.problem) window.location.replace("/akun");
    return result.problem;
  });

  async function resend() {
    setResending(true);
    const result = await callAuth("account/register", "POST", values);
    setResending(false);
    setResent(!result.problem);
    setProblem(result.problem ?? null);
  }

  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{t.title}</h1>
      <p className={`mt-2 ${hint}`}>
        {t.sentTo} <strong className="break-all text-white">{values.email}</strong>. {t.hint}
      </p>
      <form {...form} className="mt-2">
        <CodeField problem={problem} />
        <Submit label={t.submit} busyLabel={t.sending} busy={busy} problem={problem} />
      </form>
      <p role="status" className={`mt-4 empty:hidden ${hint}`}>
        {resent ? t.resent : null}
      </p>
      <div className="mt-4 flex gap-6">
        <button type="button" onClick={resend} disabled={resending} className={textLink}>
          {t.resend}
        </button>
        <button type="button" onClick={onEdit} className={textLink}>
          {t.edit}
        </button>
      </div>
    </>
  );
}

export const CodeField = ({ problem }: Pick<Parameters<typeof Field>[0], "problem">) => (
  <Field
    name="code"
    label={ACCOUNT.code.code}
    inputMode="numeric"
    autoComplete="one-time-code"
    pattern="\s*[0-9]{6}\s*"
    title={ACCOUNT.code.codeFormat}
    autoFocus
    problem={problem}
  />
);
