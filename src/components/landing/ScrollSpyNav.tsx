"use client";

import { useEffect, useState } from "react";
import { LANDING } from "@/content/landing";

/** Navigasi header yang menandai bagian yang sedang dibaca. */
export function ScrollSpyNav() {
  const [active, setActive] = useState("");

  useEffect(() => {
    const ids = LANDING.nav.map((n) => n.href.slice(1));
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      aria-label="Bagian halaman"
      className="hidden items-center gap-1 text-sm whitespace-nowrap lg:flex"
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
