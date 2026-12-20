"use client";

import { LANDING } from "@/content/landing";
import { useActiveSection } from "@/hooks/useActiveSection";
import { useShowOnScrollUp } from "@/hooks/useShowOnScrollUp";

const ITEMS = [LANDING.home, ...LANDING.nav];
const IDS = ITEMS.map((n) => n.href.slice(1));

/**
 * Sidebar kanan di semua perangkat: titik per bagian halaman dengan garis
 * progres. Di layar lebar label muncul saat disorot atau aktif; di HP dan
 * tablet bentuknya ringkas, label hanya muncul sebentar untuk bagian aktif.
 */
export function SectionSidebar() {
  const active = useActiveSection(IDS);
  const index = Math.max(0, IDS.indexOf(active));
  const visible = useShowOnScrollUp();

  return (
    <nav
      aria-label="Navigasi samping"
      className="fixed top-1/2 right-1 z-20 opacity-80 lp-sm:opacity-100 -translate-y-1/2 lp-sm:right-3 lp-xl:right-6"
    >
      <div
        className={`transition duration-500 ease-out motion-reduce:transition-none ${
          visible
            ? "translate-x-0 opacity-100"
            : "pointer-events-none translate-x-[160%] opacity-0 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:translate-x-0 has-[:focus-visible]:opacity-100"
        }`}
      >
        <div className="sidebar-in relative flex flex-col items-end gap-4 rounded-full bg-[#00264d]/60 px-1.5 py-3.5 lp-sm:gap-5 lp-sm:px-3 lp-sm:py-5 ring-1 ring-white/10 backdrop-blur-md">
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
                // Nama tautan untuk pembaca layar: di HP label teks disembunyikan (hanya titik).
                aria-label={item.label}
                // HP: titik 8px terlalu kecil untuk disentuh. Area sentuh dibuat 24px (WCAG 2.5.8)
                // dengan padding + margin negatif, jadi titik tidak bergeser. Melebar ke kiri saja
                // supaya tidak keluar tepi layar. Mulai lp-sm titik lebih besar dan jaraknya cukup.
                className="group relative -my-2 -ml-4 flex items-center gap-3 py-2 pl-4 lp-sm:my-0 lp-sm:ml-0 lp-sm:py-0 lp-sm:pl-0"
              >
                <span
                  key={on ? "on" : "off"}
                  aria-hidden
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
