"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import Link from "next/link";
import { EXPLORER } from "@/content/explorer";
import { LANDING } from "@/content/landing";
import { ZONES } from "@/content/zones";
import { useClientEnvironment } from "@/hooks/useClientEnvironment";
import { useExplorerStore } from "@/stores/explorerStore";
import { LoadingScreen } from "./LoadingScreen";

// Three.js membaca window saat diimpor, jadi kanvas dimuat hanya di browser.
const CampusScene = dynamic(() => import("@/scene/CampusScene"), {
  ssr: false,
});

export function CampusExplorer() {
  const env = useClientEnvironment();
  const currentZone = useExplorerStore((s) => s.currentZone);
  const zoneName = ZONES.find((z) => z.id === currentZone)?.name ?? "";
  const quality = env?.device === "desktop" ? "high" : "low";
  const resetLoading = useExplorerStore((s) => s.resetLoading);

  // Mulai dari 0 lagi setiap kali halaman ini dibuka.
  useEffect(() => resetLoading, [resetLoading]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#003a6b] text-white">
      <div className="absolute inset-0">
        {!env ? null : env.webgl2 ? (
          <CampusScene quality={quality} />
        ) : (
          <div className="flex h-full items-center justify-center p-6">
            <p
              role="alert"
              className="max-w-md rounded-xl bg-amber-400/10 p-4 text-sm leading-6 text-amber-200 ring-1 ring-amber-300/30"
            >
              {LANDING.unsupported}
            </p>
          </div>
        )}
      </div>

      {(!env || env.webgl2) && <LoadingScreen />}

      {/* HUD atas: tombol keluar, judul, zona aktif */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <Link
          href="/"
          aria-label={EXPLORER.backLabel}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 px-4 py-2 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
        >
          <span aria-hidden>←</span>
          {EXPLORER.back}
        </Link>

        <div className="rounded-2xl bg-[#003a6b]/85 px-4 py-2 text-right shadow-lg ring-1 ring-white/15 backdrop-blur">
          <p className="font-brand text-xs font-semibold tracking-[0.25em] text-orange-400">
            {EXPLORER.title.toUpperCase()}
          </p>
          <p className="text-sm font-semibold" aria-live="polite">
            <span className="sr-only">{EXPLORER.zoneLabel}: </span>
            {zoneName}
          </p>
          {env && (
            <p className="text-[11px] text-slate-300">{EXPLORER.quality[quality]}</p>
          )}
        </div>
      </div>

      <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-slate-700">
        {EXPLORER.placeholderNote}
      </p>
    </main>
  );
}
