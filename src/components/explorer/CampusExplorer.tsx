"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { HomeLink } from "@/components/HomeLink";
import { EXPLORER } from "@/content/explorer";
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
import { NewReplies } from "@/components/phone/NewReplies";
import { PHONE } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import { TeleportButton, TeleportMenu } from "./TeleportMenu";
import { ExplorerFallback } from "./ExplorerFallback";
import { GuideButton, GuidePanel } from "@/components/guide/GuidePanel";

/** Pilihan "Tetap buka kampus 3D" di perangkat tanpa kartu grafis, berlaku selama tab terbuka. */
const FORCE_KEY = "bv-paksa-3d";
/** Dibaca hanya di browser, setelah deteksi perangkat (bukan saat hydration). */
function softwareAllowed(): boolean {
  try {
    // ?paksa3d=1 untuk skrip tangkapan layar yang memakai SwiftShader.
    if (new URLSearchParams(window.location.search).get("paksa3d") === "1") return true;
    return sessionStorage.getItem(FORCE_KEY) === "1";
  } catch {
    return false;
  }
}

// Three.js membaca window saat diimpor, jadi kanvas dimuat hanya di browser.
let forgetModel = () => {};
const CampusScene = dynamic(
  () =>
    import("@/scene/CampusScene").then((scene) => {
      forgetModel = scene.forgetModel;
      return scene;
    }),
  { ssr: false },
);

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
  const retryScene = () => {
    forgetModel();
    reloadScene();
  };
  // Hanya HP yang wajib landscape; tablet boleh portrait.
  const mustRotate = env?.device === "mobile" && portrait;
  // WebGL tanpa kartu grafis: tanya dulu sebelum memuat kampus yang akan
  // sangat patah-patah. Pengguna boleh tetap membukanya.
  const [forced, setForced] = useState(false);
  const blockedSoftware = Boolean(env?.webgl2 && env.software && !forced && !softwareAllowed());
  const run3d = Boolean(env?.webgl2) && !blockedSoftware;

  // Mulai dari 0 lagi setiap kali halaman ini dibuka.
  useEffect(() => resetLoading, [resetLoading]);
  // Sentuhan pertama di sini hanya menyalakan kontrol sentuh, kualitas tetap.
  useEffect(() => holdDeviceKind(), []);
  // HP tertutup lagi saat keluar dari /explore.
  useEffect(() => () => setPhoneOpen(false), [setPhoneOpen]);

  return (
    <main className="fixed inset-0 touch-none overflow-hidden overscroll-none bg-[#003a6b] text-white select-none">
      <div className="absolute inset-0">
        {!env ? null : run3d ? (
          <SceneErrorBoundary onRetry={retryScene}>
            <CampusScene
              key={`${attempt}-${qualityChoice}-${quality}`}
              quality={quality}
              adaptive={qualityChoice === "auto"}
              touch={env.touch}
              onContextLost={reloadScene}
            />
          </SceneErrorBoundary>
        ) : blockedSoftware ? (
          <ExplorerFallback
            title={EXPLORER.fallback.softwareTitle}
            body={EXPLORER.fallback.softwareBody}
            tip={EXPLORER.fallback.softwareTip}
            onForce={() => {
              try {
                sessionStorage.setItem(FORCE_KEY, "1");
              } catch {
                // Penyimpanan diblokir: pilihan berlaku sampai halaman ditutup.
              }
              setForced(true);
            }}
          />
        ) : (
          <ExplorerFallback
            title={EXPLORER.fallback.unsupportedTitle}
            body={EXPLORER.fallback.unsupportedBody}
          />
        )}
      </div>

      {/* UI kontrol */}
      {run3d && env && (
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

      {(!env || run3d) && (
        <LoadingScreen key={`${attempt}-${qualityChoice}-${quality}`} touch={env?.touch ?? false} />
      )}

      {mustRotate && <RotateDeviceNotice />}

      {/* Sebelum HUD, supaya menu kualitas terbuka di atasnya. */}
      {run3d && sceneReady && (
        <p className="pointer-events-none absolute inset-x-0 top-28 flex justify-center px-4 short:hidden 2xl:top-5">
          <span className="rounded-full bg-[#003a6b]/80 px-3 py-1 text-center text-xs leading-5 text-slate-100 ring-1 ring-white/15">
            {EXPLORER.placeholderNote}
          </span>
        </p>
      )}

      {/* HUD atas: tombol keluar, HP, Teleport, judul, zona aktif */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <HomeLink className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 px-4 py-2 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300">
            <span aria-hidden>←</span>
            {EXPLORER.back}
            {/* Nama akses diawali teks yang terlihat (WCAG 2.5.3). */}
            <span className="sr-only"> {EXPLORER.backHint}</span>
          </HomeLink>
          {run3d && sceneReady && (
            <button
              type="button"
              aria-expanded={phoneOpen}
              onClick={(e) => {
                setPhoneOpen(true);
                e.currentTarget.blur();
              }}
              className="pointer-events-auto relative inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 py-2 pr-2.5 pl-3 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
            >
              <PhoneIcon className="h-4 w-4 text-orange-300" />
              {PHONE.button}
              <span className="sr-only">, {PHONE.open}</span>
              <NewReplies className="-top-1.5 -right-1" />
              {!env?.touch && (
                <kbd
                  aria-hidden
                  className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-white/25 border-b-2 bg-white/10 px-1 font-sans text-[10px] font-semibold"
                >
                  {PHONE.shortcut}
                </kbd>
              )}
            </button>
          )}
          {run3d && sceneReady && env && <TeleportButton touch={env.touch} />}
          {env && <GuideButton variant="hud" />}
        </div>

        <div className="rounded-2xl bg-[#003a6b]/85 px-4 py-2 text-right shadow-lg ring-1 ring-white/15 backdrop-blur">
          <p className="font-brand text-xs font-semibold tracking-[0.25em] text-orange-400">
            {EXPLORER.title.toUpperCase()}
          </p>
          <p className="text-sm font-semibold" aria-live="polite">
            <span className="sr-only">{EXPLORER.zoneLabel}: </span>
            {zoneName}
          </p>
          <p className="text-xs text-slate-200">{EXPLORER.independent}</p>
          {env && <QualityMenu choice={qualityChoice} active={quality} />}
        </div>
      </div>

      {run3d && env && <TeleportMenu touch={env.touch} />}
      {run3d && env && <InGamePhone touch={env.touch} />}
      <GuidePanel inGame />
    </main>
  );
}
