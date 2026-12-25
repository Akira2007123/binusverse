"use client";

import { HomeLink } from "@/components/HomeLink";
import { primaryButton, textLink } from "@/components/account/styles";
import { EXPLORER } from "@/content/explorer";

/** Misalnya database mati, jadi login tidak bisa diperiksa. Kampusnya tetap tertutup. */
export default function ExploreError({ retry }: { retry: () => void }) {
  const t = EXPLORER.gate;
  return (
    <main className="fixed inset-0 grid place-items-center overflow-y-auto bg-[#003a6b] p-6 text-white">
      <div role="alert" className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">{t.errorTitle}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-200">{t.errorBody}</p>
        <button type="button" onClick={() => retry()} className={primaryButton}>
          {t.retry}
        </button>
        <HomeLink className={`mt-4 inline-block ${textLink}`}>{EXPLORER.loading.exit}</HomeLink>
      </div>
    </main>
  );
}
