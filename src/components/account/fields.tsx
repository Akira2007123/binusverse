"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { hint as hintStyle, primaryButton } from "@/components/account/styles";
import { AUTH_UI } from "@/content/account";
import type { Problem } from "@/lib/authApi";

const box =
  "mt-1.5 w-full rounded-xl bg-white/10 px-4 py-3 text-base text-white ring-1 ring-white/20 focus:bg-white/15 focus:ring-2 focus:ring-orange-300 focus:outline-none aria-invalid:ring-2 aria-invalid:ring-amber-300 [html.light_&]:text-[#00203f]";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  name: string;
  label: string;
  hint?: string;
  problem?: Problem | null;
};

/** Satu isian dengan label, petunjuk, dan pesan bila isinya ditolak server. */
export function Field({ label, hint, problem, ...input }: FieldProps) {
  const id = useId();
  const message = problem?.field === input.name ? problem.message : null;
  return (
    <div className="mt-4">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        required
        aria-invalid={message ? true : undefined}
        aria-describedby={`${id}-h`}
        className={box}
        {...input}
      />
      <p
        id={`${id}-h`}
        className={`mt-1.5 empty:hidden ${message ? "text-sm text-amber-200" : hintStyle}`}
      >
        {message ?? hint}
      </p>
    </div>
  );
}

export const EmailField = (props: Omit<FieldProps, "name">) => (
  <Field
    name="email"
    type="email"
    autoComplete="email"
    autoCapitalize="none"
    spellCheck={false}
    maxLength={100}
    {...props}
  />
);

export function PasswordField({
  label = AUTH_UI.password,
  isNew = false,
  ...props
}: Partial<FieldProps> & { isNew?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Field
        name="password"
        label={label}
        type={visible ? "text" : "password"}
        autoComplete={`${isNew ? "new" : "current"}-password`}
        maxLength={128}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute top-0 right-0 py-0.5 text-sm text-slate-300 underline-offset-4 hover:underline"
      >
        {visible ? AUTH_UI.hide : AUTH_UI.show}
      </button>
    </div>
  );
}

/** Pesan yang tidak terkait satu isian, lalu tombol kirim. */
export function Submit(props: {
  label: string;
  busyLabel: string;
  busy: boolean;
  problem: Problem | null;
}) {
  return (
    <>
      <p role="alert" className="mt-4 text-sm text-amber-200 empty:hidden">
        {props.problem?.field ? null : props.problem?.message}
      </p>
      <button type="submit" disabled={props.busy} className={primaryButton}>
        {props.busy ? props.busyLabel : props.label}
      </button>
    </>
  );
}
