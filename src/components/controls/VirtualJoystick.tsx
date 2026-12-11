"use client";

import { useRef, useState, type PointerEvent } from "react";
import { EXPLORER } from "@/content/explorer";
import { useInputStore } from "@/stores/inputStore";

/** Diameter alas dan kenop joystick dalam piksel. */
const BASE = 128;
const KNOB = 56;
const MAX = (BASE - KNOB) / 2;

/** Joystick virtual di kiri bawah untuk HP dan tablet (F-04). */
export function VirtualJoystick() {
  const setMove = useInputStore((s) => s.setMove);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const center = useRef({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    let dx = clientX - center.current.x;
    let dy = clientY - center.current.y;
    const len = Math.hypot(dx, dy);
    if (len > MAX) {
      dx = (dx / len) * MAX;
      dy = (dy / len) * MAX;
    }
    setKnob({ x: dx, y: dy });
    setMove(dx / MAX, -dy / MAX);
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== null) return;
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    center.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    setActive(true);
    update(e.clientX, e.clientY);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId === pointer.current) update(e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    setMove(0, 0);
  };

  return (
    <div className="pointer-events-auto absolute bottom-6 left-6 flex flex-col items-center gap-2 select-none">
      <div
        role="application"
        aria-label={EXPLORER.controls.joystickLabel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="relative touch-none rounded-full bg-[#003a6b]/55 ring-2 ring-white/30 backdrop-blur"
        style={{ width: BASE, height: BASE }}
      >
        <div
          className={`absolute rounded-full bg-white/85 shadow-lg ring-4 ring-orange-500/80 ${active ? "" : "transition-transform duration-150"}`}
          style={{
            width: KNOB,
            height: KNOB,
            left: (BASE - KNOB) / 2,
            top: (BASE - KNOB) / 2,
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>
      <span className="rounded-full bg-[#003a6b]/70 px-2.5 py-0.5 text-[11px] text-slate-100">
        {EXPLORER.controls.joystickHint}
      </span>
    </div>
  );
}
