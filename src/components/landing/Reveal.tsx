"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { switchingLang } from "@/lib/langSwitch";

/**
 * Memunculkan isi dengan animasi halus saat masuk layar. Tanpa animasi bila
 * sistem memakai prefers-reduced-motion (N-07), dan saat halamannya hanya
 * berganti bahasa.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<false | "fade" | "now">(() =>
    switchingLang() ? "now" : false,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown((s) => s || (switchingLang() ? "now" : "fade"));
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -48px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: shown === "now" ? "0ms" : `${delay}ms` }}
      className={`${shown === "now" ? "" : "transition duration-500 ease-out motion-reduce:transition-none"} ${
        shown ? "translate-y-0 opacity-100" : "motion-safe:translate-y-3 motion-safe:opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}
