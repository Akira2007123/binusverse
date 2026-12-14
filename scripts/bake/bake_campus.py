"""
Langkah 2 pipeline bake: Blender (modul Python `bpy`) membaca GLB dari
export.mjs, membuat UV lightmap per zona, lalu menghitung cahaya nyata
(matahari, langit, lampu plafon, pantulan antar permukaan) dengan Cycles.

Keluaran (di folder keluaran):
  campus-baked.glb      geometri per zona dengan UV kedua (lightmap)
  lm/<zona>.exr         lightmap HDR mentah (sebelum dikodekan ke webp)
  bake.json             ringkasan (ukuran atlas, skala lightmap)

Pakai:
  pip install bpy==5.3.1            (Python 3.13)
  python3 -I scripts/bake/bake_campus.py build/campus-src.glb build [--samples 128]
      [--res-scale 1] [--zones kelas,lobi]
"""

import argparse
import ctypes
import json
import math
import os
import shutil
import sys
import time

import bpy
import bmesh
from PIL import Image
import numpy as np
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("out")
ap.add_argument("--samples", type=int, default=128)
ap.add_argument("--res-scale", type=float, default=1.0)
ap.add_argument("--zones", default="")
ap.add_argument("--no-denoise", action="store_true")
# Pakai ulang lightmap dari bake sebelumnya (geometri permukaan besar harus sama),
# hanya benda kecil yang di-bake ulang. Berguna setelah mengubah aturan benda kecil.
ap.add_argument("--reuse-lightmaps", default="")
# Bersama --reuse-lightmaps: zona yang lightmap-nya tetap di-bake ulang (mis. "lift").
ap.add_argument("--rebake", default="")
args = ap.parse_args(sys.argv[1:])

# Ukuran atlas lightmap per zona (High). Kira-kira 3-7 cm per texel.
ATLAS = {
    "lobi": 4096,
    "atrium": 2048,
    "luar": 2048,
    "perpus": 4096,
    "taman": 2048,
    "koridor": 4096,
    "lift": 2048,
    "kelas": 4096,
    "fashion": 2048,
    "hi": 4096,
    "beratap": 2048,
    "dropoff": 2048,
    "aula": 2048,
    "plaza": 2048,
    "tanah": 256,
}

# Warna rata-rata tekstur prosedural (src/scene/campus/textures.ts), untuk
# pantulan warna antar permukaan saat bake.
SURF_AVG = {
    "granite": (0.29, 0.305, 0.33),
    "marble": (0.81, 0.78, 0.73),
    "tile": (0.9, 0.88, 0.84),
    "wood": (0.7, 0.53, 0.34),
    "ceiling": (0.95, 0.95, 0.93),
    "carpet": (0.47, 0.44, 0.4),
    "paving": (0.54, 0.53, 0.51),
    "grass": (0.3, 0.55, 0.23),
    "marbleWhite": (0.84, 0.84, 0.83),
    "steel": (0.45, 0.46, 0.48),
    "graniteLight": (0.62, 0.64, 0.67),
    "plaster": (0.85, 0.85, 0.84),
    "facade": (0.62, 0.65, 0.68),
    "tower": (0.55, 0.6, 0.64),
    "foliage": (0.357, 0.357, 0.357),
    "gravel": (0.432, 0.377, 0.291),
}

# Kecerahan lampu untuk bake (radiance). Lampu putih jadi sumber cahaya utama
# di dalam ruangan; layar dan lampu berwarna hanya sedikit menyinari.
LAMP_WHITE = 11.0
LAMP_BASE = 1.6  # emissiveIntensity yang setara LAMP_WHITE
LAMP_COLOR = 1.5
SUN_STRENGTH = 4.0
SUN_POS_THREE = (14.0, 30.0, 10.0)  # sama dengan directionalLight di CampusScene
SKY_COLOR = (0.55, 0.72, 0.95)
SKY_STRENGTH = 1.1
# Lightmap disimpan 8-bit sRGB: nilai 0..LM_RANGE. Runtime: lightMapIntensity = pi * LM_RANGE.
LM_RANGE = 4.0

os.makedirs(os.path.join(args.out, "lm"), exist_ok=True)
only = set(z for z in args.zones.split(",") if z)

t_start = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args.src)
scene = bpy.context.scene


def lin(c):
    return tuple(c[:3])


# ---------------------------------------------------------------- materials
def classify(mat):
    """glass | lamp | screen | solid"""
    p = mat.node_tree.nodes.get("Principled BSDF") if mat.node_tree else None
    if p is None:
        return "solid", p
    alpha = p.inputs["Alpha"].default_value
    if alpha < 0.99:
        return "glass", p
    em = p.inputs["Emission Color"].default_value
    strength = p.inputs["Emission Strength"].default_value
    lum = (em[0] + em[1] + em[2]) / 3 * strength
    if lum > 0.05:
        sat = max(em[:3]) - min(em[:3])
        return ("lamp" if sat < 0.25 and strength >= 1.0 else "screen"), p
    return "solid", p


def is_decal(mat):
    """Tulisan berlatar transparan (signTexture tanpa latar) yang menempel di
    dinding atau meja. Saat bake teks dianggap padat, jadi dinding di belakangnya
    ikut gelap dan terlihat sebagai kotak hitam di runtime."""
    sg = mat.get("sign")
    try:
        return (
            sg is not None
            and sg.get("kind") in (None, "", "bold")
            and sg.get("bg") == "rgba(0,0,0,0)"
        )
    except AttributeError:
        return False


mat_kind = {}
lamp_links = []  # dilepas lagi sebelum ekspor
decal_nodes = []  # (node tree, principled, output): disambung lagi sebelum ekspor
original = []  # (socket, nilai asli): dikembalikan sebelum ekspor GLB
for mat in bpy.data.materials:
    kind, p = classify(mat)
    mat_kind[mat.name] = kind
    if p is None:
        continue
    for name in ("Base Color", "Alpha", "Roughness", "Emission Strength", "Metallic"):
        sock = p.inputs[name]
        v = sock.default_value
        original.append((sock, tuple(v) if hasattr(v, "__len__") else v))
    surf = mat.get("surf")
    if surf in SURF_AVG:
        base = p.inputs["Base Color"].default_value
        avg = SURF_AVG[surf]
        p.inputs["Base Color"].default_value = (base[0] * avg[0], base[1] * avg[1], base[2] * avg[2], 1)
    # Logam: saat bake dianggap bukan logam supaya cahaya difus (irradiance)
    # tetap terhitung; kilau logamnya dikerjakan runtime lewat pantulan.
    p.inputs["Metallic"].default_value = 0.0
    if kind == "solid" and is_decal(mat):
        # Tulisan tempel: tembus bagi sinar bayangan dan pantulan, padat hanya
        # untuk titik bake-nya sendiri (Is Camera Ray = 1 saat bake).
        nt = mat.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output)
        lp = nt.nodes.new("ShaderNodeLightPath")
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(p.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
        decal_nodes.append((nt, p, out, (lp, tr, mix)))
    if kind == "glass":
        # Kaca meneruskan sebagian besar cahaya matahari
        p.inputs["Alpha"].default_value = 0.1
        p.inputs["Roughness"].default_value = 0.05
    elif kind == "lamp":
        # Lampu plafon hanya memancar ke bawah (seperti armatur sungguhan),
        # supaya plafon tepat di atasnya tidak ikut silau.
        # Kekuatan dari emissiveIntensity material ikut dihitung: 1.6 (lampu
        # plafon biasa) = LAMP_WHITE; lampu kecil seperti downlight diberi
        # intensitas lebih tinggi supaya cahaya totalnya tetap cukup.
        s0 = max(1.0, p.inputs["Emission Strength"].default_value)
        nt = mat.node_tree
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = -LAMP_WHITE * s0 / LAMP_BASE
        mx = nt.nodes.new("ShaderNodeMath")
        mx.operation = "MAXIMUM"
        mx.inputs[1].default_value = 0.0
        nt.links.new(geo.outputs["Normal"], sep.inputs[0])
        nt.links.new(sep.outputs["Z"], mul.inputs[0])
        nt.links.new(mul.outputs[0], mx.inputs[0])
        lamp_links.append(nt.links.new(mx.outputs[0], p.inputs["Emission Strength"]))
    elif kind == "screen":
        p.inputs["Emission Strength"].default_value = LAMP_COLOR * max(
            0.3, p.inputs["Emission Strength"].default_value
        )

print(f"[bake] tulisan tempel: {[n.name for n in bpy.data.materials if is_decal(n)]}")

# ---------------------------------------------------------------- objects per zona
def obj_kind(o):
    kinds = {mat_kind.get(m.name, "solid") for m in o.data.materials if m}
    if "glass" in kinds:
        return "glass"
    if "lamp" in kinds or "screen" in kinds:
        return "fx"
    return "solid"


groups = {}
fx = []
for o in list(bpy.data.objects):
    if o.type != "MESH":
        continue
    zone = o.name.split("|")[0]
    k = obj_kind(o)
    if k != "solid":
        fx.append(o)
        continue
    groups.setdefault(zone, []).append(o)


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    return o


def weld_and_shade(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()
    # Normal halus hanya di bawah 35 derajat: kotak tetap bersudut tegas
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))


PROP_MAX_DIM = 1.6  # meter: meja panjang dan rak tetap memakai lightmap
PROP_MAX_AREA = 4.0  # m2
PROP_MAX_EDGE = 0.25  # meter: sisi lebih panjang dibagi supaya cahaya per vertex halus
# Benda tipis (poster, TV, pita dinding, plint, garis lantai, kusen kaca) juga
# memakai cahaya per vertex: di lightmap pulaunya terlalu sempit sehingga
# hasilnya belang setelah denoise.
THIN = 0.06  # meter: tebal maksimum benda tipis
THIN_PANEL_MAX_DIM = 2.5  # panel tipis (poster, TV); papan tulis besar tetap lightmap
STRIP_MAX_WIDTH = 0.4  # pita/plint/kusen: panjang berapa pun
STRIP_MAX_EDGE = 1.0  # meter: setelah 2 putaran, sisi yang masih lebih panjang terus dibagi


def split_props(o):
    """Pisahkan benda kecil (kursi, buku, kaki meja, semak) ke objek sendiri.
    Benda kecil mendapat cahaya per-vertex (warna vertex), bukan ruang lightmap,
    supaya atlas tidak penuh oleh ribuan pulau UV mungil."""
    # Material bertanda vlight (duct, pipa, balok, ubin lepas) selalu memakai
    # cahaya per vertex: di lightmap permukaan panjang yang hanya kena cahaya
    # pantulan sering belang setelah denoise.
    vl_mats = {i for i, m in enumerate(o.data.materials) if m and m.get("vlight")}
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    seen = set()
    prop_faces = []
    for f in bm.faces:
        if f.index in seen:
            continue
        comp = []
        stack = [f]
        seen.add(f.index)
        while stack:
            cur = stack.pop()
            comp.append(cur)
            for e in cur.edges:
                for nf in e.link_faces:
                    if nf.index not in seen:
                        seen.add(nf.index)
                        stack.append(nf)
        xs = [v.co.x for c in comp for v in c.verts]
        ys = [v.co.y for c in comp for v in c.verts]
        zs = [v.co.z for c in comp for v in c.verts]
        dims = sorted((max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)))
        dim = dims[2]
        area = sum(c.calc_area() for c in comp)
        small = dim < PROP_MAX_DIM and area < PROP_MAX_AREA
        thin_panel = dims[0] < THIN and dim < THIN_PANEL_MAX_DIM and area < 2 * PROP_MAX_AREA
        strip = dims[0] < THIN and dims[1] < STRIP_MAX_WIDTH
        forced = any(c.material_index in vl_mats for c in comp)
        if small or thin_panel or strip or forced:
            prop_faces.extend(c.index for c in comp)
    bm.free()
    if not prop_faces:
        return None
    prop_set = set(prop_faces)
    p = o.copy()
    p.data = o.data.copy()
    bpy.context.scene.collection.objects.link(p)
    p.name = "P_" + o.name[2:]
    p.data.name = p.name
    for obj, drop_props in ((o, True), (p, False)):
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        kill = [f for f in bm.faces if (f.index in prop_set) == drop_props]
        bmesh.ops.delete(bm, geom=kill, context="FACES")
        bm.to_mesh(obj.data)
        bm.free()
    return p


def subdivide_long_edges(o, max_len, rounds):
    # Material bertanda flat (tirai dan helai tanaman gantung, VLIGHT_FLAT di
    # layout.ts) tidak dibagi: jumlahnya ribuan dan cahaya di ujung sudah cukup.
    flat = {i for i, m in enumerate(o.data.materials) if m and m.get("flat")}
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for _ in range(rounds):
        long_edges = [
            e
            for e in bm.edges
            if e.calc_length() > max_len
            and not any(f.material_index in flat for f in e.link_faces)
        ]
        if not long_edges:
            break
        bmesh.ops.subdivide_edges(bm, edges=long_edges, cuts=1, use_grid_fill=True)
    bm.to_mesh(o.data)
    bm.free()


CEILINGS = {
    "kelas": 3.5,
    "koridor": 3.2,
    "lift": 3.4,
    "perpus": 3.4,
    "lobi": 6.0,
    "hi": 4.2,
    "fashion": 6.6,
    "aula": 3.6,
}


def cull_hidden(o, zone):
    """Buang sisi yang tidak pernah terlihat: alas benda yang menempel di lantai
    dan puncak dinding yang menempel di plafon. Ruang lightmap jadi lebih lega
    dan tidak ada pulau gelap yang merembes ke pulau di sebelahnya."""
    ceil = CEILINGS.get(zone)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    kill = []
    for f in bm.faces:
        n = f.normal
        c = f.calc_center_median()
        if n.z < -0.9 and c.z < 0.015 and zone != "tanah":
            kill.append(f)
        elif ceil is not None and n.z > 0.9 and abs(c.z - ceil) < 0.02:
            kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.to_mesh(o.data)
    bm.free()
    return len(kill)


zone_objs = {}
prop_objs = {}
for zone, objs in groups.items():
    o = join(objs, f"Z_{zone}")
    weld_and_shade(o)
    print(f"[bake] {zone}: {cull_hidden(o, zone)} sisi tersembunyi dibuang")
    p = split_props(o)
    if p is not None:
        subdivide_long_edges(p, PROP_MAX_EDGE, rounds=2)
        # Pita, plint, dan kusen yang panjang: dibagi terus sampai sekitar 1 m.
        subdivide_long_edges(p, STRIP_MAX_EDGE, rounds=8)
        # Benda kecil (semak, kaki kursi bulat) dihaluskan sampai 60 derajat;
        # kotak 90 derajat tetap bersudut tegas.
        bpy.ops.object.select_all(action="DESELECT")
        p.select_set(True)
        bpy.context.view_layer.objects.active = p
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(60))
        prop_objs[zone] = p
    if len(o.data.polygons):
        zone_objs[zone] = o
    else:
        bpy.data.objects.remove(o)

fx_obj = join(fx, "FX") if fx else None
if fx_obj:
    weld_and_shade(fx_obj)


# ---------------------------------------------------------------- UV lightmap
def make_lightmap_uv(o, res):
    me = o.data
    uv = me.uv_layers.get("lightmap") or me.uv_layers.new(name="lightmap")
    me.uv_layers.active = uv
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False
    )
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=6.0 / res)
    bpy.ops.object.mode_set(mode="OBJECT")
    # UV pertama (tekstur) tetap jadi TEXCOORD_0
    me.uv_layers.active = me.uv_layers[0]
    me.uv_layers[0].active_render = True


# ---------------------------------------------------------------- lighting
world = bpy.data.worlds.new("sky")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (*SKY_COLOR, 1)
bg.inputs["Strength"].default_value = SKY_STRENGTH

sun_data = bpy.data.lights.new("sun", "SUN")
sun_data.energy = SUN_STRENGTH
sun_data.angle = math.radians(1.2)
sun_data.color = (1.0, 0.96, 0.9)
sun = bpy.data.objects.new("sun", sun_data)
scene.collection.objects.link(sun)
x, y, z = SUN_POS_THREE
to_sun = Vector((x, -z, y)).normalized()  # three (Y atas) -> Blender (Z atas)
sun.rotation_euler = (-to_sun).to_track_quat("-Z", "Y").to_euler()

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = args.samples
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 2
scene.cycles.transparent_max_bounces = 8
scene.cycles.sample_clamp_indirect = 8.0
scene.render.threads_mode = "AUTO"
scene.render.bake.margin = 12
scene.render.bake.margin_type = "EXTEND"
scene.render.bake.use_clear = True


# ---------------------------------------------------------------- OIDN (denoise lightmap)
class Oidn:
    def __init__(self):
        import glob

        import bpy as _b

        roots = [os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(_b.__file__))))]
        roots += [os.path.join(p, "bpy") for p in sys.path if p.endswith("-packages")]
        libs = [g for r in roots for g in glob.glob(os.path.join(r, "lib", "libOpenImageDenoise.so*"))]
        if not libs:
            raise RuntimeError("libOpenImageDenoise tidak ditemukan")
        self.l = ctypes.CDLL(sorted(libs, key=len)[0])
        L = self.l
        L.oidnNewDevice.restype = ctypes.c_void_p
        L.oidnNewDevice.argtypes = [ctypes.c_int]
        L.oidnCommitDevice.argtypes = [ctypes.c_void_p]
        L.oidnNewFilter.restype = ctypes.c_void_p
        L.oidnNewFilter.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
        L.oidnSetSharedFilterImage.argtypes = [
            ctypes.c_void_p, ctypes.c_char_p, ctypes.c_void_p, ctypes.c_int,
            ctypes.c_size_t, ctypes.c_size_t, ctypes.c_size_t, ctypes.c_size_t, ctypes.c_size_t,
        ]
        L.oidnSetFilterBool.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_bool]
        L.oidnCommitFilter.argtypes = [ctypes.c_void_p]
        L.oidnExecuteFilter.argtypes = [ctypes.c_void_p]
        L.oidnGetDeviceError.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_char_p)]
        L.oidnGetDeviceError.restype = ctypes.c_int
        self.dev = L.oidnNewDevice(1)  # CPU
        L.oidnCommitDevice(self.dev)

    def run(self, rgb, kind, albedo=None, normal=None):
        h, w, _ = rgb.shape
        src = np.ascontiguousarray(rgb, dtype=np.float32)
        out = np.zeros_like(src)
        L = self.l
        f = L.oidnNewFilter(self.dev, kind.encode())
        L.oidnSetSharedFilterImage(f, b"color", src.ctypes.data, 3, w, h, 0, 0, 0)
        L.oidnSetSharedFilterImage(f, b"output", out.ctypes.data, 3, w, h, 0, 0, 0)
        keep = []
        for name, aux in ((b"albedo", albedo), (b"normal", normal)):
            if aux is not None:
                a = np.ascontiguousarray(aux, dtype=np.float32)
                keep.append(a)
                L.oidnSetSharedFilterImage(f, name, a.ctypes.data, 3, w, h, 0, 0, 0)
        if kind == "RT":
            L.oidnSetFilterBool(f, b"hdr", True)
        L.oidnCommitFilter(f)
        L.oidnExecuteFilter(f)
        msg = ctypes.c_char_p()
        err = L.oidnGetDeviceError(self.dev, ctypes.byref(msg))
        if err:
            raise RuntimeError(f"OIDN {kind}: {msg.value}")
        return out


oidn = None
if not args.no_denoise:
    try:
        oidn = Oidn()
    except Exception as e:  # noqa: BLE001
        print("OIDN tidak tersedia:", e)


def denoise(rgb, albedo=None, normal=None):
    """Denoise lightmap. albedo = warna acak per bagian benda dan normal = arah
    permukaan, supaya denoiser tidak mencampur pulau UV yang bersebelahan."""
    if oidn is None:
        return rgb
    for kind, a, n in (("RT", albedo, normal), ("RT", None, None)):
        try:
            return oidn.run(rgb, kind, a, n)
        except Exception as e:  # noqa: BLE001
            print("denoise gagal", kind, e)
    return rgb


AUX_MAT = bpy.data.materials.new("__aux")
AUX_MAT.use_nodes = True
_nt = AUX_MAT.node_tree
_nt.nodes.clear()
_attr = _nt.nodes.new("ShaderNodeAttribute")
_attr.attribute_name = "aux_id"
_em = _nt.nodes.new("ShaderNodeEmission")
_out = _nt.nodes.new("ShaderNodeOutputMaterial")
_nt.links.new(_attr.outputs["Color"], _em.inputs["Color"])
_nt.links.new(_em.outputs[0], _out.inputs["Surface"])
_aux_img_node = _nt.nodes.new("ShaderNodeTexImage")


def aux_images(o, res):
    """Gambar bantu denoise di ruang lightmap: id bagian benda dan normal."""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    part = [-1] * len(bm.faces)
    pid = 0
    for f in bm.faces:
        if part[f.index] >= 0:
            continue
        stack = [f]
        part[f.index] = pid
        while stack:
            cur = stack.pop()
            for e in cur.edges:
                for nf in e.link_faces:
                    if part[nf.index] < 0:
                        part[nf.index] = pid
                        stack.append(nf)
        pid += 1
    bm.free()
    cols = np.random.default_rng(7).random((max(pid, 1), 3)) * 0.8 + 0.1
    d = o.copy()
    d.data = o.data.copy()
    bpy.context.scene.collection.objects.link(d)
    attr = d.data.color_attributes.new("aux_id", "FLOAT_COLOR", "CORNER")
    loop_poly = np.zeros(len(d.data.loops), np.int64)
    for poly in d.data.polygons:
        loop_poly[poly.loop_start : poly.loop_start + poly.loop_total] = poly.index
    rgba = np.ones((len(d.data.loops), 4), np.float32)
    rgba[:, :3] = cols[np.array(part)[loop_poly]]
    attr.data.foreach_set("color", rgba.ravel())
    d.data.materials.clear()
    d.data.materials.append(AUX_MAT)
    for poly in d.data.polygons:
        poly.material_index = 0
    out = []
    for kind in ("EMIT", "NORMAL"):
        img = bpy.data.images.new(f"aux_{kind}", res, res, float_buffer=True, alpha=False)
        img.colorspace_settings.name = "Non-Color"
        _aux_img_node.image = img
        _nt.nodes.active = _aux_img_node
        bpy.ops.object.select_all(action="DESELECT")
        d.select_set(True)
        bpy.context.view_layer.objects.active = d
        samples = scene.cycles.samples
        scene.cycles.samples = 1
        if kind == "EMIT":
            bpy.ops.object.bake(type="EMIT", uv_layer="lightmap", margin=12, target="IMAGE_TEXTURES")
        else:
            bpy.ops.object.bake(
                type="NORMAL", normal_space="OBJECT", uv_layer="lightmap", margin=12, target="IMAGE_TEXTURES"
            )
        scene.cycles.samples = samples
        px = np.array(img.pixels[:], dtype=np.float32).reshape(res, res, 4)[:, :, :3]
        if kind == "NORMAL":
            px = px * 2 - 1
        out.append(px)
        bpy.data.images.remove(img)
    bpy.data.objects.remove(d)
    return out


def srgb(x):
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(np.maximum(x, 0), 1 / 2.4) - 0.055)


def encode(px, zone, res):
    """Lightmap HDR -> webp 8-bit sRGB (baris atas = v atas, sesuai konvensi glTF)."""
    v = np.clip(px / LM_RANGE, 0, 1)
    v = np.flipud(srgb(v))
    im = Image.fromarray((v * 255 + 0.5).astype(np.uint8), "RGB")
    for size in sorted({res, max(64, res // 2)}):
        out = im if size == res else im.resize((size, size), Image.LANCZOS)
        out.save(os.path.join(args.out, "lm", f"{zone}-{size}.webp"), quality=88, method=6)


# ---------------------------------------------------------------- bake per zona
summary = {"range": LM_RANGE, "zones": {}}
for zone, o in zone_objs.items():
    res = max(128, int(ATLAS.get(zone, 1024) * args.res_scale))
    t0 = time.time()
    make_lightmap_uv(o, res)
    if only and zone not in only:
        summary["zones"][zone] = {"size": res, "baked": False}
        continue
    if args.reuse_lightmaps and zone not in args.rebake.split(","):
        prev = json.load(open(os.path.join(args.reuse_lightmaps, "bake.json")))["zones"][zone]
        assert prev["size"] == res, f"ukuran lightmap {zone} berbeda"
        for f in os.listdir(os.path.join(args.reuse_lightmaps, "lm")):
            if f.startswith(zone + "-") or f == zone + ".exr":
                shutil.copy(os.path.join(args.reuse_lightmaps, "lm", f), os.path.join(args.out, "lm", f))
        summary["zones"][zone] = prev
        print(f"[bake] {zone} lightmap dipakai ulang")
        continue
    img = bpy.data.images.new(f"lm_{zone}", res, res, float_buffer=True, alpha=False)
    img.colorspace_settings.name = "Non-Color"
    for mat in o.data.materials:
        nt = mat.node_tree
        node = nt.nodes.get("__bake") or nt.nodes.new("ShaderNodeTexImage")
        node.name = "__bake"
        node.image = img
        nt.nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(
        type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        uv_layer="lightmap",
        margin=12,
        target="IMAGE_TEXTURES",
    )
    px = np.array(img.pixels[:], dtype=np.float32).reshape(res, res, 4)[:, :, :3]
    alb, nrm = aux_images(o, res)
    px = denoise(px, alb, nrm)
    full = np.concatenate([px, np.ones((res, res, 1), np.float32)], axis=2)
    img.pixels.foreach_set(full.ravel())
    img.filepath_raw = os.path.join(args.out, "lm", f"{zone}.exr")
    img.file_format = "OPEN_EXR"
    img.save()
    encode(px, zone, res)
    summary["zones"][zone] = {
        "size": res,
        "baked": True,
        "seconds": round(time.time() - t0, 1),
        "p99": float(np.percentile(px, 99)),
    }
    print(f"[bake] {zone} {res}px {time.time() - t0:.1f}s p99={summary['zones'][zone]['p99']:.2f}")
    for mat in o.data.materials:
        n = mat.node_tree.nodes.get("__bake")
        if n:
            mat.node_tree.nodes.remove(n)

# ---------------------------------------------------------------- benda kecil: cahaya per vertex
for zone, p in prop_objs.items():
    if only and zone not in only:
        continue
    t0 = time.time()
    me = p.data
    attr = me.color_attributes.get("bake") or me.color_attributes.new("bake", "FLOAT_COLOR", "CORNER")
    me.color_attributes.active_color = attr
    bpy.ops.object.select_all(action="DESELECT")
    p.select_set(True)
    bpy.context.view_layer.objects.active = p
    prev = scene.cycles.samples
    scene.cycles.samples = max(prev, 256)
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
    scene.cycles.samples = prev
    data = np.zeros(len(attr.data) * 4, np.float32)
    attr.data.foreach_get("color", data)
    data = data.reshape(-1, 4)
    data[:, :3] = np.clip(data[:, :3] / LM_RANGE, 0, 1)
    data[:, 3] = 1
    attr.data.foreach_set("color", data.ravel())
    print(f"[bake] {zone} props {len(me.polygons)} faces {time.time() - t0:.1f}s")

# ---------------------------------------------------------------- ekspor GLB
# Kembalikan material ke nilai asli (warna rata-rata dan lampu terang hanya untuk bake).
for link in lamp_links:
    link.id_data.links.remove(link)
for nt, p, out, extra in decal_nodes:
    nt.links.new(p.outputs[0], out.inputs["Surface"])
    for n in extra:
        nt.nodes.remove(n)
print(f"[bake] {len(decal_nodes)} material tulisan tempel dibuat tembus bayangan")
for sock, v in original:
    sock.default_value = v
bpy.ops.object.select_all(action="DESELECT")
for o in list(zone_objs.values()) + list(prop_objs.values()) + ([fx_obj] if fx_obj else []):
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(args.out, "campus-baked.glb"),
    export_format="GLB",
    use_selection=True,
    export_texcoords=True,
    export_normals=True,
    export_extras=True,
    export_materials="EXPORT",
    export_image_format="NONE",
    export_yup=True,
    export_apply=False,
    export_lights=False,
    export_cameras=False,
    export_vertex_color="ACTIVE",
    export_all_vertex_colors=False,
    export_active_vertex_color_when_no_material=True,
)
summary["seconds"] = round(time.time() - t_start, 1)
with open(os.path.join(args.out, "bake.json"), "w") as f:
    json.dump(summary, f, indent=2)
print("[bake] selesai", summary["seconds"], "s")
