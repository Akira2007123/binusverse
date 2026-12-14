import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Scene,
  type Texture,
} from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bakeZoneAt } from "./zones";

/**
 * Langkah 1 pipeline bake (lihat scripts/bake/README.md): ubah kampus yang
 * dibangun dari kode menjadi GLB datar untuk Blender.
 * - Semua instance dipecah jadi mesh biasa (tiap kursi butuh ruang lightmap sendiri).
 * - Ulangan tekstur (repeat) dimasukkan ke UV, jadi satu material cukup untuk
 *   semua permukaan granit, keramik, dan seterusnya.
 * - Tekstur tidak ikut diekspor: material hanya membawa jenis permukaannya
 *   (userData.surf). Tekstur HD dipasang lagi saat runtime.
 * - Mesh dikelompokkan per zona bake dan per material.
 */

type MatInfo = {
  key: string;
  color: Color;
  roughness: number;
  metalness: number;
  emissive: Color;
  emissiveIntensity: number;
  opacity: number;
  doubleSide: boolean;
  surf?: string;
  normal?: boolean;
  sign?: {
    text: string;
    fg: string;
    bg: string;
    kind?: "poster" | "screen" | "mural" | "perf" | "bold" | "concrete";
  };
  envMapIntensity: number;
  /** Paksa cahaya per vertex saat bake (duct, pipa, balok, ubin lepas). */
  vlight?: boolean;
};

const hex = (c: Color) => c.getHexString();
const r2 = (n: number) => Math.round(n * 100) / 100;

function infoOf(m: MeshStandardMaterial, tint: Color | null): MatInfo {
  const color = m.color.clone();
  if (tint) color.multiply(tint);
  const map = m.map as Texture | null;
  const surf = map?.userData?.surf as string | undefined;
  const sign = map?.userData?.sign as MatInfo["sign"];
  const emissiveIntensity = m.emissiveIntensity ?? 1;
  const emissive = m.emissive.clone();
  const lit = emissive.r + emissive.g + emissive.b > 0.001 && emissiveIntensity > 0;
  const opacity = m.transparent ? m.opacity : 1;
  const info: MatInfo = {
    key: "",
    color,
    roughness: r2(m.roughness),
    metalness: r2(m.metalness),
    emissive: lit ? emissive : new Color(0),
    emissiveIntensity: lit ? r2(emissiveIntensity) : 0,
    opacity: r2(opacity),
    doubleSide: m.side === DoubleSide,
    surf,
    normal: Boolean(m.normalMap),
    sign,
    envMapIntensity: r2(m.envMapIntensity ?? 1),
    vlight: Boolean(m.userData?.vlight),
  };
  info.key = [
    surf ?? (sign ? `sign-${sign.text}` : "plain"),
    hex(color),
    info.roughness,
    info.metalness,
    lit ? `${hex(emissive)}x${info.emissiveIntensity}` : "",
    info.opacity < 1 ? `a${info.opacity}` : "",
    info.doubleSide ? "ds" : "",
    info.envMapIntensity !== 1 ? `e${info.envMapIntensity}` : "",
    info.vlight ? "vl" : "",
  ]
    .filter(Boolean)
    .join("_");
  return info;
}

/** Hanya posisi, normal, dan UV (repeat/offset tekstur dimasukkan ke UV). */
function cleanGeometry(src: BufferGeometry, world: Matrix4, map: Texture | null): BufferGeometry {
  let g = src.index ? src.toNonIndexed() : src.clone();
  const out = new BufferGeometry();
  out.setAttribute("position", g.getAttribute("position").clone());
  const n = g.getAttribute("normal");
  if (n) out.setAttribute("normal", n.clone());
  const uv = g.getAttribute("uv");
  const count = out.getAttribute("position").count;
  const uvs = new Float32Array(count * 2);
  if (uv) {
    const rx = map ? map.repeat.x : 1;
    const ry = map ? map.repeat.y : 1;
    const ox = map ? map.offset.x : 0;
    const oy = map ? map.offset.y : 0;
    for (let i = 0; i < count; i++) {
      uvs[i * 2] = uv.getX(i) * rx + ox;
      uvs[i * 2 + 1] = uv.getY(i) * ry + oy;
    }
  }
  out.setAttribute("uv", new BufferAttribute(uvs, 2));
  out.applyMatrix4(world);
  if (!n) out.computeVertexNormals();
  g.dispose();
  g = out;
  return g;
}

type Bucket = { zone: string; info: MatInfo; geos: BufferGeometry[] };

export async function exportCampus(root: Object3D): Promise<ArrayBuffer> {
  root.updateMatrixWorld(true);
  const buckets = new Map<string, Bucket>();
  const add = (geo: BufferGeometry, info: MatInfo) => {
    geo.computeBoundingBox();
    const zone = bakeZoneAt(geo.boundingBox!);
    const k = `${zone}|${info.key}`;
    let b = buckets.get(k);
    if (!b) buckets.set(k, (b = { zone, info, geos: [] }));
    b.geos.push(geo);
  };

  const m4 = new Matrix4();
  const tint = new Color();
  root.traverseVisible((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
      MeshStandardMaterial | undefined;
    if (!mat || !("roughness" in mat)) return;
    if (mat.visible === false) return;
    const map = (mat.map as Texture | null) ?? null;
    if ((mesh as InstancedMesh).isInstancedMesh) {
      const im = mesh as InstancedMesh;
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m4);
        m4.premultiply(im.matrixWorld);
        if (im.instanceColor) im.getColorAt(i, tint);
        add(cleanGeometry(im.geometry, m4, map), infoOf(mat, im.instanceColor ? tint : null));
      }
    } else {
      add(cleanGeometry(mesh.geometry, mesh.matrixWorld, map), infoOf(mat, null));
    }
  });

  const scene = new Scene();
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    const i = b.info;
    const mat = new MeshStandardMaterial({
      name: i.key,
      color: i.color,
      roughness: i.roughness,
      metalness: i.metalness,
      emissive: i.emissive,
      emissiveIntensity: i.emissiveIntensity || 1,
      transparent: i.opacity < 1,
      opacity: i.opacity,
      side: i.doubleSide ? DoubleSide : undefined,
    });
    mat.userData = {
      surf: i.surf ?? null,
      normal: i.normal ?? false,
      sign: i.sign ?? null,
      envMapIntensity: i.envMapIntensity,
      emissiveIntensity: i.emissiveIntensity,
      vlight: i.vlight ?? false,
    };
    const mesh = new Mesh(merged, mat);
    mesh.name = `${b.zone}|${i.key}`;
    mesh.userData = { zone: b.zone };
    scene.add(mesh);
  }

  const exporter = new GLTFExporter();
  const glb = (await exporter.parseAsync(scene, { binary: true })) as ArrayBuffer;
  return glb;
}
