"use client";

import {
  Bloom,
  EffectComposer,
  N8AO,
  SMAA,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/**
 * Efek pasca-proses untuk tampilan lebih realistis:
 * - N8AO: bayangan halus di sudut dan celah gedung (ambient occlusion)
 * - Bloom: lampu teras sedikit berpendar
 * - Vignette tipis: kesan foto kamera
 * - SMAA: tepi lebih halus
 * - ToneMapping: warna dan cahaya terang lebih alami
 *
 * Pengatur FPS di CampusScene bisa mematikan AO, lalu Bloom dan SMAA, tanpa
 * memuat ulang scene. EffectComposer sendiri tetap ada (tone mapping dan
 * vignette murah), sebab melepasnya membuat semua shader kampus dikompilasi
 * ulang (patah-patah beberapa detik di laptop Windows).
 */
type EffectsProps = {
  level: "high" | "medium";
  ao?: boolean;
  bloom?: boolean;
  smaa?: boolean;
};

export function Effects({ level, ao = true, bloom = true, smaa = true }: EffectsProps) {
  const high = level === "high";
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {ao && (
        <N8AO
          aoRadius={2}
          distanceFalloff={0.6}
          intensity={high ? 2.4 : 2}
          quality={high ? "high" : "medium"}
          halfRes={!high}
        />
      )}
      {bloom && (
        <Bloom
          mipmapBlur
          luminanceThreshold={0.95}
          luminanceSmoothing={0.2}
          intensity={high ? 0.55 : 0.4}
        />
      )}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.3} />
      {smaa && <SMAA />}
    </EffectComposer>
  );
}
