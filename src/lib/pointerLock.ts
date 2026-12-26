/** Melepas mouse dari kampus 3D. Hasilnya: apakah tadi memang terkunci di sana. */
export function releaseMouse(): boolean {
  const locked = document.pointerLockElement instanceof HTMLCanvasElement;
  if (document.pointerLockElement) document.exitPointerLock();
  return locked;
}

/** Bisa ditolak browser (misalnya setelah Esc); pemain tinggal klik layar. */
export function lockMouse() {
  document
    .querySelector("canvas")
    ?.requestPointerLock()
    ?.catch?.(() => {});
}
