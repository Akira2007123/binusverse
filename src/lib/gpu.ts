import type { QualityLevel } from "@/config/experience";

/**
 * Kualitas grafis otomatis untuk laptop/PC menurut kartu grafis (GPU).
 *
 * Banyak laptop pelajar memakai grafis bawaan prosesor (Intel UHD/Iris, AMD
 * Radeon Graphics) yang patah-patah di High: efek ambient occlusion penuh,
 * resolusi layar 1,25-1,5x, dan lightmap 4096 px (ratusan MB memori GPU yang
 * dipinjam dari RAM). Nama GPU dibaca dari WebGL; kalau tidak terbaca,
 * dipilih Medium supaya aman. Sisanya diatur saat berjalan oleh pengatur FPS
 * di CampusScene (resolusi dan efek turun bertahap bila FPS rendah).
 */

/** Renderer perangkat lunak (tanpa GPU): sangat lambat. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render/i;
/**
 * GPU lemah: Intel HD Graphics lama (sebelum UHD/Iris), UHD 600/605 di
 * Celeron/Pentium, dan GPU HP/Chromebook ARM.
 */
const WEAK = /intel.*\bhd graphics\b|uhd graphics 60[05]\b|mali|adreno|powervr|videocore/i;
/** GPU bawaan prosesor yang cukup kuat, dan GPU diskrit kelas bawah. */
const INTEGRATED =
  /intel|radeon\(tm\) (graphics|vega|r\d)|radeon (graphics|vega|r\d)|radeon \d{3}m\b|geforce mx|\bmx ?\d{3}\b|geforce \d{3}m?\b|geforce gt\b|apple gpu/i;
/**
 * GPU diskrit dan Apple Silicon: kuat untuk High. Intel Arc seri A saja;
 * "Arc Graphics" bawaan Core Ultra masuk kelompok grafis bawaan.
 */
const STRONG = /geforce (gtx|rtx)|\brtx\b|quadro|radeon (rx|pro)|\barc(\(tm\))? a\d|apple m\d/i;

/** Browser menggambar 3D dengan CPU (tanpa kartu grafis): kampus 3D sangat lambat. */
export function isSoftwareRenderer(renderer: string): boolean {
  return SOFTWARE.test(renderer);
}

/** Nama GPU dari WebGL (string kosong bila diblokir browser). */
export function gpuRenderer(gl: WebGL2RenderingContext): string {
  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info
      ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    return typeof name === "string" ? name : "";
  } catch {
    return "";
  }
}

/** Kualitas awal untuk laptop/PC menurut nama GPU dan RAM perangkat. */
export function desktopQualityFor(renderer: string, memoryGb?: number): QualityLevel {
  let level: QualityLevel;
  if (SOFTWARE.test(renderer) || WEAK.test(renderer)) level = "low";
  else if (STRONG.test(renderer)) level = "high";
  else if (INTEGRATED.test(renderer)) level = "medium";
  // Tidak dikenal (diblokir browser): pilih yang aman.
  else level = "medium";
  // RAM kecil (Chrome membulatkan, maksimum 8): grafis bawaan berbagi RAM ini.
  if (memoryGb !== undefined) {
    if (memoryGb <= 2) level = "low";
    else if (memoryGb <= 4 && level === "high") level = "medium";
  }
  return level;
}
