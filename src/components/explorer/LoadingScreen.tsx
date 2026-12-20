"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LOADING } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { useExplorerStore } from "@/stores/explorerStore";
import { TwoDOptions } from "./ExplorerFallback";

type Phase = "engine" | "assets" | "finishing" | "done";

/** Persen bar saat semua unduhan selesai (sisanya menyiapkan scene). */
const ASSETS_END = (LOADING.engineShare + LOADING.assetShare) * 100;

/** Target progress (0-100) dari status loading di store. */
function targetFor(elapsedMs: number): { value: number; phase: Phase } {
  const { engineLoaded, assetProgress, sceneReady } = useExplorerStore.getState();
  const engine = LOADING.engineShare * 100;
  if (sceneReady) return { value: 100, phase: "done" };
  if (!engineLoaded) {
    // Ukuran unduhan kode tidak diketahui, jadi maju pelan mendekati batas fase ini.
    return { value: engine * 0.95 * (1 - Math.exp(-elapsedMs / 1200)), phase: "engine" };
  }
  const value = engine + LOADING.assetShare * 100 * assetProgress;
  return { value, phase: assetProgress >= 1 ? "finishing" : "assets" };
}

/**
 * Layar loading penuh setelah tombol Masuk Kampus (F-01): progress bar,
 * keterangan tahap, tips, lalu memudar saat kampus siap.
 */
type LoadingScreenProps = {
  /** HP/tablet memakai tips kontrol sentuh. */
  touch: boolean;
};

export function LoadingScreen({ touch }: LoadingScreenProps) {
  const tips = [
    ...EXPLORER.loading.tips[touch ? "touch" : "desktop"],
    ...EXPLORER.loading.tips.general,
  ];
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<Phase>("engine");
  const [slow, setSlow] = useState(false);
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [tip, setTip] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const elapsed = performance.now() - start;
      const target = targetFor(elapsed);
      // Bar tidak pernah mundur dan bergerak halus menuju target.
      const next = Math.max(shown.current, shown.current + (target.value - shown.current) * 0.12);
      shown.current = target.phase === "done" && next > 99.5 ? 100 : next;
      setProgress(shown.current);
      // "Selamat datang" baru muncul saat bar benar-benar penuh, dan "Hampir siap"
      // baru saat bar sudah melewati tahap unduhan (bar bergerak halus, jadi bisa
      // tertinggal dari status sebenarnya bila layar sedang sibuk).
      let label: Phase =
        target.phase === "done" && shown.current < 100 ? "finishing" : target.phase;
      if (label === "finishing" && shown.current < ASSETS_END - 5) label = "assets";
      setPhase(label);
      setSlow(elapsed > LOADING.slowAfterMs && target.phase !== "done");
      setTip(Math.floor(elapsed / LOADING.tipEveryMs));
      if (shown.current >= 100 && elapsed >= LOADING.minVisibleMs) {
        setFading(true);
        fadeTimer = setTimeout(() => setHidden(true), LOADING.fadeMs);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      if (fadeTimer) clearTimeout(fadeTimer);
      // Saat keluar, kembalikan ke awal supaya animasi loading muncul lagi
      // ketika pengguna masuk kampus berikutnya.
      shown.current = 0;
      setProgress(0);
      setPhase("engine");
      setSlow(false);
      setTip(0);
      setFading(false);
      setHidden(false);
    };
  }, []);

  if (hidden) return null;

  const percent = Math.round(progress);
  const status = EXPLORER.loading[phase];

  return (
    <div
      className={`landing-bg absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-white transition-opacity motion-reduce:transition-none ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}
      style={{ transitionDuration: `${LOADING.fadeMs}ms` }}
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <p className="font-brand text-lg font-semibold tracking-[0.3em]">BINUSVERSE</p>

        <div className="w-full">
          <div
            role="progressbar"
            aria-label={EXPLORER.loading.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${percent}% · ${status}`}
            className="h-2.5 w-full overflow-hidden rounded-full bg-white/15 ring-1 ring-white/10"
          >
            <div
              className="h-full rounded-full bg-orange-500 shadow-[0_0_16px_rgba(247,148,29,0.6)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-slate-200" aria-live="polite">
              {status}
            </span>
            <span className="font-semibold tabular-nums text-orange-400">{percent}%</span>
          </div>
        </div>

        {slow ? (
          <p className="text-sm leading-6 text-amber-200">{EXPLORER.loading.slow}</p>
        ) : (
          <p className="min-h-12 text-sm leading-6 text-slate-300">
            <span className="font-semibold text-white">Tips: </span>
            {tips[tip % tips.length]}
          </p>
        )}
      </div>
      {/* Layar ini menutupi tombol Keluar di HUD: beri jalan keluar selama memuat,
          dan versi 2D bila koneksi lambat. */}
      <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-4 px-6 short:bottom-3 short:gap-2">
        {slow && <TwoDOptions />}
        <Link
          href="/"
          className="rounded-full px-4 py-2 text-sm font-semibold text-slate-200 ring-1 ring-white/25 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
        >
          <span aria-hidden>← </span>
          {EXPLORER.loading.exit}
        </Link>
      </div>
    </div>
  );
}
