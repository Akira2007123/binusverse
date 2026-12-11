"use client";

import Link from "next/link";
import { LANDING } from "@/content/landing";
import { useClientEnvironment } from "@/hooks/useClientEnvironment";

export function EnterCampus() {
  const env = useClientEnvironment();

  if (env && !env.webgl2) {
    return (
      <p
        role="alert"
        className="max-w-xl rounded-xl bg-amber-400/10 p-4 text-sm leading-6 text-amber-200 ring-1 ring-amber-300/30"
      >
        {LANDING.unsupported}
      </p>
    );
  }

  return (
    <div className="flex flex-col items-start">
      <Link
        href="/explore"
        className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-7 py-3.5 text-base font-semibold text-white shadow-[0_0_40px_rgba(247,148,29,0.4)] transition hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300"
      >
        {LANDING.cta}
        <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
