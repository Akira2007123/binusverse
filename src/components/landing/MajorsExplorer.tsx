"use client";

import { useId, useMemo, useState } from "react";
import { LANDING } from "@/content/landing";

/**
 * Jurusan: pencarian, filter fakultas, dan accordion per fakultas.
 *
 * Pencarian/filter hanya menentukan fakultas MANA yang tampil. Buka-tutup
 * accordion dipegang pengguna: saat mencari atau memfilter, fakultas yang
 * cocok terbuka sebagai bawaan, tetapi tetap bisa ditutup (dan dibuka lagi)
 * tanpa menghapus kata kunci atau filter. Pilihan buka-tutup pengguna
 * disimpan per fakultas di `toggled` dan dimulai ulang setiap kali kata kunci
 * atau filter berganti (hasil baru tampil terbuka lagi); Reset mengosongkan
 * semuanya.
 */
export function MajorsExplorer() {
  const m = LANDING.majors;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("");
  /** Pilihan pengguna per fakultas (true = buka, false = tutup); kosong = ikut bawaan. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const searchId = useId();

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () =>
      m.schools
        .filter((s) => !filter || s.name === filter)
        .map((s) => ({
          ...s,
          hits:
            q && `${s.name} ${s.short}`.toLowerCase().includes(q)
              ? s.majors
              : s.majors.filter((major) => !q || major.toLowerCase().includes(q)),
        }))
        .filter((s) => s.hits.length > 0),
    [m.schools, filter, q],
  );
  const total = results.reduce((n, s) => n + s.hits.length, 0);
  // Bawaan: semua tertutup; saat mencari atau memfilter, fakultas yang tampil terbuka.
  const openByDefault = q !== "" || filter !== "";
  const isOpen = (name: string) => toggled[name] ?? openByDefault;
  const toggle = (name: string) =>
    setToggled((t) => ({ ...t, [name]: !(t[name] ?? openByDefault) }));
  const search = (value: string) => {
    setQuery(value);
    setToggled({});
  };
  const pickFilter = (name: string) => {
    setFilter(name);
    setToggled({});
  };
  const reset = () => {
    search("");
    pickFilter("");
  };

  const chip = (on: boolean) =>
    `rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
      on
        ? "bg-white text-[#003a6b]"
        : "bg-white/5 text-slate-200 ring-1 ring-white/15 hover:bg-white/10"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <label htmlFor={searchId} className="sr-only">
          {m.searchLabel}
        </label>
        <div className="relative max-w-xl">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-300"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder={m.searchPlaceholder}
            className="w-full rounded-full bg-white/10 py-3 pr-4 pl-12 text-sm text-white ring-1 ring-white/20 placeholder:text-slate-300 focus:bg-white/15 focus:ring-2 focus:ring-orange-300 focus:outline-none"
          />
        </div>
        <div
          role="group"
          aria-label="Filter fakultas"
          className="-mx-6 flex snap-x gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lp-sm:mx-0 lp-sm:flex-wrap lp-sm:overflow-visible lp-sm:px-0"
        >
          <button
            type="button"
            aria-pressed={!filter}
            onClick={() => pickFilter("")}
            className={`${chip(!filter)} shrink-0 snap-start`}
          >
            {m.all}
          </button>
          {m.schools.map((s) => (
            <button
              key={s.name}
              type="button"
              aria-pressed={filter === s.name}
              onClick={() => pickFilter(filter === s.name ? "" : s.name)}
              title={s.name}
              className={`${chip(filter === s.name)} shrink-0 snap-start`}
            >
              {s.short}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p aria-live="polite" className="text-sm text-slate-300">
            {total} {m.count}
          </p>
          {(q !== "" || filter !== "") && results.length > 0 && (
            <button
              type="button"
              onClick={reset}
              className="py-1 text-sm font-semibold text-orange-300 underline-offset-4 hover:text-orange-200 hover:underline"
            >
              {m.clear}
            </button>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-white/5 p-6 text-sm text-slate-200 ring-1 ring-white/10 lp-sm:p-8">
          <p className="text-base font-semibold text-white">
            {m.empty} &ldquo;{query.trim()}&rdquo;.
          </p>
          <p className="flex flex-wrap items-center gap-2">
            {m.emptyHint}
            {m.emptySuggestions.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  search(word);
                  pickFilter("");
                }}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/15 transition hover:bg-white/15"
              >
                {word}
              </button>
            ))}
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-700 active:scale-95"
          >
            {m.reset}
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {results.map((s) => {
            const expanded = isOpen(s.name);
            const panelId = `${searchId}-${s.name.replace(/\W+/g, "-")}`;
            return (
              <li
                key={s.name}
                className={`overflow-hidden rounded-2xl ring-1 transition ${
                  expanded ? "bg-slate-900/70 ring-orange-400/40" : "bg-slate-900/50 ring-white/10"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => toggle(s.name)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold transition hover:bg-white/5"
                  >
                    <span>{s.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs whitespace-nowrap">
                        {s.hits.length} {m.perSchool}
                      </span>
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        className={`h-5 w-5 text-orange-300 transition-transform ${expanded ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </button>
                </h3>
                {/* Isi selalu dirender (terbaca mesin pencari), disembunyikan saat tertutup */}
                <ul
                  id={panelId}
                  hidden={!expanded}
                  className="grid gap-2 px-5 pb-5 lp-sm:grid-cols-2 lp-desk:grid-cols-3"
                >
                  {s.hits.map((major) => (
                    <li key={major}>
                      <a
                        href={m.links[major] ?? m.fallbackHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm text-slate-100 ring-1 ring-white/10 transition hover:bg-white/10 hover:ring-orange-300/50"
                      >
                        {major}
                        <span
                          aria-hidden
                          className="text-orange-300 transition group-hover:translate-x-0.5"
                        >
                          ↗
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
