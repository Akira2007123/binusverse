"use client";

import { useEffect, useRef, useState } from "react";
import { PHONE } from "@/content/phone";
import { SUPPORT } from "@/content/support";
import { useExplorerStore } from "@/stores/explorerStore";
import { useGuideStore } from "@/stores/guideStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useSupportStore } from "@/stores/supportStore";
import { MayaApp } from "./maya/MayaApp";
import { MayaAppIcon, StatusIcons } from "./icons";
import { NewReplies } from "./NewReplies";

/** Jam sekarang, diperbarui tiap 20 detik selama HP terbuka. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

const time = (d: Date) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

function HomeScreen({ now }: { now: Date }) {
  const openApp = usePhoneStore((s) => s.openApp);
  const unread = useSupportStore((s) => s.chat?.unread ?? 0);
  return (
    <div className="phone-wallpaper flex h-full flex-col items-center px-5 pt-14 pb-8 text-white short:pt-10">
      <p className="text-5xl font-extralight tracking-tight tabular-nums short:text-4xl">
        {time(now)}
      </p>
      <p className="mt-1 text-xs font-medium text-sky-100/90">
        {now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}
      </p>

      <div className="mt-10 mb-auto grid w-full max-w-xs grid-cols-4 justify-items-center gap-3 short:mt-5">
        <button
          type="button"
          onClick={openApp}
          aria-label={PHONE.app.openLabel + (unread ? `, ${SUPPORT.unread(unread)}` : "")}
          className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
        >
          <span className="relative rounded-[1.15rem] shadow-lg ring-white/70 transition group-hover:scale-105 group-focus-visible:ring-2 group-active:scale-95">
            <MayaAppIcon className="h-14 w-14" />
            <NewReplies className="-top-1.5 -right-1.5" />
          </span>
          <span className="text-[11px] font-semibold drop-shadow">{PHONE.app.name}</span>
        </button>
      </div>

      <p className="rounded-full bg-black/25 px-3 py-1 text-[10px] text-sky-100/90">
        {PHONE.onlyApp}
      </p>
    </div>
  );
}

/**
 * HP di dalam game (tombol HP di HUD atau tombol P). Isinya satu aplikasi:
 * portal mahasiswa simulasi. Selama terbuka pemain diam dan mouse dilepas.
 */
export function InGamePhone({ touch }: { touch: boolean }) {
  const open = usePhoneStore((s) => s.open);
  const screen = usePhoneStore((s) => s.screen);
  // Status bar gelap di atas layar putih (Settings), dan di HP miring di atas menu kiri.
  const darkStatus = usePhoneStore(
    (s) => s.screen === "maya" && !s.classroom && !s.support && s.tab === "settings",
  );
  const chatting = usePhoneStore((s) => s.screen === "maya" && s.support);
  const railStatus = usePhoneStore((s) => s.screen === "maya" && !s.classroom && !s.support);
  const setOpen = usePhoneStore((s) => s.setOpen);
  const goHome = usePhoneStore((s) => s.goHome);
  const now = useNow(open);
  const dialog = useRef<HTMLDivElement>(null);
  /** Mouse terkunci di kanvas sebelum HP dibuka: kunci lagi setelah ditutup. */
  const wasLocked = useRef(false);

  // Buka/tutup: lepas atau kunci lagi mouse, pindahkan fokus.
  useEffect(() => {
    if (open) {
      wasLocked.current = document.pointerLockElement instanceof HTMLCanvasElement;
      if (document.pointerLockElement) document.exitPointerLock();
      // Kotak chat Support sudah mengambil fokusnya sendiri.
      if (!dialog.current?.contains(document.activeElement)) {
        dialog.current?.focus({ preventScroll: true });
      }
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
      const canvas = document.querySelector("canvas");
      // Bisa ditolak browser (misalnya setelah Esc); pemain tinggal klik layar.
      canvas?.requestPointerLock()?.catch?.(() => {});
    }
  }, [open]);

  // Balasan Support dicek saat kampus dibuka dan setiap kali HP dibuka atau ditutup.
  const loadSupport = useSupportStore((s) => s.load);
  const resetSupport = useSupportStore((s) => s.reset);
  useEffect(() => void loadSupport(), [open, loadSupport]);
  useEffect(() => resetSupport, [resetSupport]);

  // P membuka/menutup HP, Esc menutup.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const state = usePhoneStore.getState();
      if (e.code === "KeyP") {
        // Di chat Support huruf P bagian dari tulisan, juga kalau kotaknya sedang tidak aktif.
        if (state.open && state.screen === "maya" && state.support) return;
        if (!state.open && !useExplorerStore.getState().sceneReady) return;
        if (useGuideStore.getState().open) return;
        e.preventDefault();
        state.toggle();
      } else if (e.code === "Escape" && state.open) {
        e.preventDefault();
        state.setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`absolute inset-0 z-10 ${open ? "" : "pointer-events-none"}`}
      inert={!open}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={PHONE.close}
        onClick={() => setOpen(false)}
        className={`absolute inset-0 cursor-default bg-[#00152b]/45 transition-opacity duration-300 motion-reduce:transition-none ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={PHONE.dialogLabel}
        tabIndex={-1}
        className={`phone-frame ${open ? "phone-frame-open" : ""} rounded-[2.4rem] bg-[#0d1117] p-[9px] shadow-[0_30px_80px_-10px_rgba(0,0,0,0.65)] ring-1 ring-white/15 outline-none`}
      >
        {/* Tombol samping (hiasan) */}
        <span
          aria-hidden
          className="absolute top-24 -right-[3px] h-14 w-[3px] rounded-r bg-[#2b3442]"
        />
        <span
          aria-hidden
          className="absolute top-20 -left-[3px] h-9 w-[3px] rounded-l bg-[#2b3442]"
        />
        <span
          aria-hidden
          className="absolute top-32 -left-[3px] h-9 w-[3px] rounded-l bg-[#2b3442]"
        />

        <div className="relative h-full overflow-hidden rounded-[1.9rem] bg-black">
          {/* Status bar */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex h-8 items-center justify-between px-6 pt-1 text-[11px] font-semibold ${darkStatus ? "text-slate-800" : "text-white"}`}
          >
            <span className={`tabular-nums ${railStatus ? "short:text-slate-700" : ""}`}>
              {time(now)}
            </span>
            <span
              aria-hidden
              className="absolute top-2 left-1/2 h-[18px] w-[18px] -translate-x-1/2 rounded-full bg-black ring-2 ring-white/5 short:hidden"
            />
            <span className="flex items-center gap-1.5">
              <span className="text-[9px] font-medium opacity-80">{PHONE.carrier}</span>
              <StatusIcons />
            </span>
          </div>

          {screen === "home" ? <HomeScreen now={now} /> : <MayaApp now={now} />}

          {/* Garis home: kembali ke layar utama */}
          <button
            type="button"
            onClick={goHome}
            aria-label={PHONE.homeLabel}
            className="absolute inset-x-0 bottom-0 z-10 flex h-5 items-center justify-center"
          >
            <span
              className={`h-1 w-28 rounded-full ${screen === "maya" ? "bg-slate-900/80" : "bg-white/85"}`}
            />
          </button>
        </div>
      </div>

      {/* Tombol tutup di luar HP */}
      <div className={`phone-close ${open ? "phone-close-open" : ""}`}>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#003a6b]/90 px-4 py-2 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
        >
          <span aria-hidden>✕</span>
          {PHONE.close}
        </button>
        {!touch && (
          <span className="text-xs text-slate-200 drop-shadow">
            {chatting ? SUPPORT.closeHint : PHONE.closeHint}
          </span>
        )}
      </div>
    </div>
  );
}
