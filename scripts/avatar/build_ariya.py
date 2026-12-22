"""Bangun karakter 3D Ariya (tour guide BINUSVERSE) dari mesh dasar MakeHuman (CC0).

Pakai (dari /tmp, bukan dari folder repo, lihat README.md):
  python3 -I scripts/avatar/build_ariya.py <folder makehuman-data> <keluaran.glb> [--render folder]

Keluaran: satu GLB berisi badan, baju, sepatu, rangka, dan klip Idle, Wave, Talk.
Sumbu akhir (glTF): Y ke atas, karakter menghadap +Z, telapak kaki di y = 0.
"""

import json
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

HERE = Path(__file__).resolve().parent
argv = sys.argv[1:]
MH = Path(argv[0])
OUT = Path(argv[1]).resolve()
RENDER = Path(argv[argv.index("--render") + 1]).resolve() if "--render" in argv else None
CFG = json.loads((HERE / "ariya.json").read_text())
WORK = OUT.parent
WORK.mkdir(parents=True, exist_ok=True)


def load(p):
    return json.loads((MH / p).read_text())


# ---------------------------------------------------------------- mesh dasar
base = load("public/data/models/human_full_size.json")
V = np.array(base["vertices"], dtype=np.float64).reshape(-1, 3)
N = len(V)
rig = load("src/json/rigs/default.json")
tnames = sorted(load("src/json/targets/target-list.json")["targets"].keys())
tdata = np.memmap(
    MH / "public/data/targets/targets.bin", dtype=np.int16, mode="r", shape=(len(tnames), N * 3)
)
tindex = {n.replace("data/targets/", "").replace(".target", ""): i for i, n in enumerate(tnames)}


def target(name, w):
    if abs(w) < 1e-6:
        return
    if name not in tindex:
        raise SystemExit(f"target tidak ada: {name}")
    V[:] += np.asarray(tdata[tindex[name]], dtype=np.float64).reshape(-1, 3) * 1e-3 * w


mk = CFG["makro"]
for gender, gw in (("male", mk["gender"]), ("female", 1 - mk["gender"])):
    target(f"macrodetails/universal-{gender}-young-averagemuscle-averageweight", gw)
    for race in ("asian", "caucasian", "african"):
        target(f"macrodetails/{race}-{gender}-young", gw * mk[race])
for name, w in CFG["target"].items():
    target(name, w)


def parse_faces(d):
    """Format JSON three.js lama: segi empat bertipe 11 (posisi, material, uv)."""
    f, out, i = d["faces"], [], 0
    while i < len(f):
        t = f[i]
        n = 4 if t & 1 else 3
        vs = f[i + 1 : i + 1 + n]
        i += 1 + n
        mat = 0
        if t & 2:
            mat = f[i]
            i += 1
        uv = None
        if t & 8:
            uv = f[i : i + n]
            i += n
        assert t & ~11 == 0, t
        # Segi tiga ditulis sebagai segi empat dengan titik berulang.
        k = [j for j in range(n) if vs[j] not in vs[:j]]
        out.append(([vs[j] for j in k], mat, [uv[j] for j in k]))
    return out


def weights_of(d):
    names = [re.sub("____head$", "", b["name"]) for b in d["bones"]]
    k = d["influencesPerVertex"]
    si = np.array(d["skinIndices"]).reshape(-1, k)
    sw = np.array(d["skinWeights"], dtype=np.float64).reshape(-1, k)
    return [
        {names[a]: w for a, w in zip(si[v], sw[v]) if w > 0} for v in range(len(si))
    ]


def fit(d):
    """Posisi pakaian = titik acuan di badan (barisentris) + jarak kecil."""
    m = d["metadata"]
    ref = np.array(m["ref_vIdxs"])
    w = np.array(m["weights"])[:, :, None]
    return (V[ref] * w).sum(1) + np.array(m["offsets"])


# ------------------------------------------------- kepala manekin (tanpa wajah)
bodyFaces = [f for f in parse_faces(base) if f[1] == 0]
bodyVerts = sorted({v for f in bodyFaces for v in f[0]})
bw = weights_of(base)
FACE_BONES = re.compile(
    r"^(head|jaw|tongue|special|levator|temporalis|oris|oculi|risorius|orbicularis|eye)"
)
headW = np.zeros(N)
for v in bodyVerts:
    headW[v] = sum(w for b, w in bw[v].items() if FACE_BONES.match(b))

EGG = NECK = None
if CFG["kepala"] == "manekin":
    # Kepala asli (dengan wajah) dibuang dan diganti telur halus yang menutup
    # ujung leher. Ukurannya mengikuti tengkorak, dagu sedikit lebih sempit.
    P = V[[v for v in bodyVerts if headW[v] > 0.5]]
    top = P[:, 1].max()
    skull = P[P[:, 1] > top - 1.6]
    rx = np.percentile(np.abs(skull[:, 0]), 96) * 0.98
    rz = (skull[:, 2].max() - skull[:, 2].min()) / 2 * 0.97
    ry = 1.17
    c = np.array([0.0, top - ry, (skull[:, 2].min() + skull[:, 2].max()) / 2 + 0.02])
    rows, cols = 28, 36
    pts, faces = [], []
    for i in range(rows + 1):
        a = math.pi * i / rows
        t = max(0.0, -math.cos(a))
        for j in range(cols):
            b = 2 * math.pi * j / cols
            pts.append(c + np.array([
                rx * (1 - 0.24 * t**1.6) * math.sin(a) * math.sin(b),
                ry * math.cos(a),
                rz * (1 - 0.16 * t**2) * math.sin(a) * math.cos(b),
            ]))
    for i in range(rows):
        for j in range(cols):
            k = (j + 1) % cols
            q = [i * cols + j, (i + 1) * cols + j, (i + 1) * cols + k, i * cols + k]
            if i == 0:
                q = [q[0], q[1], q[2]]
            elif i == rows - 1:
                q = [q[0], q[1], q[3]]
            faces.append((q, 0, None))
    EGG = (np.array(pts), faces)
    # Leher: tabung halus dari dalam telur sampai pangkal leher asli.
    n0 = V[rig["joints"]["neck01____head"]].mean(0)
    n1 = np.array([0.0, c[1] - ry * 0.35, c[2] - 0.12])
    # Pangkalnya masuk ke dalam kerah, jadi tidak melebar di atas kaus.
    potong = n0[1] + 0.18
    base_ = np.array([0.0, n0[1] - 0.45, n0[2] + 0.2])
    npts, nfaces, nweights = [], [], []
    ringN, lev = 28, 9
    for i in range(lev):
        t = i / (lev - 1)
        q = base_ * (1 - t) + n1 * t
        flare = 1 + 0.1 * (1 - t) ** 2
        for j in range(ringN):
            b = 2 * math.pi * j / ringN
            npts.append(q + np.array([0.56 * flare * math.sin(b), 0, 0.6 * flare * math.cos(b)]))
            h = min(1.0, max(0.0, (t - 0.25) / 0.5))
            nweights.append({"neck01": 1 - h, "head": h} if h else {"neck01": 1.0})
    for i in range(lev - 1):
        for j in range(ringN):
            k = (j + 1) % ringN
            nfaces.append(([i * ringN + j, i * ringN + k, (i + 1) * ringN + k, (i + 1) * ringN + j], 0, None))
    NECK = (np.array(npts), nfaces, nweights)
    bodyFaces = [f for f in bodyFaces if max(V[v, 1] for v in f[0]) < potong]
    bodyVerts = sorted({v for f in bodyFaces for v in f[0]})

# --------------------------------------------------------------- skala & sumbu
# MakeHuman: desimeter, Y ke atas, menghadap +Z. Blender: meter, Z ke atas, -Y depan.
outfit = load("public/data/proxies/clothes/male_casualsuit06/male_casualsuit06.json")
shoes = load("public/data/proxies/clothes/shoes02/shoes02.json")
Pout, Psho = fit(outfit), fit(shoes)
floor = min(Psho[:, 1].min(), V[bodyVerts][:, 1].min())
puncak = EGG[0][:, 1].max() if EGG else V[bodyVerts][:, 1].max()
S = CFG["tinggi_m"] / (puncak - floor)


def bl(p):
    p = np.asarray(p)
    return np.stack([p[..., 0] * S, -p[..., 2] * S, (p[..., 1] - floor) * S], -1)


# ------------------------------------------------------------ rangka sederhana
# Tulang yang dibuang -> tulang yang menerima bobotnya.
KEEP = ["root", "spine05", "spine03", "spine01", "neck01", "head"]
for s in ("L", "R"):
    KEEP += [f"{b}.{s}" for b in (
        "clavicle", "upperarm01", "lowerarm01", "lowerarm02", "wrist",
        "upperleg01", "lowerleg01", "foot", "toe1-1",
    )]
    KEEP += [f"finger{i}-{j}.{s}" for i in range(1, 6) for j in range(1, 4)]
RB = rig["bones"]


def keeper(b):
    m = re.match(r"^toe\d-\d\.([LR])$", b)
    if m:
        return f"toe1-1.{m[1]}"
    while b not in KEEP:
        b = RB[b]["parent"]
    return b


MAP = {b: keeper(b) for b in RB}


def joint(name):
    return bl(V[rig["joints"][name]].mean(0))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
arm = bpy.data.objects.new("Rangka", bpy.data.armatures.new("Rangka"))
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
CHILD_TAIL = {  # ujung tulang gabungan = pangkal tulang berikutnya
    "spine05": "spine03", "spine03": "spine01", "spine01": "neck01", "neck01": "head",
}
for s in ("L", "R"):
    CHILD_TAIL |= {
        f"clavicle.{s}": f"upperarm01.{s}", f"upperarm01.{s}": f"lowerarm01.{s}",
        f"upperleg01.{s}": f"lowerleg01.{s}", f"lowerleg01.{s}": f"foot.{s}",
    }
for b in KEEP:
    eb = arm.data.edit_bones.new(b)
    eb.head = Vector(joint(RB[b]["head"]))
    t = CHILD_TAIL.get(b)
    eb.tail = Vector(joint(RB[t]["head"] if t else RB[b]["tail"]))
    if (eb.tail - eb.head).length < 0.01:
        eb.tail = eb.head + Vector((0, 0, 0.03))
    p = RB[b]["parent"]
    if p:
        eb.parent = arm.data.edit_bones[MAP[p]]
bpy.ops.object.mode_set(mode="OBJECT")


# -------------------------------------------------------------------- tekstur
def srgb(h):
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])


def read_image(p):
    im = bpy.data.images.load(str(MH / p))
    a = np.array(im.pixels[:], dtype=np.float32).reshape(im.size[1], im.size[0], -1)
    bpy.data.images.remove(im)
    return a


def write_image(name, rgb):
    h, w = rgb.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=False)
    a = np.ones((h, w, 4), dtype=np.float32)
    a[..., :3] = np.clip(rgb, 0, 1)
    im.pixels = a.ravel().tolist()
    im.filepath_raw = str(WORK / f"{name}.png")
    im.file_format = "PNG"
    im.save()
    return im


C = {k: srgb(v) for k, v in CFG["warna"].items()}
cb = "public/data/proxies/clothes/male_casualsuit06/textures/male_casualsuit06"
ao = read_image(f"{cb}_ao.png")[..., :1]
nrm = read_image(f"{cb}_normal.png")[..., :3]
hh, ww = ao.shape[:2]
yy, xx = np.mgrid[0:hh, 0:ww]
vv = (yy + 0.5) / hh  # 0 = bawah gambar (sama dengan koordinat UV)
uu = (xx + 0.5) / ww
# Lipatan kain dari normal map jadi gelap-terang halus (gaya ilustrasi).
fold = 1 + 0.42 * (nrm[..., 1:2] - 0.5) + 0.2 * (nrm[..., 0:1] - 0.5)
shirt = (vv > 0.585)[..., None]
col = np.where(shirt, C["kaus"], C["celana"])
shade = 0.62 + 0.38 * np.clip(ao * 1.05, 0, 1)
# Pinggir bawah kaus dan pinggang celana di gambar AO hitam pekat; dibatasi.
outfitImg = write_image("ariya-baju", col * shade * fold)
sb = read_image("public/data/proxies/clothes/shoes02/textures/shoes02_diffuse.png")[..., :3]
lum = sb.mean(-1, keepdims=True)
detail = np.clip(0.82 + (lum - 0.3) * 0.55, 0.62, 1.06)
sole = (vv > 0.74)[..., None]
shoeCol = np.where(sole, C["sol"], C["sepatu"])
shoeImg = write_image("ariya-sepatu", shoeCol * detail)


def lin(c):
    return [*(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)), 1.0]


def material(name, color=None, image=None, rough=0.8):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = 0
    if color is not None:
        b.inputs["Base Color"].default_value = lin(color)
    if image is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = image
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m


# ------------------------------------------------------------------- obyek mesh
def make(name, P, faces, uvs, weights, mat, drop=frozenset()):
    faces = [f for f in faces if not all(v in drop for v in f[0])]
    used = sorted({v for f in faces for v in f[0]})
    idx = {v: i for i, v in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in P[used]], [], [[idx[v] for v in f[0]] for f in faces])
    if uvs is not None:
        layer = me.uv_layers.new(name="UV")
        k = 0
        for f in faces:
            for u in f[2]:
                layer.data[k].uv = uvs[u]
                k += 1
    me.materials.append(mat)
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    groups = {}
    for v in used:
        acc = {}
        for b, w in weights[v].items():
            acc[MAP[b]] = acc.get(MAP[b], 0) + w
        best = sorted(acc.items(), key=lambda t: -t[1])[:4]
        tot = sum(w for _, w in best) or 1
        for b, w in best:
            groups.setdefault(b, ob.vertex_groups.new(name=b) if b not in groups else None)
            groups[b].add([idx[v]], w / tot, "REPLACE")
    ob.parent = arm
    mod = ob.modifiers.new("Rangka", "ARMATURE")
    mod.object = arm
    return ob


def uv_of(d):
    return np.array(d["uvs"][0]).reshape(-1, 2)


hidden = {
    i
    for d in (outfit, shoes)
    for i, x in enumerate(d["metadata"]["deleteVerts"])
    if x
}
body = make("Badan", bl(V), bodyFaces, uv_of(base), bw, material("kulit", C["kulit"], rough=0.62), hidden)
if EGG:
    make("Kepala", bl(EGG[0]), EGG[1], None, [{"head": 1.0}] * len(EGG[0]), bpy.data.materials["kulit"])
    make("Leher", bl(NECK[0]), NECK[1], None, NECK[2], bpy.data.materials["kulit"])
    # Satu mesh kulit saja supaya satu kali gambar per frame.
    for o in scene.objects:
        o.select_set(o.name in ("Badan", "Kepala", "Leher"))
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
make("Baju", bl(Pout), parse_faces(outfit), uv_of(outfit), weights_of(outfit), material("baju", image=outfitImg, rough=0.86))
make("Sepatu", bl(Psho), parse_faces(shoes), uv_of(shoes), weights_of(shoes), material("sepatu", image=shoeImg, rough=0.6))

# ----------------------------------------------------------------------- gerak
for pb in arm.pose.bones:
    pb.rotation_mode = "QUATERNION"
REST = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
AX = {"x": Vector((1, 0, 0)), "y": Vector((0, 1, 0)), "z": Vector((0, 0, 1))}


def world(bone, turns):
    """Putaran terhadap sumbu dunia pose awal: x = kanan layar, y = belakang, z = atas."""
    q = Quaternion()
    for ax, deg in turns:
        q = Quaternion(AX[ax], math.radians(deg)) @ q
    r = REST[bone]
    return r.inverted() @ q @ r


def arm_dir(bone):
    b = arm.data.bones[bone]
    return (b.tail_local - b.head_local).normalized()


def aim(bone, direction):
    """Putaran terpendek supaya tulang menunjuk ke arah tertentu (dunia, pose awal)."""
    q = arm_dir(bone).rotation_difference(Vector(direction).normalized())
    r = REST[bone]
    return r.inverted() @ q @ r, q


def forearm(side, upper_dir, fore_dir, roll=0.0, wrist=(0, 0)):
    """Lengan: arah lengan atas dan lengan bawah dalam sumbu dunia (karakter menghadap -y)."""
    out = {}
    uq, uw = aim(f"upperarm01.{side}", upper_dir)
    out[f"upperarm01.{side}"] = uq
    # Lengan bawah ditulis dalam kerangka lengan atas yang sudah berputar.
    local = uw.inverted() @ Vector(fore_dir).normalized()
    fb = f"lowerarm01.{side}"
    q = arm_dir(fb).rotation_difference(local)
    r = REST[fb]
    out[fb] = r.inverted() @ q @ r
    tb = f"lowerarm02.{side}"
    out[tb] = Quaternion(Vector((0, 1, 0)), math.radians(roll))
    out[f"wrist.{side}"] = Quaternion(Vector((1, 0, 0)), math.radians(wrist[0])) @ Quaternion(
        Vector((0, 0, 1)), math.radians(wrist[1])
    )
    return out


def fingers(side, curl, thumb=12, spread=0):
    out = {}
    sgn = 1 if side == "L" else -1
    for i in range(1, 6):
        for j in range(1, 4):
            b = f"finger{i}-{j}.{side}"
            a = arm_dir(b)
            if i == 1:
                out[b] = Quaternion()
                continue
            # Sumbu tekuk = tegak lurus jari dan punggung tangan.
            across = arm_dir(f"finger2-1.{side}").cross(PALM[side]).normalized()
            q = Quaternion(across, math.radians(curl * (0.7 if j == 1 else 1.0) * (1 + 0.08 * (i - 2))))
            r = REST[b]
            out[b] = r.inverted() @ q @ r
    return out


PALM = {}
for s in ("L", "R"):
    a = arm.data.bones[f"finger2-1.{s}"].head_local - arm.data.bones[f"wrist.{s}"].head_local
    b = arm.data.bones[f"finger5-1.{s}"].head_local - arm.data.bones[f"wrist.{s}"].head_local
    n = a.cross(b).normalized()
    PALM[s] = n if s == "R" else -n


def clip(name, seconds, pose, step=3):
    """pose(t 0..1) -> {tulang: Quaternion}, dan 'loc' untuk geser pinggul."""
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    if hasattr(arm.animation_data, "action_slot") and act.slots:
        arm.animation_data.action_slot = act.slots[0]
    frames = round(seconds * 30)
    last = {}
    for f in range(0, frames + 1, step):
        p = pose(f / frames)
        for pb in arm.pose.bones:
            q = p.get(pb.name, Quaternion())
            if pb.name in last and last[pb.name].dot(q) < 0:
                q = -q
            last[pb.name] = q
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=f)
        r = arm.pose.bones["root"]
        r.location = REST["root"].inverted() @ Vector(p.get("loc", (0, 0, 0)))
        r.keyframe_insert("location", frame=f)
    act.frame_range = (0, frames)
    return act


sin, pi = math.sin, math.pi


def mix(a, b, k):
    out = {}
    for n in set(a) | set(b):
        if n == "loc":
            out[n] = tuple(x * (1 - k) + y * k for x, y in zip(a.get(n, (0, 0, 0)), b.get(n, (0, 0, 0))))
        else:
            out[n] = a.get(n, Quaternion()).slerp(b.get(n, Quaternion()), k)
    return out


LEG_CLOSE = 7.5  # derajat


def stand(t, cycles=1):
    """Berdiri santai: napas, berat badan berpindah sedikit, tangan di samping."""
    w = 2 * pi * t * cycles
    br = sin(w)
    sw = sin(w)
    p = {
        "loc": (0.006 * sw, 0, -0.004 - 0.002 * br),
        "spine05": world("spine05", [("y", -0.7 * sw)]),
        "spine03": world("spine03", [("x", 0.6 * br)]),
        "spine01": world("spine01", [("x", -1.0 * br - 1), ("y", 0.7 * sw)]),
        "neck01": world("neck01", [("x", 3 + 0.4 * br)]),
        "head": world("head", [("x", -2 + 0.6 * sin(w + 1)), ("z", 2.0 * sin(w + 0.6))]),
        "clavicle.L": world("clavicle.L", [("y", 5 + 0.5 * br)]),
        "clavicle.R": world("clavicle.R", [("y", -5 - 0.5 * br)]),
    }
    for s, m in (("L", 1), ("R", -1)):
        p |= forearm(s, (0.2 * m, 0.05 + 0.01 * br, -1), (0.1 * m, -0.26 - 0.015 * br, -1), roll=0, wrist=(0, 0))
        p |= fingers(s, 20)
        # Kaki dirapatkan dari pose A; telapak diputar balik supaya tetap rata.
        close = LEG_CLOSE * m
        p[f"upperleg01.{s}"] = world(f"upperleg01.{s}", [("y", close + 0.4 * sw)])
        p[f"foot.{s}"] = world(f"foot.{s}", [("y", -close - 0.4 * sw)])
    return p


def smooth(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def envelope(t, a, b):
    return smooth(t / a) * smooth((1 - t) / b)


def wave(t):
    p = stand(t)
    k = envelope(t, 0.2, 0.22)
    s = sin(2 * pi * 4 * t)
    up = dict(p)
    up |= forearm("R", (-0.62, -0.34, -0.62), (-0.22 - 0.2 * s, -0.3, 1.0), roll=0, wrist=(0, 0))
    up |= fingers("R", 5)
    up["head"] = world("head", [("x", -3), ("y", -4)])
    up["spine01"] = world("spine01", [("x", -2), ("y", 2)])
    return mix(p, up, k)


def talk(t):
    p = stand(t, 2)
    w = 2 * pi * t
    a, b = sin(w * 2), sin(w * 3 + 0.8)
    g = dict(p)
    g |= forearm("R", (-0.30 - 0.05 * a, -0.16 - 0.06 * a, -1), (0.02 - 0.22 * a, -1.0, 0.22 + 0.2 * b), roll=0)
    g |= forearm("L", (0.30 - 0.05 * b, -0.14 + 0.05 * b, -1), (-0.05 - 0.2 * b, -1.0, 0.10 - 0.18 * a), roll=0)
    g |= fingers("R", 14 + 6 * a)
    g |= fingers("L", 16 + 6 * b)
    g["head"] = world("head", [("x", -1 + 2.4 * sin(w * 4)), ("z", 4 * sin(w)), ("y", 2 * sin(w * 2))])
    g["spine01"] = world("spine01", [("x", -1 - 0.8 * a), ("z", 2.5 * sin(w))])
    return g


CLIPS = [clip("Idle", 5, stand), clip("Wave", 3, wave), clip("Talk", 7, talk)]

if RENDER:
    RENDER.mkdir(parents=True, exist_ok=True)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.device = "CPU"
    scene.render.resolution_x, scene.render.resolution_y = 420, 760
    scene.world = bpy.data.worlds.new("w")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.8, 0.86, 1)
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN"))
    sun.data.energy = 2.4
    sun.data.angle = 0.3
    sun.rotation_euler = (0.8, 0.2, 0.5)
    scene.collection.objects.link(sun)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.lens = 60
    for label, act, f, az in (
        ("1-idle-depan", 0, 0, 0), ("2-idle-samping", 0, 40, 70), ("3-idle-belakang", 0, 40, 160),
        ("0-kepala", 0, 0, 35), ("4-wave", 1, 42, 15), ("5-talk-a", 2, 26, 20), ("6-talk-b", 2, 100, -35),
    ):
        arm.animation_data.action = CLIPS[act]
        if CLIPS[act].slots:
            arm.animation_data.action_slot = CLIPS[act].slots[0]
        scene.frame_set(f)
        near = label == "0-kepala"
        r, a = (1.6 if near else 4.4), math.radians(az)
        cam.location = (math.sin(a) * r, -math.cos(a) * r, 1.5 if near else 1.15)
        d = Vector((0, 0, 1.45 if near else 0.9)) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(RENDER / f"{label}.png")
        bpy.ops.render.render(write_still=True)
    for o in (sun, cam):
        bpy.data.objects.remove(o)

scene.frame_set(0)
bpy.ops.export_scene.gltf(
    filepath=str(OUT),
    export_format="GLB",
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_force_sampling=True,
    export_frame_step=3,
    export_optimize_animation_size=True,
    export_yup=True,
    export_apply=False,
    export_tangents=False,
    export_skins=True,
)
tri = sum(len(p.vertices) - 2 for o in scene.objects if o.type == "MESH" for p in o.data.polygons)
print("SELESAI", OUT, "tulang", len(arm.data.bones), "segitiga", tri, "byte", OUT.stat().st_size)
