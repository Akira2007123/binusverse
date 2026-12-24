"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PasswordField, Submit } from "@/components/account/fields";
import { hint, outlineButton, primaryButton, textLink } from "@/components/account/styles";
import { useAuthForm } from "@/components/account/useAuthForm";
import { ACCOUNT } from "@/content/account";
import { callAuth, type Problem } from "@/lib/authApi";
import { formatTime } from "@/lib/formatTime";
import { rememberSignedIn } from "@/lib/signedIn";

type Profile = {
  name: string;
  email: string;
  phone: string;
  school: string;
  age: "adult" | "guardian";
  agreedAt: string;
  createdAt: string;
};

function leave(to: string) {
  rememberSignedIn(false);
  window.location.replace(to);
}

/** Data akun sendiri. Halamannya statis; datanya diambil browser memakai cookie sesi. */
export function AccountPanel() {
  const t = ACCOUNT.home;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [removing, setRemoving] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    void callAuth<Profile>("account", "GET").then((result) => {
      if (ignore) return;
      if (result.problem?.code === "SIGNED_OUT") leave("/masuk");
      else if (result.problem) setProblem(result.problem);
      else {
        rememberSignedIn(true);
        setProfile(result.data);
      }
    });
    return () => {
      ignore = true;
    };
  }, []);

  async function logout() {
    setLeaving(true);
    const result = await callAuth("account/session", "DELETE");
    if (!result.problem) return leave("/masuk");
    setLeaving(false);
    setProblem(result.problem);
  }

  if (!profile) {
    return (
      <>
        <p role="status" className={`mt-4 ${hint}`}>
          {problem?.message ?? t.loading}
        </p>
        {problem && (
          <button type="button" onClick={() => location.reload()} className={primaryButton}>
            {t.retry}
          </button>
        )}
      </>
    );
  }
  const rows = [
    [t.name, profile.name],
    [t.email, profile.email],
    [t.phone, profile.phone],
    [t.school, profile.school],
    [t.age, t.ages[profile.age]],
    [t.since, formatTime(profile.createdAt)],
    [t.agreed, formatTime(profile.agreedAt)],
  ];
  return (
    <>
      <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-slate-300">{label}</dt>
            <dd className="font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {removing ? (
        <RemoveForm onCancel={() => setRemoving(false)} />
      ) : (
        <>
          <p role="alert" className="mt-4 text-sm text-amber-200 empty:hidden">
            {problem?.message}
          </p>
          <Link href="/explore" prefetch={false} className={primaryButton}>
            {t.enterCampus}
          </Link>
          <button type="button" onClick={logout} disabled={leaving} className={outlineButton}>
            {leaving ? t.loggingOut : t.logout}
          </button>
          <button
            type="button"
            onClick={() => setRemoving(true)}
            className={`mt-4 block ${textLink}`}
          >
            {t.remove}
          </button>
        </>
      )}
    </>
  );
}

function RemoveForm({ onCancel }: { onCancel: () => void }) {
  const t = ACCOUNT.home;
  const { busy, problem, form } = useAuthForm(async (values) => {
    const result = await callAuth("account", "DELETE", values);
    if (!result.problem) leave("/");
    return result.problem;
  });
  return (
    <form {...form} className="mt-6 border-t border-white/10 pt-5">
      <p className={hint}>{t.removeNote}</p>
      <PasswordField autoFocus problem={problem} />
      <Submit label={t.removeConfirm} busyLabel={t.removing} busy={busy} problem={problem} />
      <button type="button" onClick={onCancel} className={`mt-4 block ${textLink}`}>
        {t.cancel}
      </button>
    </form>
  );
}
