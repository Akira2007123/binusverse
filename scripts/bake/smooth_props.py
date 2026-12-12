"""Haluskan cahaya per-vertex benda kecil (mesh P_*) di GLB hasil bake.

Cycles mem-bake cahaya tepat di posisi tiap vertex. Vertex yang menempel di
benda lain (sandaran kursi di dudukan, kaki meja di lantai) jadi gelap, dan
sisa noise membuat permukaan datar tampak belang segitiga. Skrip ini:

1. menyatukan vertex yang posisinya dan normalnya sama (sambungan UV),
2. mengganti vertex yang jauh lebih gelap dari tetangganya (titik terjepit),
3. meratakan warna beberapa kali ke tetangga yang arah normalnya mirip.

Pakai: python3 -I scripts/bake/smooth_props.py masuk.glb keluar.glb [--iters 6]
Dipanggil otomatis oleh pack.mjs.
"""

import argparse
import json
import struct

import numpy as np

DTYPE = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read_glb(path):
    data = open(path, "rb").read()
    magic, _version, _total = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67, "bukan GLB"
    jlen, _ = struct.unpack_from("<II", data, 12)
    doc = json.loads(data[20 : 20 + jlen])
    blen, _ = struct.unpack_from("<II", data, 20 + jlen)
    bin_ = bytearray(data[28 + jlen : 28 + jlen + blen])
    return doc, bin_


def write_glb(path, doc, bin_):
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    bin_ = bytes(bin_) + b"\0" * (-len(bin_) % 4)
    total = 12 + 8 + len(text) + 8 + len(bin_)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(text), 0x4E4F534A))
        f.write(text)
        f.write(struct.pack("<II", len(bin_), 0x004E4942))
        f.write(bin_)


def accessor(doc, bin_, i):
    a = doc["accessors"][i]
    bv = doc["bufferViews"][a["bufferView"]]
    dt = np.dtype(DTYPE[a["componentType"]])
    n = WIDTH[a["type"]]
    stride = bv.get("byteStride")
    assert stride in (None, n * dt.itemsize), "atribut interleaved tidak didukung"
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    arr = np.frombuffer(bin_, dt, a["count"] * n, off).reshape(a["count"], n)
    return arr, a.get("normalized", False)


def smooth_primitive(pos, nrm, col, idx, iters):
    # 1. simpul = vertex dengan posisi (1 mm) dan normal yang sama
    key = np.concatenate([np.round(pos * 1000), np.round(nrm * 64)], axis=1).astype(np.int64)
    _, node = np.unique(key, axis=0, return_inverse=True)
    node = node.ravel()
    nn = node.max() + 1
    cnt = np.bincount(node, minlength=nn).astype(np.float64)
    c = np.stack([np.bincount(node, col[:, k], nn) for k in range(3)], 1) / cnt[:, None]
    n = np.stack([np.bincount(node, nrm[:, k], nn) for k in range(3)], 1)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

    tri = node[idx.reshape(-1, 3)]
    a = np.concatenate([tri[:, 0], tri[:, 1], tri[:, 2]])
    b = np.concatenate([tri[:, 1], tri[:, 2], tri[:, 0]])
    a, b = np.concatenate([a, b]), np.concatenate([b, a])
    keep = a != b
    a, b = a[keep], b[keep]
    w = np.clip((n[a] * n[b]).sum(1), 0, 1) ** 4
    wsum = np.bincount(a, w, nn)

    def neighbour_mean(c):
        s = np.stack([np.bincount(a, w * c[b, k], nn) for k in range(3)], 1)
        return s, s / np.maximum(wsum, 1e-9)[:, None]

    # 2. titik terjepit: jauh lebih gelap dari rata-rata tetangga
    lum = lambda x: x @ np.array([0.2126, 0.7152, 0.0722])
    for _ in range(2):
        _, m = neighbour_mean(c)
        dark = (lum(c) < 0.55 * lum(m)) & (wsum > 0)
        c[dark] = m[dark]

    # 3. perataan berbobot
    for _ in range(iters):
        s, _ = neighbour_mean(c)
        c = (c + s) / (1 + wsum)[:, None]
    return c[node]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--iters", type=int, default=6)
    args = ap.parse_args()
    doc, bin_ = read_glb(args.src)
    done = 0
    for mesh in doc["meshes"]:
        if not mesh["name"].startswith("P_"):
            continue
        for prim in mesh["primitives"]:
            at = prim["attributes"]
            if "COLOR_0" not in at or "indices" not in prim:
                continue
            pos, _ = accessor(doc, bin_, at["POSITION"])
            nrm, _ = accessor(doc, bin_, at["NORMAL"])
            col, normalized = accessor(doc, bin_, at["COLOR_0"])
            idx, _ = accessor(doc, bin_, prim["indices"])
            scale = float(np.iinfo(col.dtype).max) if normalized else 1.0
            c = smooth_primitive(
                pos.astype(np.float64), nrm.astype(np.float64), col[:, :3] / scale, idx.ravel(), args.iters
            )
            out = np.clip(c, 0, 1) * scale
            col[:, :3] = np.round(out).astype(col.dtype) if normalized else out.astype(col.dtype)
            done += 1
    write_glb(args.dst, doc, bin_)
    print(f"[smooth] {done} primitive benda kecil dihaluskan")


if __name__ == "__main__":
    main()
