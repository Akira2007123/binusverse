"use client";

import { useRef, useState, type PointerEvent } from "react";
import { useInputStore } from "@/stores/inputStore";
import { useTourStore } from "@/stores/tourStore";
import { EXPLORER } from "@/content/explorer";
import { JumpIcon } from "@/components/phone/icons";
import { VirtualJoystick } from "./VirtualJoystick";

/**
 * Kontrol sentuh HP dan tablet (F-04): joystick kiri bawah, area geser di
 * separuh kanan layar untuk melihat sekeliling, tombol Lompat di pojok kanan
 * bawah dan tombol Lari di sebelah kirinya. Petunjuk hilang setelah area
 * geser pertama kali disentuh.
 */
export function TouchControls() {
  const [touched, setTouched] = useState(false);
  /** Kartu narasi tur lebih tinggi dan akan menimpa petunjuk geser. */
  const narrating = useTourStore((s) => s.phase === "stop" || s.phase === "done");
  const addLook = useInputStore((s) => s.addLook);
  const run = useInputStore((s) => s.run);
  const toggleRun = useInputStore((s) => s.toggleRun);
  const queueJump = useInputStore((s) => s.queueJump);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    setTouched(true);
    if (drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    addLook(e.clientX - d.x, e.clientY - d.y);
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };
  return (
    <>
      <div
        aria-hidden
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="pointer-events-auto absolute right-0 bottom-0 top-24 w-1/2 touch-none"
      >
        {/* Di atas kartu ucapan Ariya (AriyaPrompt), yang juga di kanan bawah. */}
        {!touched && !narrating && (
          <div className="absolute inset-x-4 bottom-80 flex flex-col items-center gap-2 text-center short:bottom-[11.75rem]">
            <span className="flex short:hidden h-12 w-12 items-center justify-center rounded-full bg-[#003a6b]/60 text-xl text-white ring-1 ring-white/25">
              ⇆
            </span>
            <span className="rounded-xl bg-[#003a6b]/70 px-3 py-1.5 text-xs leading-5 text-slate-100">
              {EXPLORER.controls.lookHint}
            </span>
          </div>
        )}
      </div>
      <VirtualJoystick />
      {/* Tombol lompat di pojok kanan bawah: langsung saat jari menyentuh. */}
      <button
        type="button"
        aria-label={EXPLORER.controls.jumpLabel}
        onPointerDown={(e) => {
          e.preventDefault();
          queueJump();
        }}
        onClick={(e) => {
          // Klik dari keyboard/pembaca layar (tanpa sentuhan).
          if (e.detail === 0) queueJump();
        }}
        className="pointer-events-auto absolute right-5 bottom-5 flex h-[4.5rem] w-[4.5rem] touch-none flex-col items-center justify-center gap-0.5 rounded-full bg-[#003a6b]/65 text-xs font-bold text-slate-100 shadow-lg ring-2 ring-white/35 backdrop-blur transition active:scale-95 active:bg-orange-500 active:ring-orange-200"
      >
        <JumpIcon className="h-6 w-6" />
        {EXPLORER.controls.jump}
      </button>
      {/* Tombol lari (toggle) di kiri tombol lompat, di atas area geser. Langsung
          saat jari menyentuh: browser HP tidak mengirim klik bila jari lain masih
          memegang joystick, jadi onClick saja membuat Lari tidak bisa dinyalakan
          sambil berjalan. */}
      <button
        type="button"
        aria-pressed={run}
        aria-label={run ? EXPLORER.controls.runOn : EXPLORER.controls.runOff}
        onPointerDown={(e) => {
          e.preventDefault();
          toggleRun();
        }}
        onClick={(e) => {
          // Klik dari keyboard/pembaca layar (tanpa sentuhan).
          if (e.detail === 0) toggleRun();
        }}
        className={`pointer-events-auto absolute right-[6.75rem] bottom-6 flex h-14 w-14 touch-none flex-col items-center justify-center rounded-full text-[11px] font-bold shadow-lg ring-2 backdrop-blur transition ${
          run
            ? "bg-orange-500 text-white ring-orange-200"
            : "bg-[#003a6b]/60 text-slate-100 ring-white/30"
        }`}
      >
        <span aria-hidden className="text-lg leading-none">
          🏃
        </span>
        {EXPLORER.controls.run}
      </button>
    </>
  );
}
