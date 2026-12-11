export type DeviceKind = "desktop" | "mobile";

export type ClientEnvironment = {
  device: DeviceKind;
  webgl2: boolean;
};

/** Mobile = layar sentuh dengan pointer kasar (F-01, F-15). */
export function detectDevice(): DeviceKind {
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const touch = navigator.maxTouchPoints > 0;
  return coarsePointer && touch ? "mobile" : "desktop";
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
