"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/landing/Icon";
import { useLandingText } from "@/components/landing/LandingText";

/** "1 program", "2 programs". */
const counted = (n: number, [one, many]: readonly [string, string]) =>
  `${n} ${n === 1 ? one : many}`;

/** Panjang kata kunci terbanyak; nama jurusan terpanjang jauh di bawah ini. */
const MAX_QUERY = 80;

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
 *
 * Tata letak: di layar lebar, judul + pencarian + filter di kolom kiri yang
 * menempel saat scroll, daftar fakultas di kanan. Fakultas yang tertutup tetap
 * menampilkan nama-nama jurusannya dalam satu baris, jadi bisa dipindai tanpa
 * membuka satu per satu.
 */
export function MajorsExplorer({ intro, aside }: { intro: ReactNode; aside?: ReactNode }) {
  const m = useLandingText().majors;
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
  const filterShort = m.schools.find((s) => s.name === filter)?.short;
  // Bawaan: semua tertutup; saat mencari atau memfilter, fakultas yang tampil terbuka.
  const openByDefault = q !== "" || filter !== "";
  const isOpen = (name: string) => toggled[name] ?? openByDefault;
  const toggle = (name: string) =>
    setToggled((t) => ({ ...t, [name]: !(t[name] ?? openByDefault) }));
  const search = (value: string) => {
    setQuery(value.slice(0, MAX_QUERY));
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
    `rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
      on
        ? "bg-white text-[#003a6b]"
        : "bg-white/5 text-slate-200 ring-1 ring-white/15 hover:bg-white/10"
    }`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lp-desk:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lp-desk:gap-12 lp-xl:gap-16">
      <div className="flex flex-col gap-5 lp-desk:sticky lp-desk:top-32 lp-desk:self-start">
        {intro}
        <label htmlFor={searchId} className="sr-only">
          {m.searchLabel}
        </label>
        <div className="relative mt-2 max-w-xl">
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
            maxLength={MAX_QUERY}
            onChange={(e) => search(e.target.value)}
            placeholder={m.searchPlaceholder}
            className="w-full rounded-xl bg-white/10 py-3 pr-4 pl-12 text-sm text-ellipsis text-white ring-1 ring-white/20 placeholder:text-slate-300 focus:bg-white/15 focus:ring-2 focus:ring-orange-300 focus:outline-none"
          />
        </div>
        <div
          role="group"
          aria-label={m.filterLabel}
          className="-mx-6 flex snap-x scroll-px-6 gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lp-sm:mx-0 lp-sm:flex-wrap lp-sm:overflow-visible lp-sm:px-0 [&::-webkit-scrollbar]:hidden"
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
          <p aria-live="polite" className="font-label text-[0.8125rem] font-medium text-slate-300">
            {counted(total, m.count)}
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
        {aside}
      </div>

      {results.length === 0 ? (
        <div className="flex flex-col items-start gap-4 self-start rounded-xl bg-white/5 p-6 text-sm text-slate-200 ring-1 ring-white/10 lp-sm:p-8">
          <p className="text-base font-semibold text-white">
            {m.empty} &ldquo;{query.trim()}&rdquo;
            {/* Filter ikut disebut: tanpa ini "computer" + filter Design terbaca seperti prodinya tidak ada sama sekali. */}
            {filterShort && ` ${m.emptyInFilter} ${filterShort}`}.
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
                className="rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/15 transition hover:bg-white/15"
              >
                {word}
              </button>
            ))}
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-orange-500 px-4 py-2 font-heading text-sm font-semibold text-[#00203f] transition hover:bg-orange-400 active:scale-95"
          >
            {m.reset}
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3 self-start">
          {results.map((s) => {
            const expanded = isOpen(s.name);
            const panelId = `${searchId}-${s.name.replace(/\W+/g, "-")}`;
            return (
              <li
                key={s.name}
                className={`overflow-hidden rounded-xl ring-1 transition ${
                  expanded
                    ? "bg-white/10 ring-orange-300/40"
                    : "bg-white/5 ring-white/10 hover:ring-white/25"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => toggle(s.name)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="leading-6 font-semibold text-white">{s.name}</span>
                      {/* Tertutup: nama jurusan tetap terlihat dalam satu baris (isi lengkap di panel) */}
                      {!expanded && (
                        <span aria-hidden className="truncate text-sm text-slate-300">
                          {s.hits.join(" · ")}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="font-label text-[0.8125rem] font-medium whitespace-nowrap text-slate-300">
                        {counted(s.hits.length, m.perSchool)}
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
                  className="grid gap-2 px-4 pb-4 lp-sm:grid-cols-2 lp-sm:px-5 lp-sm:pb-5"
                >
                  {s.hits.map((major) => {
                    const href = m.links[major] ?? m.fallbackHref;
                    return (
                      <li key={major}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex h-full items-center justify-between gap-3 rounded-lg bg-white/5 px-4 py-3 ring-1 ring-white/10 transition hover:bg-white/10 hover:ring-orange-300/50"
                        >
                          <span className="flex flex-col gap-0.5">
                            <span className="text-[0.9375rem] leading-snug font-semibold text-white">
                              {major}
                            </span>
                            <span className="font-label text-xs font-medium text-slate-300">
                              {m.degree} · {new URL(href).hostname.replace(/^www\./, "")}
                            </span>
                          </span>
                          <Icon
                            name="external"
                            className="h-4 w-4 shrink-0 text-orange-300 transition group-hover:translate-x-0.5"
                          />
                          <span className="sr-only">{m.newTab}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
