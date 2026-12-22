"""Langkah 1: ekspor gedung kampus dari file Blender ke GLB + kotak tabrakan.

Yang diekspor hanya objek mesh yang TERLIHAT di dalam koleksi --collection
(koleksi yang disembunyikan, misalnya tanaman atau versi lama, dilewati).
Objek digabung per material supaya browser menggambar sesedikit mungkin.

Kotak tabrakan dibuat dari bentuk yang sama: tiap bagian terpisah yang ada di
ketinggian badan pemain (0,3 sampai 1,9 m) menjadi satu persegi, jadi pemain
tidak bisa menembus dinding, kolom, atau huruf BINUS. Hanya cocok untuk bentuk
yang sejajar sumbu X/Y; skrip memberi tahu kalau ada bagian yang miring.

Blender: X = timur, Y = utara, Z = atas. Website: x = timur, z = selatan, y = atas.

Pakai: python3 -I scripts/blend/export_blend.py <file.blend> <folderKeluaran> [--collection NAMA]
"""

import argparse
import json
import os

import bpy
from mathutils import Vector

BODY_LOW = 0.3
BODY_HIGH = 1.9

ap = argparse.ArgumentParser()
ap.add_argument("blend")
ap.add_argument("out")
ap.add_argument("--collection", default="Gedung tertinggi sesuai foto")
args = ap.parse_args()
os.makedirs(args.out, exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.blend))


def find(lc, name):
    if lc.collection.name == name:
        return lc
    for child in lc.children:
        hit = find(child, name)
        if hit:
            return hit
    return None


def visible_objects(lc, out):
    if lc.exclude or lc.hide_viewport or lc.collection.hide_viewport or lc.collection.hide_render:
        print(f"  dilewati (tersembunyi): {lc.collection.name}")
        return
    for o in lc.collection.objects:
        if o.type == "MESH" and not o.hide_render and not o.hide_get():
            out[o.name] = o
    for child in lc.children:
        visible_objects(child, out)


root = find(bpy.context.view_layer.layer_collection, args.collection)
if root is None:
    raise SystemExit(f"Koleksi '{args.collection}' tidak ada di file ini")
objects: dict[str, bpy.types.Object] = {}
visible_objects(root, objects)
if not objects:
    raise SystemExit("Tidak ada objek mesh yang terlihat")

deps = bpy.context.evaluated_depsgraph_get()
by_material: dict[str, dict] = {}
colliders: list[list[float]] = []
slanted: list[str] = []


def parts(mesh):
    """Bagian terpisah (tidak berbagi vertex) sebagai kumpulan indeks poligon."""
    parent = list(range(len(mesh.vertices)))

    def top(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for p in mesh.polygons:
        first = top(p.vertices[0])
        for v in p.vertices[1:]:
            parent[top(v)] = first
    groups: dict[int, list[int]] = {}
    for p in mesh.polygons:
        groups.setdefault(top(p.vertices[0]), []).append(p.index)
    return groups.values()


for name in sorted(objects):
    obj = objects[name]
    ev = obj.evaluated_get(deps)
    mesh = ev.to_mesh()
    co = [obj.matrix_world @ v.co for v in mesh.vertices]
    flip = obj.matrix_world.determinant() < 0

    for p in mesh.polygons:
        slot = obj.material_slots[p.material_index].material if obj.material_slots else None
        mat = by_material.setdefault(
            slot.name if slot else "Tanpa material", {"mat": slot, "verts": [], "faces": []}
        )
        base = len(mat["verts"])
        ring = list(p.vertices)
        if flip:
            ring.reverse()
        mat["verts"].extend(co[i] for i in ring)
        mat["faces"].append(tuple(range(base, base + len(ring))))

    for group in parts(mesh):
        ids = {i for pi in group for i in mesh.polygons[pi].vertices}
        pts = [co[i] for i in ids]
        lo = Vector(min(v[k] for v in pts) for k in range(3))
        hi = Vector(max(v[k] for v in pts) for k in range(3))
        if hi.z <= BODY_LOW or lo.z >= BODY_HIGH:
            continue
        # Kotak lurus: semua titik di sudut persegi. Huruf bulat (B, S, U) memang
        # tidak, tetapi persegi pembungkusnya sudah pas untuk tabrakan.
        off = max(
            min(abs(v.x - lo.x), abs(v.x - hi.x)) + min(abs(v.y - lo.y), abs(v.y - hi.y))
            for v in pts
        )
        if off > 0.3 and not name.startswith("Huruf"):
            slanted.append(f"{name} (melenceng {off:.2f} m)")
        colliders.append([lo.x, hi.x, -hi.y, -lo.y])
    ev.to_mesh_clear()

# Persegi yang seluruhnya di dalam persegi lain tidak perlu dicek saat berjalan.
colliders.sort(key=lambda r: (r[1] - r[0]) * (r[3] - r[2]), reverse=True)
kept: list[list[float]] = []
for r in colliders:
    if not any(
        r[0] >= k[0] - 1e-3 and r[1] <= k[1] + 1e-3 and r[2] >= k[2] - 1e-3 and r[3] <= k[3] + 1e-3
        for k in kept
    ):
        kept.append(r)

scene = bpy.data.scenes.new("ekspor")
bpy.context.window.scene = scene
tris = 0
for name in sorted(by_material):
    m = by_material[name]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(m["verts"], [], m["faces"])
    if m["mat"]:
        mesh.materials.append(m["mat"])
    mesh.validate()
    mesh.calc_loop_triangles()
    tris += len(mesh.loop_triangles)
    scene.collection.objects.link(bpy.data.objects.new(name, mesh))

glb = os.path.join(os.path.abspath(args.out), "campus-src.glb")
bpy.ops.export_scene.gltf(
    filepath=glb,
    export_format="GLB",
    use_active_scene=True,
    export_yup=True,
    export_apply=False,
    export_texcoords=False,
    export_normals=True,
    export_tangents=False,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_extras=False,
)
with open(os.path.join(args.out, "colliders.json"), "w") as f:
    rows = [[round(v, 2) for v in r] for r in kept]
    f.write("[\n" + ",\n".join("  " + json.dumps(r) for r in rows) + "\n]\n")

print(f"{len(objects)} objek, {len(by_material)} material, {tris} segitiga")
print(f"{len(colliders)} bagian setinggi badan -> {len(kept)} kotak tabrakan")
for s in slanted:
    print("  PERIKSA, bagian miring:", s)
