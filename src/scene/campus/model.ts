import manifest from "../../../public/models/campus/manifest.json";

/**
 * Model kampus hasil scripts/blend/pack.mjs. `version` berganti hanya kalau isi
 * modelnya berubah, dan `glbBytes` dipakai untuk progres di layar loading.
 */
export const MODEL = {
  url: `/models/campus/campus.glb?v=${manifest.version}`,
  bytes: manifest.glbBytes,
} as const;
