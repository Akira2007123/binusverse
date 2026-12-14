"use client";

import { LANDING } from "@/content/landing";
import { useActiveSection } from "@/hooks/useActiveSection";

/** Urutan sama dengan bagian di halaman: Beranda (hero) lalu kelima bagian. */
const ITEMS = [LANDING.home, ...LANDING.nav];
const IDS = ITEMS.map((n) => n.href.slice(1));

/**
 * Baris navigasi bagian halaman di bawah baris logo (laptop dan desktop,
 * mulai 960px). Namanya sama persis dengan judul kecil tiap bagian, dan
 * bagian yang sedang dibaca ditandai. Di layar lebih kecil isinya ada di menu.
 */
export function ScrollSpyNav() {
  const active = useActiveSection(IDS);

  return (
    <nav aria-label="Bagian halaman" className="hidden border-t border-white/10 lp-desk:block">
      <ul className="mx-auto flex max-w-6xl items-center justify-center gap-1 px-6 py-1.5 text-sm whitespace-nowrap lp-sm:px-16 lp-xl:px-10">
        {ITEMS.map((item) => {
          const on = active === item.href.slice(1) || (!active && item === LANDING.home);
          return (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={on ? "location" : undefined}
                className={`block rounded-full px-3 py-1.5 transition ${
                  on
                    ? "bg-white/15 font-semibold text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
