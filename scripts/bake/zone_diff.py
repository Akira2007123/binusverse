"""Bandingkan dua GLB hasil export.mjs per zona bake.

Pakai sebelum bake dengan --reuse-lightmaps: zona yang muncul di keluaran
(ada node baru, hilang, atau berubah) wajib ikut --rebake.

    python3 -I scripts/bake/zone_diff.py <ekspor-lama.glb> <ekspor-baru.glb>
"""

import hashlib
import json
import struct
import sys

import numpy as np

COMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
DTYPE = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}


def load(path):
    d = open(path, "rb").read()
    ln = struct.unpack("<I", d[12:16])[0]
    j = json.loads(d[20 : 20 + ln])
    bin0 = 20 + ln + 8

    def arr(i):
        a = j["accessors"][i]
        v = j["bufferViews"][a["bufferView"]]
        off = bin0 + v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(d, dtype=DTYPE[a["componentType"]], count=a["count"] * COMP[a["type"]], offset=off)

    out = {}
    for n in j["nodes"]:
        if "mesh" not in n:
            continue
        m = j["meshes"][n["mesh"]]
        h = hashlib.md5()
        for p in m["primitives"]:
            h.update(np.round(arr(p["attributes"]["POSITION"]).astype(np.float64), 3).tobytes())
            if "indices" in p:
                h.update(arr(p["indices"]).astype(np.int64).tobytes())
        for key in ("extras", "translation", "rotation", "scale"):
            h.update(json.dumps(n.get(key), sort_keys=True).encode())
        h.update(json.dumps(m.get("extras"), sort_keys=True).encode())
        out[n.get("name", "")] = h.hexdigest()
    return out


a, b = load(sys.argv[1]), load(sys.argv[2])
zones = {}
for k in set(a) | set(b):
    z = zones.setdefault(k.split("|")[0], [0, 0, 0, 0])
    if k not in a:
        z[1] += 1
    elif k not in b:
        z[2] += 1
    elif a[k] != b[k]:
        z[3] += 1
    else:
        z[0] += 1
changed = []
for name, (same, new, gone, diff) in sorted(zones.items()):
    flag = "  <- rebake" if new or gone or diff else ""
    print(f"{name:10s} sama={same} baru={new} hilang={gone} berubah={diff}{flag}")
    if flag:
        changed.append(name)
print("--rebake " + ",".join(changed) if changed else "Tidak ada zona yang berubah.")
