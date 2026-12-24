"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { showCampusNotice } from "@/components/landing/CampusNotice";
import { Icon } from "@/components/landing/Icon";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { ACCOUNT } from "@/content/account";
import { LANDING } from "@/content/landing";
import { ACCOUNTS_ENABLED, REGISTRATION_OPEN } from "@/lib/authApi";

const noop = () => () => {};

/**
 * Menu navigasi untuk semua ukuran layar: panel samping yang
 * meluncur dari kanan ke kiri. Dirender lewat portal ke body karena header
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
    <div className={`landing ${LANDING_FONTS}`} aria-hidden={!open}>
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
        className={`fixed top-0 right-0 z-50 flex h-dvh w-[82%] max-w-sm flex-col overflow-y-auto overscroll-contain bg-[#00336a] px-6 pt-5 pb-8 ring-1 ring-white/10 transition-transform duration-300 ease-out motion-reduce:transition-none ${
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
        <nav aria-label={f.menuNav}>
          <ul className="mt-6 flex flex-col">
            {[LANDING.home, ...LANDING.nav].map((item, i) => (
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
        </nav>
        <div className="mt-auto pt-6">
          {ACCOUNTS_ENABLED && (
            <div className="mb-5 flex gap-6 text-base font-semibold">
              {REGISTRATION_OPEN && (
                <a href="/daftar" className="underline-offset-4 hover:underline">
                  {ACCOUNT.nav.register}
                </a>
              )}
              <a href="/akun" className="underline-offset-4 hover:underline">
                {ACCOUNT.nav.account}
              </a>
            </div>
          )}
          {/* Kampus 3D sedang dikembangkan: tutup menu, lalu tampilkan notif (bukan buka /explore). */}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              showCampusNotice();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-orange-500 py-3.5 font-heading font-semibold text-[#00203f] transition hover:bg-orange-400 active:scale-95"
          >
            {LANDING.cta}
            <Icon name="right" className="h-[1.1em] w-[1.1em] shrink-0" />
          </button>
        </div>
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
