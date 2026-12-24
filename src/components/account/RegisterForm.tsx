"use client";

import Link from "next/link";
import { useState } from "react";
import { CodeActions, CodeField, CodeSentTo } from "@/components/account/CodeStep";
import {
  EmailField,
  Field,
  FieldProblem,
  PasswordField,
  Submit,
} from "@/components/account/fields";
import { hint, textLink } from "@/components/account/styles";
import { useAuthForm, type Values } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { PRIVACY_VERSION } from "@/content/privacy";
import { callAuth, SIGN_IN_FOR_CAMPUS } from "@/lib/authApi";
import { forgetPendingCode, setPendingCode, usePendingCode } from "@/lib/pendingCode";
import { enterAccount, useWantsCampus } from "@/lib/signedIn";

/** Dua langkah: isi data, lalu kode dari email. Akunnya baru dibuat setelah kodenya benar. */
export function RegisterForm() {
  const email = usePendingCode("daftar");
  const [values, setValues] = useState<Values | null>(null);
  if (email) return <CodeStep email={email} values={values} />;
  return <DetailsStep values={values} onSent={setValues} />;
}

const choice = "mt-0.5 h-5 w-5 shrink-0 accent-orange-500";

function DetailsStep(props: { values: Values | null; onSent: (values: Values) => void }) {
  const t = ACCOUNT.register;
  const forCampus = useWantsCampus();
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("account/register", "POST", values);
    if (!result.problem) {
      props.onSent(values);
      setPendingCode("daftar", values.email?.trim() ?? "");
    }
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
          autoComplete="username"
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
        <PasswordField isNew hint={t.passwordHint} problem={problem} />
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
          <FieldProblem name="age" problem={problem} />
        </fieldset>
        <label className="mt-5 flex gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            name="consent"
            value={PRIVACY_VERSION}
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
        <FieldProblem name="consent" problem={problem} />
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
        <Link href={forCampus ? SIGN_IN_FOR_CAMPUS : "/masuk"} className={textLink}>
          {t.signIn}
        </Link>
      </p>
    </>
  );
}

/** `values` hilang bila tab dimuat ulang. Kodenya tetap bisa dipakai, hanya tidak bisa diulang. */
function CodeStep({ email, values }: { email: string; values: Values | null }) {
  const t = ACCOUNT.code;
  const [codesSent, setCodesSent] = useState(1);
  const { busy, problem, setProblem, form } = useAuthForm(async ({ code = "" }) => {
    const result = await callAuth("account/register", "PUT", { code });
    if (!result.problem) {
      forgetPendingCode("daftar");
      enterAccount();
    }
    return result.problem;
  });
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{t.title}</h1>
      <CodeSentTo email={email} />
      <form {...form} className="mt-2">
        <CodeField key={codesSent} problem={problem} />
        <Submit label={t.submit} busyLabel={t.sending} busy={busy} problem={problem} />
      </form>
      <CodeActions
        onResend={values ? () => callAuth("account/register", "POST", values) : undefined}
        onSent={() => setCodesSent((n) => n + 1)}
        onProblem={setProblem}
        onBack={() => setPendingCode("daftar", null)}
        backLabel={values ? t.edit : t.refill}
      />
    </>
  );
}
