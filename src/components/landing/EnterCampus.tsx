"use client";

import Link from "next/link";
import { LANDING } from "@/content/landing";
import { useClientEnvironment } from "@/hooks/useClientEnvironment";

/**
 * Gaya tombol utama, dipakai juga oleh tombol lain di landing. Oranye 600
 * (bukan 500) supaya teks putih lebih kontras: 3,6:1 dibanding 2,8:1.
 */
export const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 font-semibold text-white shadow-[0_0_40px_rgba(247,148,29,0.35)] transition hover:bg-orange-700 motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300 active:scale-95";

const SIZES = {
  small: "px-4 py-2 text-sm",
  large: "px-8 py-4 text-lg ring-4 ring-orange-400/25",
  xl: "w-full px-10 py-5 text-xl ring-4 ring-orange-300/40 lp-sm:w-auto lp-desk:shrink-0",
} as const;

type EnterCampusProps = {
  /** "small" untuk header. */
  size?: "large" | "small" | "xl";
};

export function EnterCampus({ size = "large" }: EnterCampusProps) {
  const env = useClientEnvironment();

  if (env && !env.webgl2) {
    if (size === "small") return null;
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
    <Link href="/explore" className={`${PRIMARY_BUTTON} ${SIZES[size]}`}>
      {LANDING.cta}
      <span aria-hidden>→</span>
    </Link>
  );
}
