import { type RefObject, useEffect, useRef } from "react";
import { lockMouse, releaseMouse } from "@/lib/pointerLock";
import { trapTab } from "@/lib/trapTab";
import { usePhoneStore } from "@/stores/phoneStore";

type Box = RefObject<HTMLElement | null>;

/** Ada layar lain di atasnya, misalnya panel Ariya, layar memuat, atau permintaan memutar HP. */
function isCovered(dialog: HTMLElement | null): boolean {
  if (!dialog) return true;
  const { left, top, width, height } = dialog.getBoundingClientRect();
  const front = document.elementFromPoint(left + width / 2, top + height / 2);
  return front !== null && !dialog.contains(front);
}

/**
 * HP dan menu Teleport di atas kampus 3D. Selama terbuka mouse dilepas, `dialog` memegang fokus, dan
 * Tab berputar di dalam `area`. Setelah ditutup, mouse dikunci lagi bila tadinya terkunci.
 *
 * `area`: kalau ada tombol di luar `dialog` yang ikut dicapai dengan Tab.
 */
export function useGameOverlay(open: boolean, dialog: Box, area: Box = dialog) {
  const wasLocked = useRef(false);

  useEffect(() => {
    const focused = document.activeElement;
    const inside = dialog.current?.contains(focused);
    if (open) {
      wasLocked.current = releaseMouse();
      // Kotak chat Support di HP sudah mengambil fokusnya sendiri.
      if (!inside) dialog.current?.focus({ preventScroll: true });
      return;
    }
    if (inside && focused instanceof HTMLElement) focused.blur();
    if (!wasLocked.current) return;
    wasLocked.current = false;
    // Menu Teleport ditutup oleh HP yang baru dibuka: isinya diklik dengan mouse, jadi jangan dikunci.
    if (!usePhoneStore.getState().open) lockMouse();
  }, [open, dialog]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      // Kalau tertutup layar lain, Tab harus bisa sampai ke tombol di layar itu.
      if (!isCovered(dialog.current)) trapTab(event, area.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dialog, area]);
}
