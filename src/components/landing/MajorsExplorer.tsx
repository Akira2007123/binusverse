"use client";

import { useState } from "react";
import { LANDING } from "@/content/landing";

/** Tab fakultas: pilih fakultas, jurusannya tampil di panel (F-01 info singkat). */
export function MajorsExplorer() {
  const schools = LANDING.majors.schools;
  const [active, setActive] = useState(0);
  const school = schools[active] ?? schools[0];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div role="tablist" aria-label="Fakultas" className="flex flex-col gap-2">
        {schools.map((s, i) => {
          const selected = i === active;
          return (
            <button
              key={s.name}
              type="button"
              role="tab"
              id={`tab-${i}`}
              aria-selected={selected}
              aria-controls="panel-jurusan"
              onClick={() => setActive(i)}
              className={`flex items-center justify-between gap-4 rounded-xl px-4 py-3 text-left text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-orange-300 ${
                selected
                  ? "bg-white text-[#003a6b] shadow-lg"
                  : "bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
              }`}
            >
              <span>{s.name}</span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${selected ? "bg-orange-500 text-white" : "bg-white/10 text-slate-200"}`}
              >
                {s.majors.length}
              </span>
            </button>
          );
        })}
      </div>
      <div
        id="panel-jurusan"
        role="tabpanel"
        aria-labelledby={`tab-${active}`}
        className="rounded-2xl bg-slate-900/60 p-6 ring-1 ring-white/10 backdrop-blur lg:p-8"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">
          {school?.majors.length} program studi
        </p>
        <h3 className="mt-2 text-xl font-bold leading-snug">{school?.name}</h3>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {school?.majors.map((major) => (
            <li
              key={major}
              className="flex items-start gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-100 ring-1 ring-white/10"
            >
              <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-400" />
              {major}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
