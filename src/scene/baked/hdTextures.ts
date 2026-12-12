import { NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/**
 * Tekstur PBR HD buatan Blender (scripts/bake/make_textures.py), dimuat dari
 * public/textures: warna (albedo), kekasaran (roughness), dan normal map.
 * Low memakai ukuran 512 tanpa normal map supaya ringan di HP.
 */

export const HD_KINDS = [
  "granite",
  "graniteLight",
  "tile",
  "ceiling",
  "carpet",
  "wood",
  "marble",
  "paving",
  "grass",
  "plaster",
  "marbleWhite",
  "steel",
  "foliage",
  "gravel",
] as const;
export type HdKind = (typeof HD_KINDS)[number];

export const isHdKind = (k: string): k is HdKind => (HD_KINDS as readonly string[]).includes(k);

export type HdMaps = { map: Texture; roughnessMap: Texture; normalMap?: Texture };

const LAYERS = ["albedo", "rough", "normal"] as const;

/** Daftar URL untuk useLoader; urutan: per jenis, albedo, rough, (normal). */
export function hdUrls(low: boolean): string[] {
  const size = low ? 512 : 1024;
  const layers = low ? LAYERS.slice(0, 2) : LAYERS;
  return HD_KINDS.flatMap((k) => layers.map((l) => `/textures/${k}/${l}-${size}.webp`));
}

/** Susun tekstur termuat (salinan, boleh diubah) menjadi peta per jenis. */
export function hdMapsFrom(
  textures: Texture[],
  low: boolean,
  anisotropy: number,
): Map<HdKind, HdMaps> {
  const per = low ? 2 : 3;
  const prep = (t: Texture, srgb: boolean) => {
    const c = t.clone();
    c.wrapS = c.wrapT = RepeatWrapping;
    c.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    c.anisotropy = anisotropy;
    c.needsUpdate = true;
    return c;
  };
  const out = new Map<HdKind, HdMaps>();
  HD_KINDS.forEach((k, i) => {
    const [a, r, n] = textures.slice(i * per, i * per + per);
    out.set(k, {
      map: prep(a!, true),
      roughnessMap: prep(r!, false),
      normalMap: n ? prep(n, false) : undefined,
    });
  });
  return out;
}
