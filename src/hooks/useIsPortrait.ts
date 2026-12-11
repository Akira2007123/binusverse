"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(orientation: portrait)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** true saat layar tegak (portrait). Di server selalu false. */
export function useIsPortrait(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
