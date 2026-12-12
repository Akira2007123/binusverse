import { type Material, type MeshStandardMaterial, ShaderChunk, Vector3 } from "three";

/**
 * Penyesuaian shader untuk kampus hasil bake:
 * - Cahaya difus sudah ada di lightmap / warna vertex, jadi cahaya difus dari
 *   environment map dimatikan (tidak dihitung dua kali). Pantulan (specular)
 *   dari environment map tetap ada.
 * - Pantulan diredupkan di area gelap (specular occlusion dari lightmap).
 * - Benda kecil (kursi, buku) memakai cahaya per vertex dari atribut bakedLight.
 * - Box projection: pantulan dari probe ruangan diproyeksikan ke kotak ruangan,
 *   jadi lantai granit memantulkan pilar dan lampu di posisi yang benar.
 */

function mapsChunk(vertexLit: boolean) {
  let c = ShaderChunk.lights_fragment_maps.replace(
    "iblIrradiance += getIBLIrradiance( geometryNormal );",
    "",
  );
  if (vertexLit) {
    c = c.replace(
      "#if defined( RE_IndirectDiffuse )",
      "#if defined( RE_IndirectDiffuse )\n\t\tirradiance += vBakedLight * bakedIntensity;",
    );
  }
  return c.replace(
    "radiance += iblRadiance;",
    "radiance += iblRadiance * clamp( dot( irradiance, vec3( 0.3333 ) ) * bakedSpecGain, 0.12, 1.0 );",
  );
}

const BOX_FN = /* glsl */ `
uniform vec3 bpPos;
uniform vec3 bpMin;
uniform vec3 bpMax;
varying vec3 vBpWorld;
vec3 bpCorrect( vec3 v ) {
  vec3 nv = normalize( v );
  vec3 rbmax = ( bpMax - vBpWorld ) / nv;
  vec3 rbmin = ( bpMin - vBpWorld ) / nv;
  vec3 rb = vec3( nv.x > 0.0 ? rbmax.x : rbmin.x, nv.y > 0.0 ? rbmax.y : rbmin.y, nv.z > 0.0 ? rbmax.z : rbmin.z );
  float fa = min( min( rb.x, rb.y ), rb.z );
  return normalize( vBpWorld + nv * fa - bpPos );
}
`;

function envChunk(box: boolean) {
  const c = ShaderChunk.envmap_physical_pars_fragment;
  if (!box) return c;
  return (
    BOX_FN +
    c.replace(
      "reflectVec = inverseTransformDirection( reflectVec, viewMatrix );",
      "reflectVec = inverseTransformDirection( reflectVec, viewMatrix );\n\t\treflectVec = bpCorrect( reflectVec );",
    )
  );
}

export type ProbeBox = { pos: Vector3; min: Vector3; max: Vector3 };

export type BakedPatch = {
  vertexLit: boolean;
  /** Pengali nilai bake (pi x rentang lightmap). */
  intensity: number;
  /** Seberapa cepat pantulan mencapai penuh terhadap terang sekitar. */
  specGain?: number;
};

type Patched = MeshStandardMaterial & { userData: { bakedBox?: ProbeBox } };

export function applyBakedPatch(material: Material, patch: BakedPatch) {
  const m = material as Patched;
  const specGain = patch.specGain ?? 0.6;
  m.onBeforeCompile = (shader) => {
    const box = m.userData.bakedBox;
    shader.uniforms.bakedIntensity = { value: patch.intensity };
    shader.uniforms.bakedSpecGain = { value: specGain };
    let vs = shader.vertexShader;
    let fs = shader.fragmentShader;
    if (patch.vertexLit) {
      vs = vs
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec3 bakedLight;\nvarying vec3 vBakedLight;",
        )
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvBakedLight = bakedLight;");
    }
    if (box) {
      shader.uniforms.bpPos = { value: box.pos };
      shader.uniforms.bpMin = { value: box.min };
      shader.uniforms.bpMax = { value: box.max };
      vs = vs
        .replace("#include <common>", "#include <common>\nvarying vec3 vBpWorld;")
        .replace(
          "#include <fog_vertex>",
          "#include <fog_vertex>\n\tvBpWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;",
        );
    }
    fs = fs
      .replace(
        "#include <common>",
        `#include <common>\nuniform float bakedIntensity;\nuniform float bakedSpecGain;${
          patch.vertexLit ? "\nvarying vec3 vBakedLight;" : ""
        }`,
      )
      .replace("#include <envmap_physical_pars_fragment>", envChunk(Boolean(box)))
      .replace("#include <lights_fragment_maps>", mapsChunk(patch.vertexLit));
    shader.vertexShader = vs;
    shader.fragmentShader = fs;
  };
  m.customProgramCacheKey = () =>
    `baked-${patch.vertexLit ? "v" : "l"}-${m.userData.bakedBox ? "box" : "inf"}`;
  m.needsUpdate = true;
}
