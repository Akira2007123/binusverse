"use client";

import { useState } from "react";
import { QUALITY_LEVELS, type QualityLevel } from "@/config/experience";
import { EXPLORER } from "@/content/explorer";
import { type QualityChoice, useExplorerStore } from "@/stores/explorerStore";

const CHOICES: QualityChoice[] = ["auto", ...QUALITY_LEVELS];

/** Tombol kualitas di HUD: Otomatis, High, Medium, Low. */
export function QualityMenu({ choice, active }: { choice: QualityChoice; active: QualityLevel }) {
  const [open, setOpen] = useState(false);
  const setQualityChoice = useExplorerStore((s) => s.setQualityChoice);
  const t = EXPLORER.quality;
  const current = choice === "auto" ? `${t.auto} (${t[active]})` : t[choice];

  return (
    <div className="pointer-events-auto relative mt-1 inline-block text-left">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-slate-200 ring-1 ring-white/15 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-orange-300"
      >
        <span className="sr-only">{t.label}: </span>⚙ {current}
      </button>
      {open && (
        <ul
          role="menu"
          aria-label={t.label}
          className="absolute right-0 z-20 mt-2 max-h-[calc(100dvh-8rem)] w-56 overflow-y-auto overscroll-contain rounded-xl bg-[#00284a]/95 p-1 shadow-xl ring-1 ring-white/15 backdrop-blur"
        >
          {CHOICES.map((c) => (
            <li key={c} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={c === choice}
                onClick={() => {
                  setOpen(false);
                  if (c !== choice) setQualityChoice(c);
                }}
                className={`flex w-full flex-col rounded-lg px-3 py-2 text-left transition hover:bg-white/10 ${
                  c === choice ? "bg-orange-500/20 ring-1 ring-orange-400/50" : ""
                }`}
              >
                <span className="text-sm font-semibold">{t[c]}</span>
                <span className="text-[11px] text-slate-300">{t.hint[c]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
