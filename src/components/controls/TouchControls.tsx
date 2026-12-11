"use client";

import { useState } from "react";
import { EXPLORER } from "@/content/explorer";
import { VirtualJoystick } from "./VirtualJoystick";

/**
 * Kontrol sentuh HP dan tablet (F-04): joystick kiri bawah, area geser di
 * separuh kanan layar untuk melihat sekeliling. Petunjuk hilang setelah
 * area geser pertama kali disentuh.
 */
export function TouchControls() {
  const [touched, setTouched] = useState(false);
  return (
    <>
      <div
        aria-hidden
        onPointerDown={() => setTouched(true)}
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
    </>
  );
}
