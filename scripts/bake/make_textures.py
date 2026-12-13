"""
Tekstur PBR HD buatan sendiri (tanpa unduhan, bebas lisensi): Blender membuat
pola prosedural yang bisa diulang tanpa sambungan (noise 4D di atas torus),
lalu di-bake ke gambar warna (albedo), kekasaran (roughness), dan normal map.

Keluaran: public/textures/<jenis>/{albedo,normal,rough}-<ukuran>.webp
Ukuran 1024 (High/Medium) dan 512 (Low).

Pakai: python3 -I scripts/bake/make_textures.py [folderKeluaran] [--only granite,tile] [--size 1024]

Skala tiap jenis sama dengan tekstur canvas lama (src/scene/campus/textures.ts):
satu gambar = satu ulangan `tile` meter, granit/keramik/plafon berisi 2x2 ubin.
"""

import argparse
import math
import os
import sys

import bpy
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("out", nargs="?", default="public/textures")
ap.add_argument("--only", default="")
ap.add_argument("--size", type=int, default=1024)
ap.add_argument("--samples", type=int, default=8)
args = ap.parse_args(sys.argv[1:])
only = set(x for x in args.only.split(",") if x)

TAU = math.tau


def srgb2lin(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


class G:
    """Pembantu kecil untuk menyusun node shader."""

    def __init__(self, mat):
        self.nt = mat.node_tree
        self.nt.nodes.clear()
        self.out = self.nt.nodes.new("ShaderNodeOutputMaterial")
        self.bsdf = self.nt.nodes.new("ShaderNodeBsdfPrincipled")
        self.link(self.bsdf.outputs[0], self.out.inputs["Surface"])
        tc = self.nt.nodes.new("ShaderNodeTexCoord")
        sep = self.nt.nodes.new("ShaderNodeSeparateXYZ")
        self.link(tc.outputs["UV"], sep.inputs[0])
        self.u = sep.outputs["X"]
        self.v = sep.outputs["Y"]

    def link(self, a, b):
        self.nt.links.new(a, b)

    def val(self, x):
        if isinstance(x, (int, float)):
            n = self.nt.nodes.new("ShaderNodeValue")
            n.outputs[0].default_value = x
            return n.outputs[0]
        return x

    def math(self, op, a, b=None, clamp=False):
        n = self.nt.nodes.new("ShaderNodeMath")
        n.operation = op
        n.use_clamp = clamp
        for i, x in enumerate((a, b)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                self.link(x, n.inputs[i])
        return n.outputs[0]

    def add(self, a, b):
        return self.math("ADD", a, b)

    def mul(self, a, b):
        return self.math("MULTIPLY", a, b)

    def torus(self, R, u=None, v=None):
        """Koordinat 4D di atas torus: pola mulus dan otomatis berulang di tepi."""
        u = u or self.u
        v = v or self.v
        cu = self.mul(self.math("COSINE", self.mul(u, TAU)), R)
        su = self.mul(self.math("SINE", self.mul(u, TAU)), R)
        cv = self.mul(self.math("COSINE", self.mul(v, TAU)), R)
        sv = self.mul(self.math("SINE", self.mul(v, TAU)), R)
        c = self.nt.nodes.new("ShaderNodeCombineXYZ")
        self.link(cu, c.inputs[0])
        self.link(su, c.inputs[1])
        self.link(cv, c.inputs[2])
        return c.outputs[0], sv

    def noise(self, R, scale=1.0, detail=4.0, rough=0.5, distortion=0.0, out="Fac", u=None, v=None):
        vec, w = self.torus(R, u, v)
        n = self.nt.nodes.new("ShaderNodeTexNoise")
        n.noise_dimensions = "4D"
        self.link(vec, n.inputs["Vector"])
        self.link(w, n.inputs["W"])
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        n.inputs["Distortion"].default_value = distortion
        return n.outputs[out]

    def voronoi(self, R, scale=1.0, out="Distance", feature="F1", randomness=1.0):
        vec, w = self.torus(R)
        n = self.nt.nodes.new("ShaderNodeTexVoronoi")
        n.voronoi_dimensions = "4D"
        n.feature = feature
        self.link(vec, n.inputs["Vector"])
        self.link(w, n.inputs["W"])
        n.inputs["Scale"].default_value = scale
        n.inputs["Randomness"].default_value = randomness
        return n.outputs[out]

    def ramp(self, fac, stops, interp="LINEAR"):
        n = self.nt.nodes.new("ShaderNodeValToRGB")
        n.color_ramp.interpolation = interp
        els = n.color_ramp.elements
        while len(els) < len(stops):
            els.new(0.5)
        for el, (pos, col) in zip(els, stops):
            el.position = pos
            el.color = srgb2lin(col) if isinstance(col, str) else (col, col, col, 1)
        self.link(fac, n.inputs["Fac"])
        return n.outputs["Color"]

    def mix(self, fac, a, b, blend="MIX"):
        n = self.nt.nodes.new("ShaderNodeMix")
        n.data_type = "RGBA"
        n.blend_type = blend
        for i, (sock, x) in enumerate(((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b))):
            if isinstance(x, (int, float)) and i > 0:
                sock.default_value = (x, x, x, 1.0)
            elif isinstance(x, (int, float)):
                sock.default_value = x
            elif isinstance(x, tuple):
                sock.default_value = x
            elif isinstance(x, str):
                sock.default_value = srgb2lin(x)
            else:
                self.link(x, sock)
        return n.outputs[2]

    def tiles(self, n_tiles, grout):
        """Kisi ubin n x n: (masker nat 0..1, id acak per ubin 0..1)."""
        fu = self.math("FRACT", self.mul(self.u, n_tiles))
        fv = self.math("FRACT", self.mul(self.v, n_tiles))
        du = self.math("MINIMUM", fu, self.math("SUBTRACT", 1.0, fu))
        dv = self.math("MINIMUM", fv, self.math("SUBTRACT", 1.0, fv))
        d = self.math("MINIMUM", du, dv)
        g = grout * n_tiles / 2
        lin = self.math("SUBTRACT", 1.0, self.math("DIVIDE", d, g), clamp=True)
        mask = self.math("POWER", lin, 0.6)
        iu = self.math("FLOOR", self.mul(self.u, n_tiles))
        iv = self.math("FLOOR", self.mul(self.v, n_tiles))
        c = self.nt.nodes.new("ShaderNodeCombineXYZ")
        self.link(iu, c.inputs[0])
        self.link(iv, c.inputs[1])
        wn = self.nt.nodes.new("ShaderNodeTexWhiteNoise")
        wn.noise_dimensions = "3D"
        self.link(c.outputs[0], wn.inputs["Vector"])
        return mask, wn.outputs["Value"]

    def finish(self, color, rough, height, strength=0.4, distance=0.02):
        self.link(color, self.bsdf.inputs["Base Color"])
        self.link(self.val(rough), self.bsdf.inputs["Roughness"])
        b = self.nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = strength
        b.inputs["Distance"].default_value = distance
        self.link(self.val(height), b.inputs["Height"])
        self.link(b.outputs["Normal"], self.bsdf.inputs["Normal"])


# ------------------------------------------------------------------ resep
def granite(g, base_dark=True):
    # Granit poles (foto 18, 21): kristal kecil hitam/abu/putih, ubin 60 cm.
    cells = g.voronoi(24, scale=1.0, out="Color")
    sep = g.nt.nodes.new("ShaderNodeSeparateColor")
    g.link(cells, sep.inputs[0])
    pick = sep.outputs[0]
    if base_dark:
        stops = [(0.0, "#24272b"), (0.45, "#3c4046"), (0.75, "#5a5f66"), (0.93, "#8c9198"), (1.0, "#c9ccd0")]
    else:
        stops = [(0.0, "#7f848b"), (0.4, "#a7acb3"), (0.8, "#c3c7cc"), (0.95, "#dde0e3"), (1.0, "#f2f3f4")]
    crystals = g.ramp(pick, stops, "CONSTANT")
    fine = g.noise(40, scale=1.0, detail=2, out="Fac")
    col = g.mix(0.25, crystals, g.ramp(fine, [(0.3, stops[0][1]), (0.7, stops[2][1])]))
    cloud = g.noise(1.2, scale=1.5, detail=3)
    col = g.mix(g.mul(cloud, 0.35), col, stops[1][1], "MULTIPLY") if base_dark else g.mix(g.mul(cloud, 0.2), col, "#9da2a9")
    mask, tid = g.tiles(2, 0.004)
    col = g.mix(g.mul(tid, 0.12), col, "#000000" if base_dark else "#8f949b")
    col = g.mix(mask, col, "#16181b" if base_dark else "#6c7076")
    # Granit dipoles: sangat mengilap (pantulan pilar dan lampu, foto 18, 21)
    rough = g.add(0.05, g.add(g.mul(fine, 0.04), g.mul(mask, 0.5)))
    height = g.math("SUBTRACT", 1.0, g.mul(mask, 1.0))
    g.finish(col, rough, height, strength=0.25, distance=0.01)


def tile(g):
    # Keramik krem 60 cm (foto 15, 20, 24).
    mott = g.noise(3, scale=1.0, detail=6, rough=0.6)
    spots = g.noise(30, scale=1.0, detail=2)
    col = g.ramp(mott, [(0.3, "#ddd6ca"), (0.7, "#ebe6dc")])
    col = g.mix(g.mul(g.math("GREATER_THAN", spots, 0.68), 0.5), col, "#cfc6b7")
    mask, tid = g.tiles(2, 0.006)
    col = g.mix(g.mul(tid, 0.08), col, "#c9bfae")
    col = g.mix(mask, col, "#a99f8f")
    rough = g.add(0.22, g.add(g.mul(mott, 0.08), g.mul(mask, 0.6)))
    g.finish(col, rough, g.math("SUBTRACT", 1.0, mask), strength=0.5, distance=0.01)


def ceiling(g):
    # Plafon akustik 60 cm dengan rangka T (foto 2, 3, 14).
    pores = g.voronoi(55, scale=1.0, out="Distance")
    pits = g.math("LESS_THAN", pores, 0.18)
    tex = g.noise(10, scale=1.0, detail=4)
    col = g.ramp(tex, [(0.3, "#ecebe7"), (0.7, "#f7f6f3")])
    col = g.mix(g.mul(pits, 0.5), col, "#d6d4ce")
    mask, tid = g.tiles(2, 0.018)
    col = g.mix(g.mul(tid, 0.04), col, "#e2e0da")
    col = g.mix(mask, col, "#d0cfcb")
    rough = g.add(0.85, g.mul(mask, -0.45))
    height = g.math("SUBTRACT", 1.0, g.add(g.mul(pits, 0.3), g.mul(mask, -0.0)))
    height = g.math("SUBTRACT", height, g.mul(mask, 0.8))
    g.finish(col, rough, height, strength=0.6, distance=0.01)


def carpet(g):
    fib = g.noise(90, scale=1.0, detail=3, rough=0.7)
    fib2 = g.noise(45, scale=1.0, detail=2, distortion=0.5)
    big = g.noise(2, scale=1.0, detail=3)
    # Karpet abu kecokelatan berbintik seperti ruang IR (foto 09).
    col = g.ramp(fib, [(0.25, "#6a6157"), (0.55, "#82796d"), (0.8, "#9b9285")])
    col = g.mix(g.mul(big, 0.3), col, "#5e564c", "MULTIPLY")
    col = g.mix(0.3, col, g.ramp(fib2, [(0.3, "#6f665b"), (0.7, "#8e8578")]))
    g.finish(col, 0.97, g.add(fib, g.mul(fib2, 0.5)), strength=0.9, distance=0.02)


def wood(g):
    # Kayu terang (meja, loker, portal): serat memanjang searah u.
    stretch = g.mul(g.v, 1.0)
    grain = g.noise(5, scale=1.0, detail=8, rough=0.6, distortion=2.0, v=g.mul(stretch, 1.0), u=g.mul(g.u, 1.0))
    wave = g.nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    wave.inputs["Scale"].default_value = 1.0
    wave.inputs["Distortion"].default_value = 6.0
    wave.inputs["Detail"].default_value = 6.0
    vec, w = g.torus(3)
    g.link(vec, wave.inputs["Vector"])
    rings = wave.outputs["Fac"]
    col = g.ramp(g.add(g.mul(rings, 0.6), g.mul(grain, 0.4)), [(0.2, "#8f6236"), (0.55, "#b98a55"), (0.85, "#cfa476")])
    pores = g.noise(60, scale=1.0, detail=1)
    col = g.mix(g.mul(g.math("GREATER_THAN", pores, 0.62), 0.25), col, "#6b4523")
    g.finish(col, g.add(0.42, g.mul(grain, 0.15)), g.add(rings, g.mul(pores, 0.3)), strength=0.15, distance=0.01)


def marble(g):
    # Marmer krem muda bervena halus (foto 16), lempeng besar.
    warp = g.noise(1.2, scale=1.0, detail=5, rough=0.5, distortion=0.6)
    veins = g.math("ABSOLUTE", g.math("SUBTRACT", g.noise(0.9, scale=1.0, detail=7, rough=0.55, distortion=1.6), 0.5))
    v = g.math("POWER", g.math("SUBTRACT", 1.0, g.mul(veins, 14.0), clamp=True), 4.0)
    col = g.ramp(warp, [(0.3, "#d3cbbe"), (0.7, "#e2dcd2")])
    col = g.mix(g.mul(v, 0.35), col, "#a99e8d")
    mask, tid = g.tiles(1, 0.003)
    col = g.mix(g.mul(tid, 0.05), col, "#c4bbae")
    col = g.mix(mask, col, "#8a8072")
    g.finish(col, g.add(0.1, g.mul(mask, 0.4)), g.math("SUBTRACT", 1.0, mask), strength=0.2, distance=0.01)


def paving(g):
    # Paving blok abu (drop-off, foto 47/b12): 4 x 8 blok, baris berselang.
    row = g.math("FLOOR", g.mul(g.v, 8))
    off = g.mul(g.math("MODULO", row, 2.0), 0.5)
    uu = g.add(g.mul(g.u, 4), off)
    fu = g.math("FRACT", uu)
    fv = g.math("FRACT", g.mul(g.v, 8))
    du = g.math("MINIMUM", fu, g.math("SUBTRACT", 1.0, fu))
    dv = g.mul(g.math("MINIMUM", fv, g.math("SUBTRACT", 1.0, fv)), 0.5)
    d = g.math("MINIMUM", du, dv)
    mask = g.math("SUBTRACT", 1.0, g.math("DIVIDE", d, 0.04), clamp=True)
    cid = g.nt.nodes.new("ShaderNodeCombineXYZ")
    g.link(g.math("FLOOR", uu), cid.inputs[0])
    g.link(row, cid.inputs[1])
    wn = g.nt.nodes.new("ShaderNodeTexWhiteNoise")
    g.link(cid.outputs[0], wn.inputs["Vector"])
    grit = g.noise(25, scale=1.0, detail=4)
    col = g.ramp(wn.outputs["Value"], [(0.0, "#77736c"), (0.5, "#8e8a83"), (1.0, "#a29e96")])
    col = g.mix(g.mul(grit, 0.35), col, "#5f5b55")
    col = g.mix(mask, col, "#4b4844")
    g.finish(col, g.add(0.8, g.mul(grit, 0.15)), g.add(g.math("SUBTRACT", 1.0, mask), g.mul(grit, 0.2)), strength=0.8, distance=0.03)


def grass(g):
    # Rumput taman (foto b9, c6): bilah halus, rumpun gelap-terang, bercak kekuningan.
    blades = g.noise(70, scale=1.0, detail=3, rough=0.7, distortion=0.8)
    clumps = g.noise(6, scale=1.0, detail=4)
    big = g.noise(1.0, scale=1.0, detail=3)
    col = g.ramp(blades, [(0.2, "#2b5620"), (0.5, "#4a8a35"), (0.8, "#86bb58")])
    col = g.mix(g.mul(clumps, 0.55), col, "#2f5a22", "MULTIPLY")
    dry = g.ramp(big, [(0.5, 0.0), (0.72, 1.0)])
    lush = g.ramp(big, [(0.28, 1.0), (0.45, 0.0)])
    col = g.mix(g.mul(dry, 0.3), col, "#9fb456")
    col = g.mix(g.mul(lush, 0.3), col, "#2e5f26")
    g.finish(col, 0.95, g.add(blades, g.mul(clumps, 0.5)), strength=0.9, distance=0.03)


def plaster(g):
    # Cat dinding: hampir rata, sedikit belang dan tekstur rol cat.
    a = g.noise(4, scale=1.0, detail=6, rough=0.6)
    b = g.noise(60, scale=1.0, detail=2)
    col = g.ramp(a, [(0.3, 0.88), (0.7, 0.93)])
    col = g.mix(g.mul(b, 0.15), col, 0.8)
    g.finish(col, g.add(0.82, g.mul(a, 0.1)), g.add(g.mul(b, 0.6), a), strength=0.12, distance=0.01)


def marble_white(g):
    # Marmer putih bervena abu miring panjang (dinding lift lobby, foto 16 dan 21).
    across = g.mul(g.math("SUBTRACT", g.u, g.v), 4.0)
    along = g.add(g.u, g.v)
    warp = g.noise(1.0, scale=1.0, detail=3, rough=0.5)
    n1 = g.noise(0.45, scale=1.0, detail=3, rough=0.5, distortion=0.25, u=across, v=along)
    n2 = g.noise(0.7, scale=1.0, detail=2, rough=0.5, distortion=0.15, u=across, v=along)
    thin = g.math("POWER", g.math("SUBTRACT", 1.0, g.mul(g.math("ABSOLUTE", g.math("SUBTRACT", n1, 0.5)), 28.0), clamp=True), 2.0)
    soft = g.math("POWER", g.math("SUBTRACT", 1.0, g.mul(g.math("ABSOLUTE", g.math("SUBTRACT", n2, 0.5)), 5.0), clamp=True), 2.5)
    col = g.ramp(warp, [(0.3, "#e6e6e4"), (0.7, "#f4f4f2")])
    col = g.mix(g.mul(soft, 0.4), col, "#c6c8cc")
    col = g.mix(g.mul(thin, 0.55), col, "#80848b")
    mask, tid = g.tiles(1, 0.002)
    col = g.mix(g.mul(tid, 0.04), col, "#d8d9db")
    col = g.mix(mask, col, "#9a9da2")
    g.finish(col, g.add(0.12, g.mul(mask, 0.4)), g.math("SUBTRACT", 1.0, mask), strength=0.15, distance=0.01)


def steel(g):
    # Baja tahan karat bergaris sikat vertikal (pintu lift, foto 16).
    streak = g.noise(3, scale=1.0, detail=6, rough=0.7, u=g.mul(g.u, 40.0), v=g.v)
    fine = g.noise(6, scale=1.0, detail=3, u=g.mul(g.u, 90.0), v=g.v)
    col = g.ramp(g.add(g.mul(streak, 0.7), g.mul(fine, 0.3)), [(0.25, "#959a9f"), (0.75, "#c0c4c8")])
    g.finish(col, g.add(0.26, g.mul(streak, 0.12)), g.add(streak, fine), strength=0.08, distance=0.005)


def gravel(g):
    # Kerikil krem di tepi bedeng taman (foto 33).
    edge = g.voronoi(12, out="Distance", feature="DISTANCE_TO_EDGE")
    cell = g.voronoi(12, out="Color")
    col = g.ramp(cell, [(0.0, "#8f8270"), (0.5, "#c4b8a2"), (1.0, "#e0d8c8")])
    gap = g.ramp(edge, [(0.0, 1.0), (0.07, 0.0)])
    col = g.mix(gap, col, "#5e5446")
    g.finish(col, 0.9, edge, strength=0.8, distance=0.02)


RECIPES = {
    "granite": lambda g: granite(g, True),
    "graniteLight": lambda g: granite(g, False),
    "tile": tile,
    "ceiling": ceiling,
    "carpet": carpet,
    "wood": wood,
    "marble": marble,
    "paving": paving,
    "grass": grass,
    "plaster": plaster,
    "marbleWhite": marble_white,
    "steel": steel,
    "gravel": gravel,
}

# ------------------------------------------------------------------ dilukis (numpy)
def paint_foliage(size, seed=7):
    """
    Daun semak (foto 33) dilukis daun per daun, karena pola Voronoi terlihat
    seperti batu. Daun lonjong runcing bertumpuk dengan uji kedalaman: daun
    yang lebih "dalam" lebih gelap. Abu-abu supaya warna tiap rumpun datang
    dari material. Ujung gambar menyambung (koordinat dibungkus).
    """
    rng = np.random.default_rng(seed)
    H = np.zeros((size, size), np.float32)
    A = np.full((size, size), 0.04, np.float32)
    k = size / 1024
    for _ in range(int(5200 * k * k)):
        L = rng.uniform(16, 30) * k
        W = L * rng.uniform(0.32, 0.45)
        a = rng.uniform(0, math.pi)
        cx, cy = rng.uniform(0, size, 2)
        depth = rng.uniform(0.0, 1.0)
        tone = rng.uniform(0.7, 1.0)
        r = int(L) + 2
        ys = np.arange(int(cy) - r, int(cy) + r + 1)
        xs = np.arange(int(cx) - r, int(cx) + r + 1)
        X, Y = np.meshgrid(xs - cx, ys - cy)
        ca, sa = math.cos(a), math.sin(a)
        s_ = (X * ca + Y * sa) / L
        t_ = (-X * sa + Y * ca) / W
        half = np.clip(1 - s_ * s_, 0, 1) ** 0.75
        inside = (np.abs(s_) < 1) & (np.abs(t_) < half)
        dome = np.where(inside, 1 - (t_ / np.maximum(half, 1e-3)) ** 2, 0)
        h = depth + 0.25 * dome - 0.08 * s_
        iy = ys % size
        ix = xs % size
        sub_h = H[np.ix_(iy, ix)]
        win = inside & (h > sub_h)
        if not win.any():
            continue
        shade = (0.18 + 0.82 * depth * depth) * tone * (0.8 + 0.2 * dome) * (0.9 + 0.1 * s_)
        rib = np.abs(t_) < 0.07
        shade = np.where(rib, shade * 0.82, shade)
        sub_a = A[np.ix_(iy, ix)]
        H[np.ix_(iy, ix)] = np.where(win, h, sub_h)
        A[np.ix_(iy, ix)] = np.where(win, shade, sub_a)
    # Bayangan besar antar-rumpun daun (gelombang dengan frekuensi bulat, tetap menyambung).
    u = np.arange(size) / size
    U, V = np.meshgrid(u, u)
    blot = np.sin(math.tau * (2 * U + V)) * np.cos(math.tau * (U - 3 * V)) + 0.5 * np.sin(math.tau * (5 * U - 2 * V))
    A *= 0.82 + 0.18 * np.clip(blot, -1, 1)
    gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * 0.5
    gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * 0.5
    st = 6.0 / k
    n = np.stack([-gx * st, gy * st, np.ones_like(H)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    lin = np.clip(A, 0, 1)
    rough = np.clip(0.58 + 0.25 * (1 - lin), 0, 1)
    return lin, rough, n


def save_painted(name, lin, rough, n, size):
    d = os.path.join(args.out, name)
    os.makedirs(d, exist_ok=True)
    srgb = np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * np.power(np.maximum(lin, 0), 1 / 2.4) - 0.055)
    imgs = {
        "albedo": np.repeat(srgb[:, :, None], 3, -1),
        "rough": np.repeat(rough[:, :, None], 3, -1),
        "normal": n * 0.5 + 0.5,
    }
    for kind, px in imgs.items():
        im = Image.fromarray((np.clip(px, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")
        for s in (size, size // 2):
            o = im if s == size else im.resize((s, s), Image.LANCZOS)
            o.save(os.path.join(d, f"{kind}-{s}.webp"), quality=86 if kind == "albedo" else 90, method=6)


PAINTERS = {"foliage": paint_foliage}

for name, painter in PAINTERS.items():
    if only and name not in only:
        continue
    save_painted(name, *painter(args.size), args.size)
    print("[tex]", name)


# ------------------------------------------------------------------ bake
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = args.samples
bpy.ops.mesh.primitive_plane_add(size=1)
plane = bpy.context.active_object
world = bpy.data.worlds.new("w")
scene.world = world


def bake_to(mat, img, kind):
    nt = mat.node_tree
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = img
    nt.nodes.active = n
    if kind == "albedo":
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=0)
    elif kind == "rough":
        bpy.ops.object.bake(type="ROUGHNESS", margin=0)
    else:
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", margin=0)
    nt.nodes.remove(n)


def save(img, path_base, srgb, size):
    px = np.array(img.pixels[:], dtype=np.float32).reshape(size, size, 4)[:, :, :3]
    if srgb:
        px = np.where(px <= 0.0031308, 12.92 * px, 1.055 * np.power(np.maximum(px, 0), 1 / 2.4) - 0.055)
    px = np.flipud(np.clip(px, 0, 1))
    im = Image.fromarray((px * 255 + 0.5).astype(np.uint8), "RGB")
    for s in (size, size // 2):
        o = im if s == size else im.resize((s, s), Image.LANCZOS)
        o.save(f"{path_base}-{s}.webp", quality=90 if not srgb else 86, method=6)


for name, recipe in RECIPES.items():
    if only and name not in only:
        continue
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    plane.data.materials.clear()
    plane.data.materials.append(mat)
    g = G(mat)
    recipe(g)
    d = os.path.join(args.out, name)
    os.makedirs(d, exist_ok=True)
    for kind, srgb in (("albedo", True), ("rough", False), ("normal", False)):
        img = bpy.data.images.new(f"{name}-{kind}", args.size, args.size, float_buffer=True)
        img.colorspace_settings.name = "Non-Color"
        bake_to(mat, img, kind)
        save(img, os.path.join(d, kind), srgb, args.size)
        bpy.data.images.remove(img)
    print("[tex]", name)
