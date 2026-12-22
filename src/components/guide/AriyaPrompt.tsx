"use client";

import { useEffect } from "react";
import { GUIDE_UI as ui } from "@/content/guideUi";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useGuideStore } from "@/stores/guideStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useTeleportStore } from "@/stores/teleportStore";

/**
 * Ajakan di tengah bawah layar saat pengunjung berdiri di dekat karakter 3D
 * Ariya: sapaan singkat dan tombol untuk membuka panduannya (E di laptop).
 */
export function AriyaPrompt({ touch }: { touch: boolean }) {
  const near = useAriyaStore((s) => s.near);
  const guideOpen = useGuideStore((s) => s.open);
  const phoneOpen = usePhoneStore((s) => s.open);
  const teleportOpen = useTeleportStore((s) => s.menuOpen);
  const show = near && !guideOpen && !phoneOpen && !teleportOpen;

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      useGuideStore.getState().setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 bottom-28 flex justify-center px-4 short:bottom-5"
    >
      {show && (
        <div className="flex max-w-sm flex-col items-center gap-2 rounded-2xl bg-[#003a6b]/90 px-4 py-3 text-center shadow-lg ring-1 ring-white/15 backdrop-blur short:max-w-[17rem] short:py-2">
          <p className="text-sm leading-5 text-slate-100">{ui.greeting}</p>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              useGuideStore.getState().setOpen(true);
            }}
            className="pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-full bg-orange-500 px-4 text-sm font-bold text-[#00203f] transition hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
          >
            {ui.ask}
            {!touch && (
              <kbd
                aria-hidden
                className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-[#00203f]/40 border-b-2 px-1 font-sans text-[10px] font-bold"
              >
                {ui.shortcut}
              </kbd>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
