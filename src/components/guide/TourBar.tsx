"use client";

import { useEffect, useRef } from "react";
import { TOUR_STOPS, TOUR_UI as ui } from "@/content/tour";
import { compass } from "@/scene/guide/compass";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useTeleportStore } from "@/stores/teleportStore";
import { useTourStore } from "@/stores/tourStore";
import { startLabel } from "./AriyaPrompt";
import { HudAction, pressProps, useHudFree, useHudKeys } from "./tourHud";

/** Panah ke titik berikutnya dan sisa jaraknya, dibaca langsung dari scene tiap frame. */
function Compass() {
  const arrow = useRef<SVGSVGElement>(null);
  const meters = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frame = 0;
    let angle: number | null = null;
    const tick = () => {
      // Berputar halus lewat jalan terpendek, juga saat arahnya berganti di belokan.
      const from: number = angle ?? compass.angle;
      const turn = Math.atan2(Math.sin(compass.angle - from), Math.cos(compass.angle - from));
      angle = from + turn * 0.2;
      if (arrow.current) arrow.current.style.transform = `rotate(${angle}rad)`;
      const text = `${Math.max(1, Math.round(compass.meters))} m`;
      if (meters.current && meters.current.textContent !== text) meters.current.textContent = text;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <span aria-hidden className="flex shrink-0 flex-col items-center">
      <svg ref={arrow} viewBox="0 0 24 24" className="h-8 w-8 text-orange-400">
        <path d="M12 2.5 20 20l-8-4-8 4Z" fill="currentColor" />
      </svg>
      <span ref={meters} className="min-w-10 text-center text-xs font-semibold tabular-nums" />
    </span>
  );
}

/**
 * Bar tur di kiri atas, di bawah tombol HUD: tombol mulai atau lanjutkan, lalu
 * selama tur progres "Titik x dari 5", panah ke titik berikutnya, dan keluar.
 */
export function TourBar({ touch }: { touch: boolean }) {
  const free = useHudFree();
  const near = useAriyaStore((s) => s.near);
  const quiet = useAriyaStore((s) => s.quiet);
  const { phase, index, started, start, next, exit } = useTourStore();
  const stop = TOUR_STOPS[index]!;
  const following = TOUR_STOPS[index + 1];
  // Keluar dari /explore menghentikan tur; titik terakhirnya tetap diingat.
  useEffect(() => () => useTourStore.getState().exit(), []);

  // Kartu Ariya sudah menawarkan hal yang sama saat pengunjung di dekatnya.
  const offer = phase === "idle" && (!near || quiet);
  const away = phase === "stop" && !near;
  const jump = () => useTeleportStore.getState().teleport(stop.id);
  const main = offer ? start : phase === "walk" ? jump : away ? next : undefined;
  useHudKeys({ [ui.keyMain]: free ? main : undefined });
  const hotkey = touch ? undefined : ui.keyMain;
  const hidden = !free || phase === "done" || (phase === "idle" && !offer);

  return (
    <>
      {/* Selalu terpasang: pembaca layar hanya membacakan perubahan isi. */}
      <p aria-live="polite" className="sr-only">
        {phase === "walk" && `${ui.progress(index + 1)}: ${stop.name}`}
      </p>
      {!hidden && (
        <section
          aria-label={ui.label}
          className="pointer-events-none absolute top-16 left-3 flex max-w-[min(26rem,calc(100vw-15rem))] sm:left-4 sm:top-[4.5rem] short:top-[3.75rem]"
        >
          {phase === "idle" ? (
            <HudAction primary onPress={start} hotkey={hotkey}>
              {startLabel(started, index)}
              <span className="font-semibold">
                ({started ? ui.progress(index + 1).toLowerCase() : ui.total})
              </span>
            </HudAction>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-[#003a6b]/90 py-2 pr-2 pl-3 shadow-lg ring-1 ring-white/15 backdrop-blur">
              {phase === "walk" && <Compass />}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-orange-300">{ui.progress(index + 1)}</p>
                <p className="text-sm leading-5 font-semibold">{stop.name}</p>
                {(phase === "walk" || away) && (
                  <div className="mt-1.5">
                    {phase === "walk" ? (
                      <HudAction onPress={jump} hotkey={hotkey}>
                        {ui.jump}
                      </HudAction>
                    ) : (
                      <HudAction primary onPress={next} hotkey={hotkey}>
                        {following ? ui.next(following.name) : ui.finish}
                      </HudAction>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label={ui.exit}
                {...pressProps(exit)}
                className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full text-slate-200 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-orange-300"
              >
                <span aria-hidden>✕</span>
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
