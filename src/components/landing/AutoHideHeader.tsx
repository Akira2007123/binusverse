"use client";

import type { ReactNode } from "react";
import { useShowOnScrollUp } from "@/hooks/useShowOnScrollUp";

/**
 * Navbar yang bersembunyi saat scroll ke bawah dan muncul lagi saat scroll ke
 * atas. Tetap tampil selama ada elemen di dalamnya yang difokus keyboard,
 * supaya pengguna Tab tidak kehilangan jejak fokusnya.
 */
export function AutoHideHeader({ children }: { children: ReactNode }) {
  const visible = useShowOnScrollUp();
  return (
    <header
      className={`sticky top-0 z-30 border-b border-white/10 bg-[#00336a]/85 backdrop-blur-md backdrop-saturate-150 transition-transform duration-300 ease-out motion-reduce:transition-none ${
        visible ? "translate-y-0" : "-translate-y-full has-[:focus-visible]:translate-y-0"
      }`}
    >
      {children}
    </header>
  );
}
