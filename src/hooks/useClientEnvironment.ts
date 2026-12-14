"use client";

import { useSyncExternalStore } from "react";
import {
  detectDevice,
  hasWebGL2,
  isTouchDevice,
  touchDeviceKind,
  type ClientEnvironment,
} from "@/lib/environment";

let cached: ClientEnvironment | null = null;
const listeners = new Set<() => void>();
/** Selama /explore terbuka, jenis perangkat (penentu kualitas) tidak diganti. */
let holds = 0;

function getSnapshot(): ClientEnvironment | null {
  if (!cached) {
    const device = detectDevice();
    cached = { device, touch: isTouchDevice(device), webgl2: hasWebGL2() };
  }
  return cached;
}

function getServerSnapshot(): ClientEnvironment | null {
  return null;
}

/**
 * Sentuhan pertama yang sungguhan mengaktifkan kontrol sentuh, walau deteksi
 * awal bilang desktop (mis. HP dalam mode "situs desktop" yang melaporkan
 * pointer halus). Tanpa ini pemain di HP tidak bisa bergerak sama sekali.
 */
function onTouch(e: Event) {
  // Safari lama tidak punya kelas PointerEvent, jadi cek propertinya saja.
  if ("pointerType" in e && (e as PointerEvent).pointerType !== "touch") return;
  const env = getSnapshot();
  if (!env || env.touch) return;
  // Ganti jenis perangkat hanya sebelum scene dimuat (mis. saat tombol Masuk
  // Kampus disentuh), supaya scene yang sedang jalan tidak dimuat ulang.
  const device = env.device === "desktop" && holds === 0 ? touchDeviceKind() : env.device;
  cached = { ...env, device, touch: true };
  stopListening();
  listeners.forEach((l) => l());
}

const OPTS: AddEventListenerOptions = { capture: true, passive: true };

function stopListening() {
  window.removeEventListener("pointerdown", onTouch, OPTS);
  window.removeEventListener("touchstart", onTouch, OPTS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && !getSnapshot()?.touch) {
    window.addEventListener("pointerdown", onTouch, OPTS);
    window.addEventListener("touchstart", onTouch, OPTS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stopListening();
  };
}

/** Dipanggil /explore saat dibuka; nilai kembaliannya melepas lagi. */
export function holdDeviceKind(): () => void {
  holds += 1;
  return () => {
    holds -= 1;
  };
}

/** Jenis perangkat, kontrol sentuh, dan dukungan WebGL2. `null` saat render di server. */
export function useClientEnvironment(): ClientEnvironment | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
