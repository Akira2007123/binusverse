"use client";

import { create } from "zustand";
import { Icon } from "@/components/landing/Icon";
import { useLandingText } from "@/components/landing/LandingText";

/** Lama notif tampil sebelum hilang sendiri. */
const SHOW_MS = 6000;

type NoticeState = {
  open: boolean;
  /** Naik tiap klik, supaya notif yang sama diumumkan ulang oleh pembaca layar. */
  count: number;
};

const useNotice = create<NoticeState>(() => ({ open: false, count: 0 }));
let timer: ReturnType<typeof setTimeout> | undefined;

function hideCampusNotice() {
  clearTimeout(timer);
  useNotice.setState({ open: false });
}

/**
 * Dipanggil semua tombol "Masuk Kampus" selama akun tidak aktif (EnterCampus.tsx).
 * Kampus 3D sedang dikembangkan dan dioptimalkan (ari, 15 Des 2026), jadi tombol
 * hanya menampilkan notif ini. Halaman /explore sendiri tetap ada.
 */
export function showCampusNotice() {
  clearTimeout(timer);
  useNotice.setState((s) => ({ open: true, count: s.count + 1 }));
  timer = setTimeout(hideCampusNotice, SHOW_MS);
}

/**
 * Hitung mundur berhenti selama notif disorot mouse atau difokus keyboard
 * (WCAG 2.2.1), lalu mulai lagi dari awal setelah ditinggalkan. Tanpa ini
 * notif bisa hilang saat sedang dibaca, dan fokus di tombol Tutup ikut hilang.
 */
function holdNotice(el: HTMLElement, next: EventTarget | null) {
  clearTimeout(timer);
  const stillHere = el.matches(":hover") || (next instanceof Node && el.contains(next));
  if (!stillHere) timer = setTimeout(hideCampusNotice, SHOW_MS);
}

/**
 * Notif kecil di bawah tengah layar, di atas menu HP dan tombol lain.
 * Wadah role="status" selalu ada supaya isinya dibacakan saat muncul;
 * warnanya tetap biru gelap di tema terang (keep-dark).
 */
export function CampusNotice() {
  const { open, count } = useNotice();
  const { ctaNotice, ctaNoticeClose } = useLandingText();

  return (
    <div
      role="status"
      aria-live="polite"
      className="keep-dark pointer-events-none fixed inset-x-4 bottom-5 z-[60] flex justify-center lp-sm:bottom-8"
    >
      {open && (
        <div
          key={count}
          onMouseEnter={() => clearTimeout(timer)}
          onFocus={() => clearTimeout(timer)}
          onMouseLeave={(e) => holdNotice(e.currentTarget, document.activeElement)}
          onBlur={(e) => holdNotice(e.currentTarget, e.relatedTarget)}
          className="pointer-events-auto flex w-full max-w-lg items-start lp-sm:w-auto gap-3 rounded-xl bg-[#00203f] py-3.5 pr-2.5 pl-4 text-slate-100 shadow-[0_16px_40px_-12px_rgba(0,8,24,0.7)] ring-1 ring-amber-300/40 transition duration-300 ease-out motion-reduce:transition-none starting:translate-y-3 starting:opacity-0"
        >
          <Icon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <p className="flex-1 text-sm leading-6 font-medium text-pretty">{ctaNotice}</p>
          <button
            type="button"
            onClick={hideCampusNotice}
            aria-label={ctaNoticeClose}
            title={ctaNoticeClose}
            className="-my-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
