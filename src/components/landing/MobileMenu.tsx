"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { LANDING } from "@/content/landing";

const noop = () => () => {};

/**
 * Menu navigasi untuk HP dan tablet (di bawah lebar lg): panel samping yang
 * meluncur dari kanan ke kiri. Dirender lewat portal ke body karena header
 * memakai backdrop-blur, yang mengurung elemen fixed di dalamnya.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const f = LANDING.footer;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  const drawer = (
    <div className="lg:hidden" aria-hidden={!open}>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-[#001a33]/60 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <nav
        id="menu-hp"
        aria-label="Menu"
        inert={!open}
        className={`fixed top-0 right-0 z-50 flex h-dvh w-[82%] max-w-sm flex-col bg-[#00336a] px-6 pt-5 pb-8 shadow-[-20px_0_60px_rgba(0,0,0,0.45)] ring-1 ring-white/10 transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="font-brand text-sm font-semibold tracking-[0.25em]">BINUSVERSE</span>
          <button
            type="button"
            aria-label={f.closeMenu}
            onClick={() => setOpen(false)}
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
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <ul className="mt-6 flex flex-col">
          {LANDING.nav.map((item, i) => (
            <li
              key={item.href}
              style={{ transitionDelay: open ? `${120 + i * 50}ms` : "0ms" }}
              className={`transition duration-300 motion-reduce:transition-none ${
                open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
              }`}
            >
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                className="block border-b border-white/10 py-4 text-base font-semibold"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <Link
          href="/explore"
          className="mt-auto flex items-center justify-center gap-2 rounded-full bg-orange-500 py-3.5 font-semibold text-white active:scale-95"
        >
          {LANDING.cta} <span aria-hidden>→</span>
        </Link>
      </nav>
    </div>
  );

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-hp"
        aria-label={f.menu}
        onClick={() => setOpen(true)}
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
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      {mounted && createPortal(drawer, document.body)}
    </div>
  );
}
