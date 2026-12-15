"use client";

import { LANDING } from "@/content/landing";
import { useActiveSection } from "@/hooks/useActiveSection";
import { useShowOnScrollUp } from "@/hooks/useShowOnScrollUp";

const ITEMS = [LANDING.home, ...LANDING.nav];
const IDS = ITEMS.map((n) => n.href.slice(1));

/**
 * Sidebar kanan: titik per bagian halaman dengan garis progres. Hanya di layar
 * lebar yang mendatar (lp-desk + landscape); di HP, tablet tegak, dan jendela
 * sempit titiknya menutupi isi, jadi disembunyikan (masukan pengguna, 15 Des
 * 2026). Di sana navigasi lewat tombol menu.
 */
export function SectionSidebar() {
  const active = useActiveSection(IDS);
  const index = Math.max(0, IDS.indexOf(active));
  const visible = useShowOnScrollUp();

  return (
    <nav
      aria-label="Navigasi samping"
      className="fixed top-1/2 right-3 z-20 hidden -translate-y-1/2 lp-desk:block lp-xl:right-6 portrait:hidden"
    >
      <div
        className={`transition duration-500 ease-out motion-reduce:transition-none ${
          visible
            ? "translate-x-0 opacity-100"
            : "pointer-events-none translate-x-[160%] opacity-0 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:translate-x-0 has-[:focus-visible]:opacity-100"
        }`}
      >
        <div className="sidebar-in relative flex flex-col items-end gap-3.5 rounded-full bg-[#00264d]/60 px-1.5 py-3.5 lp-sm:gap-5 lp-sm:px-3 lp-sm:py-5 ring-1 ring-white/10 backdrop-blur-md">
          <span
            aria-hidden
            className="absolute top-7 right-[0.68rem] bottom-7 lp-sm:right-[1.05rem] w-px bg-white/15"
          />
          <span
            aria-hidden
            className="absolute top-7 right-[0.68rem] w-px lp-sm:right-[1.05rem] bg-orange-400 transition-all duration-500"
            style={{ height: `calc((100% - 3.5rem) * ${index / (IDS.length - 1)})` }}
          />
          {ITEMS.map((item) => {
            const on = active === item.href.slice(1) || (!active && item.href === "#beranda");
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={on ? "location" : undefined}
                className="group relative flex items-center gap-3"
              >
                <span
                  key={on ? "on" : "off"}
                  className={`pointer-events-none absolute right-7 hidden rounded-full lp-sm:block px-3 py-1 text-xs font-semibold whitespace-nowrap transition ${
                    on
                      ? "label-in bg-orange-500 text-[#00203f] opacity-100"
                      : "bg-[#00264d] text-slate-100 opacity-0 ring-1 ring-white/15 group-hover:opacity-100 group-focus-visible:opacity-100"
                  }`}
                >
                  {item.label}
                </span>
                <span
                  className={`relative z-10 block rounded-full transition-all ${
                    on
                      ? "h-3 w-3 bg-orange-400 lp-sm:h-3.5 lp-sm:w-3.5"
                      : "h-2 w-2 bg-white/50 lp-sm:h-2.5 lp-sm:w-2.5 group-hover:bg-white"
                  }`}
                />
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
