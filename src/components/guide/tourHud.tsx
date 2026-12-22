"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef } from "react";
import { useExplorerStore } from "@/stores/explorerStore";
import { useGuideStore } from "@/stores/guideStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useTeleportStore } from "@/stores/teleportStore";

/** Kampus sudah tampil dan tidak ada HP, Teleport, atau panduan yang menutupi layar. */
export function useHudFree(): boolean {
  const ready = useExplorerStore((s) => s.sceneReady);
  const phone = usePhoneStore((s) => s.open);
  const teleport = useTeleportStore((s) => s.menuOpen);
  const guide = useGuideStore((s) => s.open);
  return ready && !phone && !teleport && !guide;
}

/** Tombol keyboard untuk aksi di HUD, misalnya { E: mulai }. Kosong = tidak aktif. */
export function useHudKeys(actions: Record<string, (() => void) | undefined>) {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // defaultPrevented: tombolnya sudah dipakai bagian HUD lain di tekanan yang sama.
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const action = latest.current[e.code.replace(/^Key/, "")];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** Tombol pil di HUD tur. `hotkey` hanya ditampilkan bila diisi (laptop). */
export function HudAction({
  onPress,
  hotkey,
  primary = false,
  children,
}: {
  onPress: () => void;
  hotkey?: string;
  primary?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        // Fokus dilepas supaya Spasi tetap untuk melompat.
        e.currentTarget.blur();
        onPress();
      }}
      className={`pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition short:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 ${
        primary
          ? "bg-orange-500 text-[#00203f] hover:bg-orange-400"
          : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
      }`}
    >
      {children}
      {hotkey && (
        <kbd
          aria-hidden
          className={`inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 px-1 font-sans text-[10px] font-bold ${
            primary ? "border-[#00203f]/40" : "border-white/30"
          }`}
        >
          {hotkey}
        </kbd>
      )}
    </button>
  );
}
