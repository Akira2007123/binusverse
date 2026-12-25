"use client";

import { HomeLink } from "@/components/HomeLink";
import { useEffect, useRef, useState } from "react";
import { LOADING } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { useExplorerStore } from "@/stores/explorerStore";
import { CircularProgress } from "./CircularProgress";
import { TwoDOptions } from "./ExplorerFallback";

type Phase = "engine" | "assets" | "finishing" | "done";

/** Persen lingkaran saat semua unduhan selesai (sisanya menyiapkan scene). */
const ASSETS_END = (LOADING.engineShare + LOADING.assetShare) * 100;

const BRAND = "BINUSVERSE";
/** Mulai huruf ini (VERSE) nama berwarna oranye. */
const ORANGE_FROM = "BINUS".length;

/** Potongan BRAND dari huruf `from` sampai sebelum `to`, dengan warnanya. */
function brandPart(from: number, to: number) {
  return (
    <>
      {BRAND.slice(from, Math.min(to, ORANGE_FROM))}
      <span className="text-orange-400">{BRAND.slice(Math.max(from, ORANGE_FROM), to)}</span>
    </>
  );
}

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
 * Layar loading penuh setelah tombol Masuk Kampus (F-01): lingkaran progres,
 * keterangan tahap, nama yang diketik lalu deskripsi bergilir, dan memudar saat
 * kampus siap.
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
  /** Giliran deskripsi saat koneksi mulai dianggap lambat; null = belum lambat. */
  const [slowFrom, setSlowFrom] = useState<number | null>(null);
  const [typed, setTyped] = useState(0);
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);
  /** Giliran deskripsi yang tampil; -1 = nama masih diketik. */
  const [turn, setTurn] = useState(-1);
  const shown = useRef(0);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    let letters = 0;
    let current = -1;
    let since = start;
    let markedSlow = false;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const now = performance.now();
      const elapsed = now - start;
      const target = targetFor(elapsed);
      // Lingkaran tidak pernah mundur dan bergerak halus menuju target.
      const next = Math.max(shown.current, shown.current + (target.value - shown.current) * 0.12);
      shown.current = target.phase === "done" && next > 99.5 ? 100 : next;
      setProgress(shown.current);
      // "Selamat datang" baru muncul saat lingkaran benar-benar penuh, dan "Hampir
      // siap" baru saat tahap unduhan sudah lewat (lingkaran bergerak halus, jadi bisa
      // tertinggal dari status sebenarnya bila layar sedang sibuk).
      let label: Phase =
        target.phase === "done" && shown.current < 100 ? "finishing" : target.phase;
      if (label === "finishing" && shown.current < ASSETS_END - 5) label = "assets";
      setPhase(label);
      // Nama diketik dulu, baru deskripsi bergilir. Waktunya dihitung dari langkah
      // sebelumnya, jadi saat browser tersendat tidak ada huruf yang terlewat dan
      // tiap deskripsi tetap tampil penuh.
      const waited = now - since;
      if (letters < BRAND.length) {
        if (waited >= LOADING.typeEveryMs) {
          since = now;
          setTyped(++letters);
        }
      } else if (waited >= (current < 0 ? LOADING.tipDelayMs : LOADING.tipEveryMs)) {
        since = now;
        setTurn(++current);
        if (!markedSlow && elapsed > LOADING.slowAfterMs) {
          markedSlow = true;
          setSlowFrom(current);
        }
      }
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
      setSlowFrom(null);
      setTyped(0);
      setTurn(-1);
      setFading(false);
      setHidden(false);
    };
  }, []);

  if (hidden) return null;

  const status = EXPLORER.loading[phase];
  // Saat lambat, pesan lambat mendapat giliran pertama lalu ikut bergilir dengan tips.
  const slow = slowFrom !== null && phase !== "done";
  const slowTurn = slow && (turn - slowFrom) % (tips.length + 1) === 0;

  return (
    <div
      className={`landing-bg absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-white transition-opacity short:pb-16 motion-reduce:transition-none ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}
      style={{ transitionDuration: `${LOADING.fadeMs}ms` }}
    >
      {/* HP miring (layar pendek): lingkaran di kiri, teks di kanan. */}
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center short:grid short:max-w-lg short:grid-cols-[auto_1fr] short:gap-x-6 short:gap-y-1.5 short:text-left">
        <p className="font-brand text-lg font-semibold tracking-[0.3em] short:col-start-2 short:text-sm">
          <span className="sr-only">{BRAND}</span>
          {/* Huruf yang belum diketik tetap memakan tempat, jadi tulisan tidak bergeser. */}
          <span aria-hidden>
            {brandPart(0, typed)}
            {turn < 0 && (
              <span className="relative motion-reduce:hidden">
                <span className="absolute inset-y-0 -left-[0.15em] w-0.5 bg-orange-400" />
              </span>
            )}
            <span className="invisible motion-reduce:visible">
              {brandPart(typed, BRAND.length)}
            </span>
          </span>
        </p>
        <CircularProgress
          value={progress}
          label={EXPLORER.loading.label}
          status={status}
          busy={phase !== "done"}
          className="h-44 w-44 short:col-start-1 short:row-span-3 short:row-start-1 short:h-28 short:w-28"
        />
        <p className="font-semibold short:col-start-2" aria-live="polite">
          {status}
        </p>
        {/* key: tiap deskripsi baru memudar masuk. */}
        <p
          key={turn}
          className={`min-h-12 text-sm leading-6 text-balance transition-opacity duration-500 short:col-start-2 starting:opacity-0 motion-reduce:transition-none ${turn < 0 ? "opacity-0 motion-reduce:opacity-100" : ""} ${slowTurn ? "text-amber-200" : "text-slate-300"}`}
        >
          {slowTurn ? (
            EXPLORER.loading.slow
          ) : (
            <>
              <span className="font-semibold text-white">Tips: </span>
              {tips[Math.max(turn, 0) % tips.length]}
            </>
          )}
        </p>
      </div>
      {/* Layar ini menutupi tombol Keluar di HUD: beri jalan keluar selama memuat,
          dan versi 2D bila koneksi lambat. */}
      <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-4 px-6 short:bottom-3 short:gap-2">
        {slow && <TwoDOptions />}
        <div className="flex flex-col items-center gap-3 short:flex-row">
          <HomeLink className="rounded-full px-4 py-2 text-sm font-semibold text-slate-200 ring-1 ring-white/25 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300">
            <span aria-hidden>← </span>
            {EXPLORER.loading.exit}
          </HomeLink>
          <p className="text-xs text-slate-300">{EXPLORER.independent}</p>
        </div>
      </div>
    </div>
  );
}
