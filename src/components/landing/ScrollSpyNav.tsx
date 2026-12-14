"use client";

import { LANDING } from "@/content/landing";
import { useActiveSection } from "@/hooks/useActiveSection";

// "beranda" ikut dipantau supaya tidak ada menu yang menyala saat di hero.
const IDS = ["beranda", ...LANDING.nav.map((n) => n.href.slice(1))];

/** Navigasi header yang menandai bagian yang sedang dibaca. */
export function ScrollSpyNav() {
  const active = useActiveSection(IDS);

  return (
    <nav
      aria-label="Bagian halaman"
      className="hidden items-center gap-1 text-sm whitespace-nowrap lp-xl:flex"
    >
      {LANDING.nav.map((item) => {
        const on = active === item.href.slice(1);
        return (
          <a
            key={item.href}
            href={item.href}
            aria-current={on ? "true" : undefined}
            className={`rounded-full px-3 py-1.5 transition ${
              on ? "bg-white/15 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
