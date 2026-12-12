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
 * - N8AO: bayangan halus di sudut dan di bawah perabot (ambient occlusion).
 *   Pada kampus hasil bake, AO utama sudah ada di lightmap, jadi di sini
 *   hanya tipis untuk kontak kursi dan meja dengan lantai.
 * - Bloom: lampu plafon sedikit berpendar
 * - Vignette tipis: kesan foto kamera
 * - SMAA: tepi lebih halus
 * - ToneMapping: warna dan cahaya terang lebih alami
 */
export function Effects({ level, baked }: { level: "high" | "medium"; baked: boolean }) {
  const high = level === "high";
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO
        aoRadius={baked ? 0.6 : 1.4}
        distanceFalloff={baked ? 0.4 : 0.6}
        intensity={baked ? (high ? 1.6 : 1.2) : high ? 3 : 2.4}
        quality={high ? "high" : "medium"}
        halfRes={!high}
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={0.95}
        luminanceSmoothing={0.2}
        intensity={high ? 0.55 : 0.4}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={baked ? 0.38 : 0} />
      <SMAA />
    </EffectComposer>
  );
}
