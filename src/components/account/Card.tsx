import Link from "next/link";
import type { ReactNode } from "react";
import { textLink } from "@/components/account/styles";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { AUTH_UI } from "@/content/account";

/** Bingkai halaman akun dan admin. Isi dengan `data-wide` (tabel) melebarkan kartunya. */
export function Card({ children }: { children: ReactNode }) {
  return (
    <main
      className={`landing ${LANDING_FONTS} flex min-h-full flex-1 flex-col items-center justify-center bg-[var(--lp-bg)] px-4 py-10 text-slate-100 lp-sm:px-6`}
    >
      <div className="lp-surface w-full max-w-md rounded-xl bg-[var(--lp-card)] p-6 ring-1 ring-white/10 has-[[data-wide]]:max-w-5xl lp-sm:p-8">
        <p className="font-brand text-sm font-semibold tracking-[0.18em]">BINUSVERSE</p>
        {children}
        <Link href="/" className={`mt-6 inline-block ${textLink}`}>
          {AUTH_UI.back}
        </Link>
      </div>
    </main>
  );
}
