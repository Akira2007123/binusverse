"use client";

import { useRef, useState, type PointerEvent } from "react";
import { useInputStore } from "@/stores/inputStore";
import { EXPLORER } from "@/content/explorer";
import { VirtualJoystick } from "./VirtualJoystick";

/**
 * Kontrol sentuh HP dan tablet (F-04): joystick kiri bawah, area geser di
 * separuh kanan layar untuk melihat sekeliling, tombol Lari di kanan bawah.
 * Petunjuk hilang setelah
 * area geser pertama kali disentuh.
 */
export function TouchControls() {
  const [touched, setTouched] = useState(false);
  const addLook = useInputStore((s) => s.addLook);
  const run = useInputStore((s) => s.run);
  const toggleRun = useInputStore((s) => s.toggleRun);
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
        {!touched && (
          <div className="absolute inset-x-4 bottom-10 flex flex-col items-center gap-2 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#003a6b]/60 text-xl text-white ring-1 ring-white/25">
              ⇆
            </span>
            <span className="rounded-xl bg-[#003a6b]/70 px-3 py-1.5 text-xs leading-5 text-slate-100">
              {EXPLORER.controls.lookHint}
              <br />
              {EXPLORER.controls.tapHint}
            </span>
          </div>
        )}
      </div>
      <VirtualJoystick />
      {/* Tombol lari (toggle) di kanan bawah, di atas area geser */}
      <button
        type="button"
        aria-pressed={run}
        aria-label={run ? EXPLORER.controls.runOn : EXPLORER.controls.runOff}
        onClick={toggleRun}
        className={`pointer-events-auto absolute right-6 bottom-6 flex h-16 w-16 flex-col items-center justify-center rounded-full text-xs font-bold shadow-lg ring-2 backdrop-blur transition ${
          run
            ? "bg-orange-500 text-white ring-orange-200"
            : "bg-[#003a6b]/60 text-slate-100 ring-white/30"
        }`}
      >
        <span aria-hidden className="text-xl leading-none">
          🏃
        </span>
        {EXPLORER.controls.run}
      </button>
    </>
  );
}
