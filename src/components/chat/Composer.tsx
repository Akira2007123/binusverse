"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { CHAT, CHAT_EN, MESSAGE_LENGTH } from "@/content/support";
import { useText } from "@/hooks/useLang";

type Props = {
  value: string;
  busy: boolean;
  problem?: string;
  /** Warna pesan galat, mengikuti latarnya. */
  problemClass: string;
  /** Langsung siap diketik saat dibuka, kecuali di layar sentuh yang akan memunculkan keyboard. */
  autoFocus?: boolean;
  /** Bawaannya untuk chat Support. */
  label?: string;
  maxLength?: number;
  buttonClass?: string;
  onChange: (value: string) => void;
  onSend: () => void;
  /** Di antara pesan galat dan kotaknya. */
  children?: ReactNode;
};

/** Panjangnya baru ditampilkan saat tersisa sekian huruf. */
const ALMOST = 100;
const hasKeyboard = () => window.matchMedia("(pointer: fine)").matches;

/**
 * Kotak tulis pesan. Di laptop Enter mengirim dan Shift+Enter membuat baris baru; di layar sentuh
 * Enter selalu baris baru, karena tombol Kirim ada di sebelahnya.
 */
export function Composer(props: Props) {
  const { value, busy, problem, problemClass, autoFocus, onChange, onSend, children } = props;
  const chat = useText(CHAT, CHAT_EN);
  const { label = chat.input, maxLength = MESSAGE_LENGTH } = props;
  const { buttonClass = "bg-[#0b5fa8] text-white hover:bg-[#094f8c]" } = props;
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (autoFocus && hasKeyboard()) box.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    if (!hasKeyboard()) return;
    event.preventDefault();
    onSend();
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // Lewat Tab dan Enter: siap mengetik pesan berikutnya.
        if (document.activeElement === button.current) box.current?.focus();
        onSend();
      }}
    >
      <p id={id} role="alert" className={`pb-1.5 empty:hidden ${problemClass}`}>
        {problem}
      </p>
      {children}
      <div className="flex items-end gap-2">
        {/* 16 px: iPhone memperbesar halaman kalau huruf isiannya lebih kecil. */}
        <textarea
          ref={box}
          rows={1}
          value={value}
          maxLength={maxLength}
          aria-label={label}
          aria-describedby={id}
          placeholder={label}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-2xl bg-current/5 px-3.5 py-2.5 text-base leading-snug ring-1 ring-current/25 select-text placeholder:text-current/70 focus:ring-2 focus:ring-[#1f8ad0] focus:outline-none short:max-h-16"
        />
        <button
          ref={button}
          type="submit"
          // Kotaknya tetap aktif saat Kirim ditekan, jadi keyboard HP tidak turun-naik.
          onMouseDown={(event) => event.preventDefault()}
          // Bukan disabled: menekan tombol yang mati membuat kotaknya kehilangan fokus.
          aria-disabled={busy || !value.trim()}
          className={`keep-dark min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition aria-disabled:opacity-50 ${buttonClass}`}
        >
          {chat.send}
        </button>
      </div>
      {value.length > maxLength - ALMOST && (
        <p className="pt-1 text-right text-[0.85em] tabular-nums">
          {chat.length(value.length, maxLength)}
        </p>
      )}
    </form>
  );
}
