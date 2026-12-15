"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { LANDING } from "@/content/landing";
import { useActiveSection } from "@/hooks/useActiveSection";

const noop = () => () => {};
const ITEMS = [LANDING.home, ...LANDING.nav];
const IDS = ITEMS.map((n) => n.href.slice(1));
/** Nomor sama dengan judul kecil tiap bagian ("01 —— ..."); Beranda = 00. */
const number = (i: number) => String(i).padStart(2, "0");

/**
 * Menu navigasi untuk semua ukuran layar: panel yang meluncur dari kanan
 * (layar penuh di HP, panel samping dari lp-sm). Nomor tiap item sama dengan
 * nomor bagian di halaman, dan bagian yang sedang dibaca ditandai oranye. Dirender lewat portal ke body karena header
 * memakai backdrop-blur, yang mengurung elemen fixed di dalamnya.
 *
 * Keyboard: saat dibuka fokus pindah ke tombol Tutup, Tab berputar di dalam
 * panel, Esc menutup, dan setelah ditutup fokus kembali ke tombol menu.
 * Panel adalah dialog modal (role="dialog", aria-modal) supaya pembaca layar
 * tahu isi halaman di belakangnya sedang tidak aktif.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const f = LANDING.footer;
  const active = useActiveSection(IDS);

  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      // Jebakan fokus: Tab dari elemen terakhir kembali ke yang pertama, dan sebaliknya.
      if (e.key !== "Tab" || !el) return;
      const items = el.querySelectorAll<HTMLElement>("a[href], button");
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !el.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !el.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Tunggu panel tidak inert lagi, baru pindahkan fokus ke tombol Tutup.
    const frame = requestAnimationFrame(() => closeButton.current?.focus());
    const opener = openButton.current;
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      // Kembalikan fokus ke tombol menu hanya bila fokus masih di dalam panel.
      if (el?.contains(document.activeElement) || document.activeElement === document.body) {
        opener?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const drawer = (
    <div className="landing" aria-hidden={!open}>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-[#001a33]/70 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <div
        ref={panel}
        id="menu-hp"
        role="dialog"
        aria-modal="true"
        aria-label={f.menu}
        inert={!open}
        className={`fixed top-0 right-0 z-50 flex h-dvh w-full flex-col overflow-y-auto bg-[#00336a] px-6 pt-5 pb-8 ring-1 ring-white/10 transition-transform lp-sm:w-[82%] lp-sm:max-w-sm duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0 shadow-[-20px_0_60px_rgba(0,0,0,0.45)]" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="font-brand text-sm font-semibold tracking-[0.25em]">BINUSVERSE</span>
          <button
            ref={closeButton}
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
        <nav aria-label={f.menuNav} className="mt-8">
          <ul className="flex flex-col border-t border-white/10">
            {ITEMS.map((item, i) => {
              const on = active === item.href.slice(1) || (!active && i === 0);
              return (
                <li
                  key={item.href}
                  style={{ transitionDelay: open ? `${120 + i * 50}ms` : "0ms" }}
                  className={`transition duration-300 motion-reduce:transition-none ${
                    open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
                  }`}
                >
                  <a
                    href={item.href}
                    aria-current={on ? "location" : undefined}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-4 border-b border-white/10 py-3.5 transition hover:bg-white/5"
                  >
                    <span
                      className={`w-6 font-mono text-xs ${on ? "text-orange-300" : "text-slate-300"}`}
                    >
                      {number(i)}
                    </span>
                    <span
                      className={`flex-1 text-base font-semibold ${on ? "text-orange-300" : ""}`}
                    >
                      {item.label}
                    </span>
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className={`h-4 w-4 ${on ? "text-orange-300" : "text-slate-300"}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <Link
          href="/explore"
          className="mt-8 flex items-center justify-center gap-2 rounded-full bg-orange-500 py-3.5 font-bold text-[#00203f] transition hover:bg-orange-400 active:scale-95"
        >
          {LANDING.cta} <span aria-hidden>→</span>
        </Link>
        <p className="mt-auto pt-8 text-xs leading-5 text-slate-300">{LANDING.disclaimer}</p>
      </div>
    </div>
  );

  return (
    <div>
      <button
        ref={openButton}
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
