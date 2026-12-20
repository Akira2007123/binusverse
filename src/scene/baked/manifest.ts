import manifest from "../../../public/models/campus/manifest.json";

/**
 * Data hasil bake (dibuat oleh scripts/bake/pack.mjs): ukuran lightmap per zona
 * dan rentang nilai yang dipakai saat mengodekan lightmap ke 8-bit.
 */
export type BakedQuality = "high" | "low";

type Manifest = {
  version: string;
  range: number;
  /** Ukuran campus.glb dalam byte, untuk progres loading (tidak ada di manifest lama). */
  glbBytes?: number;
  zones: Record<string, { size: number }>;
};

const m = manifest as Manifest;
const base = "/models/campus";

export const BAKED = {
  range: m.range,
  glbBytes: m.glbBytes ?? 0,
  zones: m.zones,
  glb: `${base}/campus.glb?v=${m.version}`,
  lightmapUrl(zone: string, quality: BakedQuality) {
    const full = m.zones[zone]?.size ?? 1024;
    const size = quality === "high" ? full : Math.max(64, full / 2);
    return `${base}/lm/${zone}-${size}.webp?v=${m.version}`;
  },
};
