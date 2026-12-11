"use client";

import { EXPLORER } from "@/content/explorer";
import { useInputStore } from "@/stores/inputStore";

const panel =
  "rounded-2xl bg-[#003a6b]/85 text-white shadow-lg ring-1 ring-white/15 backdrop-blur";

function Key({ label }: { label: string }) {
  return (
    <kbd className="inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-white/25 border-b-[3px] bg-white/10 px-1.5 font-sans text-xs font-semibold">
      {label}
    </kbd>
  );
}

/** Panel petunjuk kontrol keyboard + mouse di kiri bawah (F-03). */
export function DesktopControlsHint() {
  const show = useInputStore((s) => s.showDesktopHints);
  const setShow = useInputStore((s) => s.setShowDesktopHints);
  const c = EXPLORER.controls;

  if (!show) {
    return (
      <button
        type="button"
        onClick={() => setShow(true)}
        aria-label={c.show}
        className={`${panel} pointer-events-auto absolute bottom-4 left-4 px-4 py-2 text-sm font-semibold transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300`}
      >
        ⌨ {c.showShort}
      </button>
    );
  }

  return (
    <section
      aria-label={c.desktopTitle}
      className={`${panel} pointer-events-auto absolute bottom-4 left-4 w-72 p-4`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-brand text-xs font-semibold tracking-[0.25em] text-orange-400">
          {c.desktopTitle.toUpperCase()}
        </h2>
        <button
          type="button"
          onClick={() => setShow(false)}
          aria-label={c.hide}
          className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-orange-300"
        >
          <span aria-hidden>✕</span>
        </button>
      </div>
      <ul className="flex flex-col gap-2.5 text-sm">
        {c.desktop.map((row) => (
          <li key={row.action} className="flex items-center gap-3">
            <span className="flex shrink-0 gap-1">
              {row.keys.map((k) => (
                <Key key={k} label={k} />
              ))}
            </span>
            <span className="leading-5 text-slate-200">
              {row.action}
              {"alt" in row && <span className="block text-xs text-slate-400">{row.alt}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
