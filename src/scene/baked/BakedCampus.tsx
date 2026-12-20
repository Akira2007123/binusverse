"use client";

import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  type BufferGeometry,
  Color,
  CubeCamera,
  DoubleSide,
  FrontSide,
  HalfFloatType,
  type Mesh,
  MeshStandardMaterial,
  type Object3D,
  PMREMGenerator,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
  WebGLCubeRenderTarget,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { QUALITY, type QualityLevel } from "@/config/experience";
import {
  FASHION,
  CLASSROOM,
  CORRIDOR,
  IR_ROOM,
  LIBRARY,
  LIFT,
  LOBBY,
  type Rect,
  TOWER_BASE,
} from "@/scene/campus/layout";
import {
  boldSignTexture,
  muralTexture,
  concreteTexture,
  perforatedTexture,
  posterTexture,
  screenTexture,
  signTexture,
  surfaceMaps,
} from "@/scene/campus/textures";
import { useExplorerStore } from "@/stores/explorerStore";
import { applyBakedPatch } from "./bakedMaterial";
import { type HdKind, type HdMaps, hdMapsFrom, hdUrls, isHdKind } from "./hdTextures";
import { BAKED } from "./manifest";

/**
 * Kekuatan cahaya hasil bake saat ditampilkan (1 = apa adanya). ari
 * 2026-12-14: "bake lighting nya agak dikurangin", jadi diredam sedikit tanpa
 * bake ulang. Lampu, layar, dan kaca bercahaya tidak ikut diredam.
 */
const BAKE_STRENGTH = 0.8;
const BAKE_GAIN = Math.PI * BAKED.range * BAKE_STRENGTH;

/**
 * Kampus hasil bake Blender (scripts/bake): geometri dari GLB, cahaya dari
 * lightmap (permukaan besar) dan warna vertex (benda kecil). Material dan
 * tekstur HD dipasang ulang di sini dari extras tiap material. Tiap ruangan
 * juga mendapat probe pantulan (cube map) sendiri (Low: 64 px).
 */

type Extras = {
  surf?: string | null;
  sign?: {
    text: string;
    fg: string;
    bg: string;
    kind?: "poster" | "screen" | "mural" | "perf" | "bold" | "concrete";
  } | null;
  envMapIntensity?: number;
  emissiveIntensity?: number;
};

type Mode = "lightmap" | "vertex" | "fx";
type Probe = { pos: Vector3; min?: Vector3; max?: Vector3 };

/** Probe di tengah ruangan, pantulan diproyeksikan ke kotak ruangan. */
const roomProbe = (r: Rect, height: number, px?: number, pz?: number): Probe => ({
  pos: new Vector3(px ?? (r.x0 + r.x1) / 2, 1.6, pz ?? (r.z0 + r.z1) / 2),
  min: new Vector3(r.x0, 0, r.z0),
  max: new Vector3(r.x1, height, r.z1),
});

/** Probe pantulan per zona bake. Zona luar memakai satu probe tanpa kotak. */
const PROBES: Record<string, Probe> = {
  lobi: roomProbe(LOBBY.rect, LOBBY.height, 0, 5),
  lift: roomProbe(LIFT.rect, LIFT.height),
  koridor: roomProbe(CORRIDOR.rect, CORRIDOR.height, 1),
  kelas: roomProbe(CLASSROOM.rect, CLASSROOM.height),
  fashion: roomProbe(FASHION.rect, FASHION.height),
  perpus: roomProbe(LIBRARY.rect, LIBRARY.height),
  hi: roomProbe(IR_ROOM.rect, IR_ROOM.height, -0.2, -21.5),
  aula: roomProbe(TOWER_BASE.hall.rect, TOWER_BASE.hall.height),
  atrium: { pos: new Vector3(-19, 1.8, 5) },
  luar: { pos: new Vector3(14, 2, 14) },
};
const probeFor = (zone: string) => PROBES[zone] ?? (zone === "fx" ? undefined : PROBES.luar);

/** Warna kayu di versi kode (meja, loker, rak): diberi tekstur kayu HD. */
const WOOD = new Set(["b98a55", "6f4a2c", "8a7a69", "9b8b78"]);
const WOOD_REF = new Color("#b98a55");

function buildMaterial(
  src: MeshStandardMaterial,
  mode: Mode,
  lightMap: Texture | null,
  quality: QualityLevel,
  hd: Map<HdKind, HdMaps>,
): MeshStandardMaterial {
  const x = (src.userData ?? {}) as Extras;
  const m = new MeshStandardMaterial({
    name: src.name,
    color: src.color,
    roughness: src.roughness,
    metalness: src.metalness,
    emissive: src.emissive,
    emissiveIntensity: x.emissiveIntensity || src.emissiveIntensity || 1,
    transparent: src.transparent,
    opacity: src.opacity,
    side: src.side === DoubleSide ? DoubleSide : FrontSide,
    envMapIntensity: x.envMapIntensity ?? 1,
  });
  const low = quality === "low";
  let surf = x.surf ?? null;
  if (!surf && WOOD.has(src.color.getHexString())) {
    surf = "wood";
    const c = src.color;
    m.color = new Color(
      Math.min(1.4, c.r / WOOD_REF.r),
      Math.min(1.4, c.g / WOOD_REF.g),
      Math.min(1.4, c.b / WOOD_REF.b),
    );
  }
  const maps = surf && isHdKind(surf) ? hd.get(surf) : undefined;
  if (maps) {
    m.map = maps.map;
    m.roughnessMap = maps.roughnessMap;
    // Peta kekasaran berisi nilai mutlak dari Blender.
    m.roughness = 1;
    // Lantai keras mengilap: pantulan penuh dari probe ruangan.
    if (surf === "granite" || surf === "graniteLight" || surf === "marble" || surf === "tile")
      m.envMapIntensity = Math.max(m.envMapIntensity, 1);
    if (maps.normalMap) m.normalMap = maps.normalMap;
  } else if (surf) {
    const maps = surfaceMaps(surf as Parameters<typeof surfaceMaps>[0], 1, 1, 1);
    m.map = maps.map;
    if (maps.normalMap && !low) m.normalMap = maps.normalMap;
  }
  if (x.sign) {
    const k = x.sign.kind;
    m.map =
      k === "poster"
        ? posterTexture(x.sign.text, x.sign.fg, x.sign.bg)
        : k === "mural"
          ? muralTexture(x.sign.text, x.sign.fg, x.sign.bg)
          : k === "screen"
            ? screenTexture(x.sign.text, x.sign.fg, x.sign.bg)
            : k === "perf"
              ? perforatedTexture(x.sign.fg, x.sign.bg)
              : k === "concrete"
                ? concreteTexture()
                : k === "bold"
                  ? boldSignTexture(x.sign.text, x.sign.fg)
                  : signTexture(x.sign.text, x.sign.fg, x.sign.bg);
    // Tulisan tanpa latar (biasa atau tebal) tembus pandang di sekelilingnya.
    m.transparent = !k || k === "bold";
    // Layar menyala: gambar yang sama sebagai cahaya.
    if (m.emissive.getHex() !== 0) m.emissiveMap = m.map;
  }
  if (src.transparent) {
    m.depthWrite = false;
    // Kaca: lebih bening, pantulan lebih jelas (foto 17, 18).
    if (src.opacity < 0.5) {
      m.opacity = 0.16;
      m.roughness = 0.04;
      m.envMapIntensity = 1.6;
    }
  }
  if (mode === "lightmap" && lightMap) {
    m.lightMap = lightMap;
    m.lightMapIntensity = BAKE_GAIN;
    applyBakedPatch(m, { vertexLit: false, intensity: BAKE_GAIN });
  } else if (mode === "vertex") {
    applyBakedPatch(m, { vertexLit: true, intensity: BAKE_GAIN });
  } else if (m.emissive.getHex() !== 0) {
    m.toneMapped = false;
  }
  return m;
}

function zoneOf(o: Object3D): { zone: string; mode: Mode } {
  let cur: Object3D | null = o;
  while (cur) {
    const n = cur.name;
    if (n.startsWith("Z_")) return { zone: n.slice(2).split("_")[0]!, mode: "lightmap" };
    if (n.startsWith("P_")) return { zone: n.slice(2).split("_")[0]!, mode: "vertex" };
    cur = cur.parent;
  }
  return { zone: "fx", mode: "fx" };
}

const withMeshopt = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};

/** Progres unduhan campus.glb per byte untuk layar loading (lihat AssetProgressReporter). */
function reportGlbBytes(e: ProgressEvent) {
  if (BAKED.glbBytes > 0)
    useExplorerStore.getState().setGlbProgress(Math.min(e.loaded / BAKED.glbBytes, 1));
}

export function BakedCampus({
  quality,
  anisotropy,
}: {
  quality: QualityLevel;
  anisotropy: number;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const zones = Object.keys(BAKED.zones);
  // High: lightmap penuh; Medium dan Low: setengah ukuran (memori GPU 4x lebih kecil).
  const lmQuality = QUALITY[quality].lightmaps;
  const lightmapUrls = zones.map((z) => BAKED.lightmapUrl(z, lmQuality));
  const low = quality === "low";
  const hdTextureUrls = hdUrls(low);
  // Semua unduhan dimulai bersamaan. Tanpa ini useLoader menunggu satu per satu
  // (GLB selesai dulu, baru lightmap, baru tekstur), karena tiap useLoader
  // menangguhkan render sampai filenya selesai.
  useLoader.preload(TextureLoader, lightmapUrls);
  useLoader.preload(TextureLoader, hdTextureUrls);
  const gltf = useLoader(GLTFLoader, BAKED.glb, withMeshopt, reportGlbBytes);
  const lightmaps = useLoader(TextureLoader, lightmapUrls);
  const hdTextures = useLoader(TextureLoader, hdTextureUrls);

  const { root, byZone } = useMemo(() => {
    const lmByZone = new Map<string, Texture>();
    zones.forEach((z, i) => {
      // Salinan (bukan objek dari useLoader) supaya boleh diubah di sini.
      const t = lightmaps[i]!.clone();
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
      t.channel = 1;
      t.needsUpdate = true;
      lmByZone.set(z, t);
    });
    const hd = hdMapsFrom(hdTextures, low, anisotropy);
    const cache = new Map<string, MeshStandardMaterial>();
    const matsByZone = new Map<string, MeshStandardMaterial[]>();
    const clone = gltf.scene.clone(true);
    clone.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const { zone, mode } = zoneOf(mesh);
      const geo = mesh.geometry as BufferGeometry;
      if (mode === "vertex") {
        const c = geo.getAttribute("color");
        if (c) {
          geo.setAttribute("bakedLight", c);
          geo.deleteAttribute("color");
        }
      }
      const src = mesh.material as MeshStandardMaterial;
      const key = `${zone}|${mode}|${src.name}`;
      let m = cache.get(key);
      if (!m) {
        m = buildMaterial(src, mode, lmByZone.get(zone) ?? null, quality, hd);
        cache.set(key, m);
        const list = matsByZone.get(zone) ?? [];
        list.push(m);
        matsByZone.set(zone, list);
      }
      mesh.material = m;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
    });
    return { root: clone, byZone: matsByZone };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf, lightmaps, hdTextures]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production")
      (window as unknown as { __baked: Object3D }).__baked = root;
  }, [root]);

  // Pemanasan: selagi layar loading masih menutup, semua bagian kampus
  // digambar sekali (frustum culling dimatikan), jadi shader dikompilasi dan
  // tekstur diunggah ke GPU sekarang. Tanpa ini hal itu terjadi saat pemain
  // menoleh atau masuk ruangan baru, dan layar tersendat (paling terasa di
  // laptop Windows, yang lambat mengompilasi shader).
  const warmup = useRef<{ frames: number; meshes: Object3D[] } | null>(null);
  useFrame(() => {
    const w = warmup.current;
    if (!w) return;
    w.frames -= 1;
    if (w.frames > 0) return;
    w.meshes.forEach((m) => (m.frustumCulled = true));
    warmup.current = null;
    useExplorerStore.getState().setSceneReady();
  });

  // Probe pantulan per ruangan, dibuat sekali setelah tekstur termuat. Low (HP)
  // memakai probe kecil 64 px: lantai granit dan baja tetap memantulkan ruangan.
  useEffect(() => {
    let cancelled = false;
    const size = quality === "high" ? 256 : quality === "medium" ? 128 : 64;
    const pmrem = new PMREMGenerator(gl);
    const made: { dispose: () => void }[] = [];
    // Tunggu dua frame: scene sudah tergambar sekali dengan semua tekstur.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        if (cancelled) return;
        for (const [zone, mats] of byZone) {
          const probe = probeFor(zone);
          if (!probe) continue;
          const rt = new WebGLCubeRenderTarget(size, { type: HalfFloatType });
          const cam = new CubeCamera(0.05, 300, rt);
          cam.position.copy(probe.pos);
          cam.update(gl, scene);
          const env = pmrem.fromCubemap(rt.texture).texture;
          rt.dispose();
          made.push(env);
          for (const m of mats) {
            if (m.transparent && m.opacity < 1) continue;
            m.envMap = env;
            if (probe.min && probe.max)
              m.userData.bakedBox = { pos: probe.pos, min: probe.min, max: probe.max };
            m.needsUpdate = true;
          }
        }
        pmrem.dispose();
        if (process.env.NODE_ENV !== "production")
          (window as unknown as { __probes: boolean }).__probes = true;
        // Material sudah lengkap (envMap terpasang): mulai pemanasan.
        const meshes: Object3D[] = [];
        root.traverse((o) => {
          if ((o as Mesh).isMesh && o.frustumCulled) {
            o.frustumCulled = false;
            meshes.push(o);
          }
        });
        warmup.current = { frames: 2, meshes };
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      made.forEach((d) => d.dispose());
      const w = warmup.current;
      if (w) w.meshes.forEach((m) => (m.frustumCulled = true));
      warmup.current = null;
    };
  }, [byZone, gl, scene, quality, root]);

  return <primitive object={root} />;
}
