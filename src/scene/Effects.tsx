"use client";

import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/**
 * Efek pasca-proses untuk tampilan lebih realistis:
 * - N8AO: bayangan halus di sudut dan di bawah perabot (ambient occlusion)
 * - Bloom: lampu plafon sedikit berpendar
 * - SMAA: tepi lebih halus
 * - ToneMapping ACES: warna dan cahaya terang lebih alami
 */
export function Effects({ level }: { level: "high" | "medium" }) {
  const high = level === "high";
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO
        aoRadius={1.4}
        distanceFalloff={0.6}
        intensity={high ? 3 : 2.4}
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
      <SMAA />
    </EffectComposer>
  );
}
