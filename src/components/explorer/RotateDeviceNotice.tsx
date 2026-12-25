"use client";

import { HomeLink } from "@/components/HomeLink";
import { EXPLORER } from "@/content/explorer";

/**
 * Peringatan di HP posisi portrait: Campus Explorer di HP wajib landscape.
 * Menutupi seluruh layar sampai HP diputar.
 */
export function RotateDeviceNotice() {
  const r = EXPLORER.rotate;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="rotate-title"
      aria-describedby="rotate-body"
      className="landing-bg absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 px-8 text-center text-white"
    >
      <div aria-hidden className="relative h-28 w-28">
        <div className="rotate-hint absolute top-1/2 left-1/2 h-24 w-14 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-4 border-white bg-white/10">
          <span className="absolute top-1.5 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-white/70" />
        </div>
        <span className="absolute -top-1 -right-1 text-3xl text-orange-400">↻</span>
      </div>
      <div className="flex max-w-xs flex-col gap-3">
        <h2 id="rotate-title" className="text-xl font-bold">
          {r.title}
        </h2>
        <p id="rotate-body" className="text-sm leading-6 text-slate-200">
          {r.body}
        </p>
        <p className="text-xs leading-5 text-slate-300">{r.hint}</p>
      </div>
      <HomeLink className="rounded-full px-5 py-2 text-sm font-semibold text-slate-200 ring-1 ring-white/30 transition hover:bg-white/10">
        ← {EXPLORER.back}
      </HomeLink>
      <p className="text-xs text-slate-300">{EXPLORER.independent}</p>
    </div>
  );
}
