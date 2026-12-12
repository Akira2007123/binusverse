"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LANDING } from "@/content/landing";

/** Menu navigasi untuk HP dan tablet (di bawah lebar lg). */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const f = LANDING.footer;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-hp"
        aria-label={open ? f.closeMenu : f.menu}
        onClick={() => setOpen(!open)}
        className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-white/25 transition hover:bg-white/10 active:scale-95"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav
          id="menu-hp"
          aria-label="Menu"
          className="absolute inset-x-0 top-full border-b border-white/10 bg-[#00336a]/95 px-6 pt-2 pb-6 shadow-2xl backdrop-blur-md"
        >
          <ul className="flex flex-col">
            {LANDING.nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-white/10 py-3.5 text-base font-semibold"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <Link
            href="/explore"
            className="mt-5 flex items-center justify-center gap-2 rounded-full bg-orange-500 py-3 font-semibold text-white active:scale-95"
          >
            {LANDING.cta} <span aria-hidden>→</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
