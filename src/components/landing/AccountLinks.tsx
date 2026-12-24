"use client";

import Link from "next/link";
import { ACCOUNT } from "@/content/account";
import { ACCOUNTS_ENABLED, REGISTRATION_OPEN } from "@/lib/authApi";
import { useSignedIn } from "@/lib/signedIn";

const outline =
  "inline-flex items-center justify-center rounded-full font-heading font-semibold ring-1 ring-white/30 transition hover:bg-white/12 hover:ring-white/50 active:scale-[0.98]";

const STYLES = {
  header: { wrapper: "hidden items-center gap-2 lp-desk:flex", link: "px-4 py-2 text-sm" },
  hero: { wrapper: "flex gap-2", link: "px-4 py-2 text-sm" },
  menu: { wrapper: "mb-4 flex gap-3", link: "flex-1 py-3 text-base" },
} as const;

/**
 * Daftar dan Login, atau Akun saya kalau sudah login di browser ini. Tidak ada selama akun
 * belum diaktifkan; tanpa Daftar selama pendaftaran ditutup.
 */
export function AccountLinks(props: { place: keyof typeof STYLES; onNavigate?: () => void }) {
  const signedIn = useSignedIn();
  if (!ACCOUNTS_ENABLED) return null;
  const { register, signIn, account } = ACCOUNT.nav;
  const links = signedIn
    ? [["/akun", account]]
    : [...(REGISTRATION_OPEN ? [["/daftar", register]] : []), ["/masuk", signIn]];
  const { wrapper, link } = STYLES[props.place];
  return (
    <div className={wrapper}>
      {links.map(([href, label]) => (
        <Link key={href} href={href!} onClick={props.onNavigate} className={`${outline} ${link}`}>
          {label}
        </Link>
      ))}
    </div>
  );
}

/** Di bawah tombol utama hero: kampus 3D perlu akun, dan cara mendapatkannya. */
export function AccountNote() {
  const signedIn = useSignedIn();
  if (!ACCOUNTS_ENABLED) return null;
  const { ready, required, closed } = ACCOUNT.nav;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm leading-6 text-slate-200">
      <p>{signedIn ? ready : REGISTRATION_OPEN ? required : closed}</p>
      <AccountLinks place="hero" />
    </div>
  );
}
