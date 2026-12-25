"use client";

import { useEffect, useRef, useState } from "react";
import { PinIcon } from "@/components/phone/icons";
import { TELEPORT } from "@/content/teleport";
import { useExplorerStore } from "@/stores/explorerStore";
import { useGuideStore } from "@/stores/guideStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useTeleportStore } from "@/stores/teleportStore";

const ALL_SPOTS: readonly { id: string; name: string }[] = TELEPORT.groups.flatMap(
  (g): readonly { id: string; name: string }[] => g.spots,
);

const hudButton =
  "pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 py-2 pr-2.5 pl-3 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300";

/** Tombol Teleport di HUD atas, di sebelah tombol HP. */
export function TeleportButton({ touch }: { touch: boolean }) {
  const open = useTeleportStore((s) => s.menuOpen);
  const setOpen = useTeleportStore((s) => s.setMenuOpen);
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={(e) => {
        setOpen(true);
        e.currentTarget.blur();
      }}
      className={hudButton}
    >
      <PinIcon className="h-4 w-4 text-orange-300" />
      {TELEPORT.button}
      <span className="sr-only">, {TELEPORT.open}</span>
      {!touch && (
        <kbd
          aria-hidden
          className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded border border-white/25 border-b-2 bg-white/10 px-1 font-sans text-[10px] font-semibold"
        >
          {TELEPORT.shortcut}
        </kbd>
      )}
    </button>
  );
}

/**
 * Menu Teleport (tombol Teleport atau T): daftar ruangan kampus, sekali klik
 * pemain pindah ke ruangan itu. Selama menu terbuka pemain diam dan mouse
 * dilepas; setelah memilih, mouse dikunci lagi bila tadinya terkunci.
 */
export function TeleportMenu({ touch }: { touch: boolean }) {
  const open = useTeleportStore((s) => s.menuOpen);
  const setOpen = useTeleportStore((s) => s.setMenuOpen);
  const teleport = useTeleportStore((s) => s.teleport);
  const request = useTeleportStore((s) => s.request);
  const dialog = useRef<HTMLDivElement>(null);
  const wasLocked = useRef(false);
  // Teleport dari kunjungan sebelumnya tidak memunculkan kilasan lagi.
  const [firstSeq] = useState(() => useTeleportStore.getState().request?.seq ?? 0);
  const arrived = request && request.seq > firstSeq ? request : null;
  const arrivedName = arrived ? ALL_SPOTS.find((s) => s.id === arrived.id)?.name : null;

  // Buka/tutup: lepas atau kunci lagi mouse, pindahkan fokus.
  useEffect(() => {
    if (open) {
      wasLocked.current = document.pointerLockElement instanceof HTMLCanvasElement;
      if (document.pointerLockElement) document.exitPointerLock();
      dialog.current?.focus({ preventScroll: true });
      return;
    }
    if (
      document.activeElement instanceof HTMLElement &&
      dialog.current?.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }
    if (wasLocked.current) {
      wasLocked.current = false;
      // Ditutup oleh HP yang baru dibuka: isinya diklik dengan mouse, jadi jangan dikunci.
      if (usePhoneStore.getState().open) return;
      // Bisa ditolak browser (misalnya setelah Esc); pemain tinggal klik layar.
      document
        .querySelector("canvas")
        ?.requestPointerLock()
        ?.catch?.(() => {});
    }
  }, [open]);

  // T membuka/menutup menu, Esc menutup. HP yang dibuka menutup menu ini.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const state = useTeleportStore.getState();
      if (e.code === "KeyT") {
        if (usePhoneStore.getState().open || useGuideStore.getState().open) return;
        if (!state.menuOpen && !useExplorerStore.getState().sceneReady) return;
        e.preventDefault();
        state.toggleMenu();
      } else if (e.code === "Escape" && state.menuOpen) {
        e.preventDefault();
        state.setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    const unsub = usePhoneStore.subscribe((s, prev) => {
      if (s.open && !prev.open) useTeleportStore.getState().setMenuOpen(false);
    });
    return () => {
      window.removeEventListener("keydown", onKey);
      unsub();
      useTeleportStore.getState().setMenuOpen(false);
    };
  }, []);

  return (
    <>
      {arrived && (
        <div
          key={arrived.seq}
          aria-hidden
          className="teleport-flash pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#00152b]"
        >
          <span className="flex items-center gap-2 rounded-full bg-[#003a6b]/90 px-5 py-2.5 text-base font-semibold text-white ring-1 ring-white/20">
            <PinIcon className="h-5 w-5 text-orange-300" />
            {arrivedName}
          </span>
        </div>
      )}

      <div
        className={`absolute inset-0 z-10 ${open ? "" : "pointer-events-none"}`}
        inert={!open}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label={TELEPORT.close}
          onClick={() => setOpen(false)}
          className={`absolute inset-0 cursor-default bg-[#00152b]/55 transition-opacity duration-200 motion-reduce:transition-none ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />

        <div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label={TELEPORT.dialogLabel}
          tabIndex={-1}
          className={`absolute top-1/2 left-1/2 max-h-[calc(100dvh-1.5rem)] w-[min(52rem,calc(100vw-1.5rem))] -translate-x-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-[#003a6b]/95 p-4 text-white shadow-[0_30px_80px_-10px_rgba(0,0,0,0.65)] ring-1 ring-white/15 outline-none transition duration-200 motion-reduce:transition-none sm:p-5 short:p-3 ${
            open ? "-translate-y-1/2 opacity-100" : "-translate-y-[46%] opacity-0"
          }`}
        >
          <div className="mb-3 flex items-start justify-between gap-3 short:mb-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold short:text-base">
                <PinIcon className="h-5 w-5 text-orange-300" />
                {TELEPORT.title}
              </h2>
              <p className="mt-0.5 text-sm text-slate-300 short:hidden">{TELEPORT.subtitle}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!touch && (
                <span className="hidden text-xs text-slate-300 sm:inline">
                  {TELEPORT.closeHint}
                </span>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/15 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-orange-300"
              >
                <span aria-hidden>✕</span>
                {TELEPORT.close}
              </button>
            </div>
          </div>

          {TELEPORT.groups.map((group) => (
            <section key={group.name} className="mt-3 first-of-type:mt-0 short:mt-2">
              <h3 className="mb-1.5 text-[11px] font-semibold tracking-[0.2em] text-orange-300 uppercase">
                {group.name}
              </h3>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 short:grid-cols-4 short:gap-1.5">
                {group.spots.map((spot) => (
                  <li key={spot.id}>
                    <button
                      type="button"
                      onClick={() => teleport(spot.id)}
                      className="flex h-full w-full flex-col items-start rounded-xl bg-white/[0.06] px-3 py-2.5 text-left ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:ring-orange-300/70 focus-visible:outline-2 focus-visible:outline-orange-300 active:scale-[0.98] short:px-2.5 short:py-1.5"
                    >
                      <span className="text-sm leading-5 font-semibold">{spot.name}</span>
                      <span className="mt-0.5 text-xs leading-4 text-slate-300">{spot.desc}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
