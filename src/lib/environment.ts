export type DeviceKind = "desktop" | "tablet" | "mobile";

export type ClientEnvironment = {
  device: DeviceKind;
  webgl2: boolean;
};

/**
 * Layar sentuh dengan pointer kasar = HP atau tablet (F-01, F-15).
 * Tablet = sisi layar terpendek minimal 600 px. Tablet memakai kontrol
 * dan kualitas grafis yang sama dengan HP.
 */
export function detectDevice(): DeviceKind {
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const touch = navigator.maxTouchPoints > 0;
  if (!(coarsePointer && touch)) return "desktop";
  return Math.min(window.screen.width, window.screen.height) >= 600 ? "tablet" : "mobile";
}

/** HP dan tablet memakai kontrol sentuh. */
export function isTouchDevice(kind: DeviceKind): boolean {
  return kind !== "desktop";
}

/** Three.js versi terbaru hanya mendukung WebGL2 (N-10). */
export function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
