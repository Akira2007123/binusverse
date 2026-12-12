"use client";

import { LANDING } from "@/content/landing";
import { useActiveSection } from "@/hooks/useActiveSection";

const ITEMS = [{ href: "#beranda", label: "Beranda" }, ...LANDING.nav];
const IDS = ITEMS.map((n) => n.href.slice(1));

/**
 * Sidebar kanan (layar lebar saja): titik per bagian halaman dengan garis
 * progres. Label muncul saat disorot atau saat bagiannya aktif.
 */
export function SectionSidebar() {
  const active = useActiveSection(IDS);
  const index = Math.max(0, IDS.indexOf(active));

  return (
    <nav
      aria-label="Navigasi samping"
      className="fixed top-1/2 right-6 z-20 hidden -translate-y-1/2 xl:block"
    >
      <div className="relative flex flex-col items-end gap-5 rounded-full bg-[#00264d]/50 px-3 py-5 ring-1 ring-white/10 backdrop-blur-md">
        <span aria-hidden className="absolute top-7 right-[1.05rem] bottom-7 w-px bg-white/15" />
        <span
          aria-hidden
          className="absolute top-7 right-[1.05rem] w-px bg-gradient-to-b from-orange-400 to-sky-300 transition-all duration-500"
          style={{ height: `calc((100% - 3.5rem) * ${index / (IDS.length - 1)})` }}
        />
        {ITEMS.map((item) => {
          const on = active === item.href.slice(1) || (!active && item.href === "#beranda");
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={on ? "true" : undefined}
              className="group relative flex items-center gap-3"
            >
              <span
                className={`pointer-events-none absolute right-7 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition ${
                  on
                    ? "bg-orange-500 text-white opacity-100"
                    : "bg-[#00264d] text-slate-100 opacity-0 ring-1 ring-white/15 group-hover:opacity-100 group-focus-visible:opacity-100"
                }`}
              >
                {item.label}
              </span>
              <span
                className={`relative z-10 block rounded-full transition-all ${
                  on
                    ? "h-3.5 w-3.5 bg-orange-400 shadow-[0_0_12px_rgba(251,146,60,0.9)]"
                    : "h-2.5 w-2.5 bg-white/40 group-hover:bg-white"
                }`}
              />
            </a>
          );
        })}
      </div>
    </nav>
  );
}
