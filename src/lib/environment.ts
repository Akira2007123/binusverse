import type { QualityLevel } from "@/config/experience";
import { desktopQualityFor, gpuRenderer } from "@/lib/gpu";

export type DeviceKind = "desktop" | "tablet" | "mobile";

export type ClientEnvironment = {
  /** Penentu kualitas grafis otomatis dan kewajiban landscape. */
  device: DeviceKind;
  /** Pakai kontrol sentuh (joystick, geser untuk melihat, tombol Lompat). */
  touch: boolean;
  webgl2: boolean;
  /** Kualitas Otomatis untuk laptop/PC menurut GPU (lihat lib/gpu.ts). */
  desktopQuality: QualityLevel;
};

function matches(query: string): boolean {
  return window.matchMedia(query).matches;
}

/** Layar bisa disentuh (tidak berarti tidak ada mouse). */
export function hasTouchScreen(): boolean {
  return navigator.maxTouchPoints > 0 || "ontouchstart" in window;
}

/** HP atau tablet menurut ukuran layar: sisi terpendek minimal 600 px = tablet. */
export function touchDeviceKind(): DeviceKind {
  return Math.min(window.screen.width, window.screen.height) >= 600 ? "tablet" : "mobile";
}

/**
 * Layar sentuh dengan pointer kasar = HP atau tablet (F-01, F-15). Tablet
 * memakai kontrol dan kualitas grafis yang sama dengan HP.
 *
 * Mode "situs desktop" di Chrome HP bisa melaporkan pointer utama halus. Layar
 * sentuh tanpa mouse atau trackpad sama sekali (any-pointer: fine) tetap
 * dianggap HP/tablet. Laptop layar sentuh (punya trackpad) tetap desktop,
 * sampai layarnya benar-benar disentuh (lihat useClientEnvironment).
 */
export function detectDevice(): DeviceKind {
  if (!hasTouchScreen()) return "desktop";
  const coarse = matches("(pointer: coarse)") || !matches("(any-pointer: fine)");
  return coarse ? touchDeviceKind() : "desktop";
}

/** HP dan tablet memakai kontrol sentuh. */
export function isTouchDevice(kind: DeviceKind): boolean {
  return kind !== "desktop";
}

/**
 * Three.js versi terbaru hanya mendukung WebGL2 (N-10). Sekalian membaca nama
 * GPU untuk kualitas Otomatis di laptop/PC.
 */
export function probeWebGL(): { webgl2: boolean; desktopQuality: QualityLevel } {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return { webgl2: false, desktopQuality: "low" };
    const renderer = gpuRenderer(gl);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { webgl2: true, desktopQuality: desktopQualityFor(renderer, memory) };
  } catch {
    return { webgl2: false, desktopQuality: "low" };
  }
}
