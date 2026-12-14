"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { EXPLORER } from "@/content/explorer";
import { LANDING } from "@/content/landing";
import { ZONES } from "@/content/zones";
import { holdDeviceKind, useClientEnvironment } from "@/hooks/useClientEnvironment";
import { storedQualityChoice, useExplorerStore } from "@/stores/explorerStore";
import type { QualityLevel } from "@/config/experience";
import { QualityMenu } from "./QualityMenu";
import { LoadingScreen } from "./LoadingScreen";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import { RotateDeviceNotice } from "./RotateDeviceNotice";
import { useIsPortrait } from "@/hooks/useIsPortrait";
import { DesktopControlsHint } from "@/components/controls/DesktopControlsHint";
import { TouchControls } from "@/components/controls/TouchControls";
import { InGamePhone } from "@/components/phone/InGamePhone";
import { PhoneIcon } from "@/components/phone/icons";
import { PHONE } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import { TeleportButton, TeleportMenu } from "./TeleportMenu";

// Three.js membaca window saat diimpor, jadi kanvas dimuat hanya di browser.
const CampusScene = dynamic(() => import("@/scene/CampusScene"), {
  ssr: false,
});

export function CampusExplorer() {
  const env = useClientEnvironment();
  const currentZone = useExplorerStore((s) => s.currentZone);
  const currentArea = useExplorerStore((s) => s.currentArea);
  const zoneName =
    (ZONES.find((z) => z.id === currentZone)?.name ?? "") +
    (currentArea ? ` · ${currentArea}` : "");
  const pickedQuality = useExplorerStore((s) => s.qualityChoice);
  // Pilihan tersimpan dibaca hanya setelah env ada (sisi klien), aman untuk hydration.
  const qualityChoice = pickedQuality ?? (env ? storedQualityChoice() : "auto");
  // Laptop/PC menurut GPU (grafis bawaan prosesor = Medium), tablet Medium, HP Low.
  const autoQuality: QualityLevel =
    env?.device === "desktop" ? env.desktopQuality : env?.device === "tablet" ? "medium" : "low";
  const quality = qualityChoice === "auto" ? autoQuality : qualityChoice;
  const resetLoading = useExplorerStore((s) => s.resetLoading);
  const sceneReady = useExplorerStore((s) => s.sceneReady);
  const phoneOpen = usePhoneStore((s) => s.open);
  const setPhoneOpen = usePhoneStore((s) => s.setOpen);
  const portrait = useIsPortrait();
  // Naik setiap kali scene dimuat ulang (Coba lagi atau WebGL context lost).
  const [attempt, setAttempt] = useState(0);
  const reloadScene = () => {
    resetLoading();
    setAttempt((n) => n + 1);
  };
  // Hanya HP yang wajib landscape; tablet boleh portrait.
  const mustRotate = env?.device === "mobile" && portrait;

  // Mulai dari 0 lagi setiap kali halaman ini dibuka.
  useEffect(() => resetLoading, [resetLoading]);
  // Sentuhan pertama di sini hanya menyalakan kontrol sentuh, kualitas tetap.
  useEffect(() => holdDeviceKind(), []);
  // HP tertutup lagi saat keluar dari /explore.
  useEffect(() => () => setPhoneOpen(false), [setPhoneOpen]);

  return (
    <main className="fixed inset-0 touch-none overflow-hidden overscroll-none bg-[#003a6b] text-white select-none">
      <div className="absolute inset-0">
        {!env ? null : env.webgl2 ? (
          <SceneErrorBoundary onRetry={reloadScene}>
            <CampusScene
              key={`${attempt}-${qualityChoice}-${quality}`}
              quality={quality}
              adaptive={qualityChoice === "auto"}
              touch={env.touch}
              onContextLost={reloadScene}
            />
          </SceneErrorBoundary>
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

      {/* UI kontrol (gerak sungguhan menyusul di Week 3) */}
      {env?.webgl2 && (
        <div className="pointer-events-none absolute inset-0">
          {env.touch ? <TouchControls /> : <DesktopControlsHint />}
          {!env.touch && (
            <span
              aria-hidden
              className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgba(0,58,107,0.6)]"
            />
          )}
        </div>
      )}

      {(!env || env.webgl2) && (
        <LoadingScreen key={`${attempt}-${qualityChoice}-${quality}`} touch={env?.touch ?? false} />
      )}

      {mustRotate && <RotateDeviceNotice />}

      {/* HUD atas: tombol keluar, HP, Teleport, judul, zona aktif */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            aria-label={EXPLORER.backLabel}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 px-4 py-2 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
          >
            <span aria-hidden>←</span>
            {EXPLORER.back}
          </Link>
          {env?.webgl2 && sceneReady && (
            <button
              type="button"
              aria-label={PHONE.open}
              aria-expanded={phoneOpen}
              onClick={(e) => {
                setPhoneOpen(true);
                e.currentTarget.blur();
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 py-2 pr-2.5 pl-3 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
            >
              <PhoneIcon className="h-4 w-4 text-orange-300" />
              {PHONE.button}
              {!env.touch && (
                <kbd className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-white/25 border-b-2 bg-white/10 px-1 font-sans text-[10px] font-semibold">
                  {PHONE.shortcut}
                </kbd>
              )}
            </button>
          )}
          {env?.webgl2 && sceneReady && <TeleportButton touch={env.touch} />}
        </div>

        <div className="rounded-2xl bg-[#003a6b]/85 px-4 py-2 text-right shadow-lg ring-1 ring-white/15 backdrop-blur">
          <p className="font-brand text-xs font-semibold tracking-[0.25em] text-orange-400">
            {EXPLORER.title.toUpperCase()}
          </p>
          <p className="text-sm font-semibold" aria-live="polite">
            <span className="sr-only">{EXPLORER.zoneLabel}: </span>
            {zoneName}
          </p>
          {env && <QualityMenu choice={qualityChoice} active={quality} />}
        </div>
      </div>

      <p className="pointer-events-none absolute inset-x-0 top-24 text-center text-xs text-slate-700 lg:top-6 short:hidden">
        {EXPLORER.placeholderNote}
      </p>

      {env?.webgl2 && <TeleportMenu touch={env.touch} />}
      {env?.webgl2 && <InGamePhone touch={env.touch} />}
    </main>
  );
}
