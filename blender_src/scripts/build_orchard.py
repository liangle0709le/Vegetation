"""Fruit trees for the orchard terrace band: pear / apple / peach / citrus.
One glb per species, ~3m tall, vertex-coloured, fruit dots in canopy.
  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_orchard.py
"""
import math
import os
import sys

sys.path.append(os.path.dirname(__file__))
from mathutils import Vector  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix, MeshBuilder  # noqa: E402

OUT = os.path.join(L.MODELS, "trees")


def tube(mb, a, b, r0, r1, color, seg=5):
    a, b = Vector(a), Vector(b)
    d = b - a
    q = d.normalized().to_track_quat('Z', 'Y')
    from mathutils import Matrix
    mtx = Matrix.Translation(a) @ q.to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r0, r1, d.length, color, seg=seg, mtx=mtx)


def fruit_tree(species, leaf, fruit, fruit_r, nfruit, crown_n, seed0):
    """trunk + branches + foliage blobs + hanging fruit dots. ~3m tall."""
    mb = MeshBuilder()
    bark = hexc('#5E4632')
    tube(mb, (0, 0, 0), (0, 0, 1.25), 0.13, 0.09, bark, seg=6)  # trunk(z-up in blender)
    # 3-4 scaffold branches
    for i in range(4):
        ang = i * math.pi / 2 + seed0 * 0.4
        x, y = math.cos(ang) * 0.75, math.sin(ang) * 0.75
        tube(mb, (0, 0, 1.05), (x, y, 1.7), 0.055, 0.02, bark)
    # foliage crown: overlapping blobs (blender z-up: crown at z 1.6-2.8)
    import random
    rnd = random.Random(seed0)
    deep = mix(leaf, hexc('#2E4E22'), 0.4)
    for i in range(crown_n):
        ang = rnd.random() * math.pi * 2
        rr = rnd.random() * 0.8
        cx, cy = math.cos(ang) * rr, math.sin(ang) * rr
        cz = 2.0 + rnd.random() * 0.8
        br = 0.75 + rnd.random() * 0.35
        def cf(pl, pw, cx=cx, cy=cy, cz=cz, br=br):
            # bottom darker (shade side), top lighter
            t = max(0, min(1, (pw[2] - (cz - br)) / (2 * br)))
            return mix(deep, leaf, 0.3 + t * 0.7)
        mb.blob((cx, cy, cz), br, cf, subdiv=1, squash=(1, 1, 0.85), jitter=0.16, seed=seed0 * 10 + i)
    # fruit dots scattered in lower crown
    for i in range(nfruit):
        ang = rnd.random() * math.pi * 2
        rr = 0.4 + rnd.random() * 0.75
        cx, cy = math.cos(ang) * rr, math.sin(ang) * rr
        cz = 1.7 + rnd.random() * 0.9
        def ff(pl, pw):
            return fruit
        mb.blob((cx, cy, cz), fruit_r, ff, subdiv=1, jitter=0.03, seed=seed0 * 100 + i)
    return mb


SPECS = {
    'pear':   dict(leaf=hexc('#5E9E3E'), fruit=hexc('#C8D86A'), fruit_r=0.055, nfruit=14, crown_n=5, seed0=3),
    'apple':  dict(leaf=hexc('#4E8E34'), fruit=hexc('#E84A3A'), fruit_r=0.06, nfruit=16, crown_n=5, seed0=7),
    'peach':  dict(leaf=hexc('#6AAE42'), fruit=hexc('#F0A088'), fruit_r=0.055, nfruit=13, crown_n=4, seed0=11),
    'citrus': dict(leaf=hexc('#3E7E2E'), fruit=hexc('#F0A02A'), fruit_r=0.06, nfruit=18, crown_n=6, seed0=17),
}


def main():
    mat = L.material('TreeVCol', rough=0.85, double_sided=True)
    os.makedirs(OUT, exist_ok=True)
    col = L.collection('orchard_build')
    for species, kw in SPECS.items():
        mb = fruit_tree(species, **kw)
        L.remove_object_tree('TRoot')
        root = L.empty('TRoot', col)
        mb.build(species, [mat], col, parent=root)
        L.export_glb(root, os.path.join(OUT, f"{species}.glb"))
        print(f"  [{species}] tris={mb.tris}")
    print("[orchard] done")


main()
