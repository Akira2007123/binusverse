"use client";

import { useLandingText } from "@/components/landing/LandingText";
import { wrap } from "@/components/landing/styles";
import { useSections } from "@/components/landing/useSections";

/**
 * Baris navigasi bagian halaman di bawah baris logo (laptop dan desktop,
 * mulai 960px). Namanya sama persis dengan judul kecil tiap bagian, dan
 * bagian yang sedang dibaca ditandai. Di layar lebih kecil isinya ada di menu.
 */
export function ScrollSpyNav() {
  const { items, active } = useSections();
  const { menuNav } = useLandingText().footer;

  return (
    <nav aria-label={menuNav} className="hidden border-t border-white/10 lp-desk:block">
      <ul
        className={`${wrap} flex items-center justify-center gap-1 py-1.5 text-sm whitespace-nowrap`}
      >
        {items.map((item, i) => {
          const on = i === active;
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
