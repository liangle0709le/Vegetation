"""New economic crops: cotton / soybean / eggplant, stages 0-4 + withered.
Reuses the leaf/stem blade builders' logic; z-up correct. Pivot at root.
  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_crops2.py
"""
import math
import os
import random
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix, MeshBuilder  # noqa: E402

COL = L.collection('crop2_build')


def leaf(mb, base, az, length, width, lift, droop, col_base, col_tip, segs=4, fold=0.25, taper=0.75):
    """Curved tapered blade with V-fold midrib (z-up)."""
    p = Vector(base)
    el = lift
    v, cols = [], []
    for i in range(segs + 1):
        t = i / segs
        d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        side = Vector((-math.sin(az), math.cos(az), 0.0))
        w = width * (0.35 + 0.65 * min(1.0, t * 3.0)) * (1 - t) ** taper if i < segs else 0.0
        up = d.cross(side).normalized()
        c = mix(col_base, col_tip, t)
        v += [p + side * (w / 2) - up * (fold * w * 0.5), p + up * (fold * w * 0.15), p - side * (w / 2) - up * (fold * w * 0.5)]
        cols += [mix(c, col_base, 0.15), c, mix(c, col_base, 0.15)]
        p = p + d * (length / segs)
        el -= droop / segs
    f = []
    for i in range(segs):
        a = 3 * i
        if i == segs - 1:
            f += [[a, a + 1, a + 4], [a + 1, a + 2, a + 4]]
        else:
            f += [[a, a + 1, a + 4, a + 3], [a + 1, a + 2, a + 5, a + 4]]
    mb.add([tuple(x) for x in v], f, cols, mat=0, smooth=True)


def stem(mb, base, top, r0, r1, col0, col1, seg=4):
    base, top = Vector(base), Vector(top)
    d = top - base
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r0, r1, d.length, col0, seg=seg, caps=False, top_color=col1,
           mtx=Matrix.Translation(base) @ rot)


def blob(mb, center, r, col, seed=0, squash=(1, 1, 1)):
    def cf(pl, pw):
        return col
    mb.blob(center, r, cf, subdiv=1, squash=squash, jitter=0.08, seed=seed)


# ---------------------------------------------------------------- cotton
def cotton(stage):
    mb = MeshBuilder()
    r = random.Random(300 + stage)
    stem_c = hexc('#6E5A3E'); leaf_c = hexc('#4E8E3A'); leaf_t = hexc('#6EAE4E')
    if stage == 0:
        for az in (0.3, math.pi):
            leaf(mb, (0, 0, 0.015), az, 0.05, 0.03, 0.9, 0.5, leaf_c, leaf_t)
        return mb
    h = [0, 0.22, 0.55, 0.85, 1.05][stage]
    stem(mb, (0, 0, 0), (0, 0, h), 0.012, 0.006, stem_c, stem_c)
    n_br = 2 + stage
    for i in range(n_br):
        az = i * 2.4 + r.uniform(-0.3, 0.3)
        z0 = h * (0.25 + 0.6 * i / n_br)
        blen = 0.16 + r.random() * 0.1
        tip = (math.cos(az) * blen, math.sin(az) * blen, z0 + 0.08 + r.random() * 0.06)
        stem(mb, (0, 0, z0), tip, 0.006, 0.002, stem_c, stem_c)
        for li in range(2 + (stage > 1)):
            laz = az + r.uniform(-0.9, 0.9)
            lz = z0 + (li + 1) / (3 + (stage > 1)) * (tip[2] - z0)
            lx = math.cos(az) * blen * (li + 1) / 3
            ly = math.sin(az) * blen * (li + 1) / 3
            leaf(mb, (lx, ly, lz), laz, 0.09 + r.random() * 0.05, 0.075 + r.random() * 0.03, 0.75, 0.85, leaf_c, leaf_t)
    if stage == 3:  # flowering + green bolls
        for i in range(4):
            az = i * 1.9
            z0 = h * (0.4 + 0.15 * i)
            blob(mb, (math.cos(az) * 0.14, math.sin(az) * 0.14, z0), 0.02, hexc('#F0E8C8'), seed=i)  # cream flower
            blob(mb, (math.cos(az + 0.8) * 0.15, math.sin(az + 0.8) * 0.15, z0 + 0.06), 0.016, hexc('#7A9E4A'), seed=i + 9)  # green boll
    if stage == 4:  # bolls split open — white cotton fluff stars
        for i in range(5):
            az = i * 1.5 + 0.4
            z0 = h * (0.35 + 0.13 * i)
            pos = (math.cos(az) * 0.15, math.sin(az) * 0.15, z0)
            blob(mb, pos, 0.014, hexc('#5E4E2E'), seed=i + 30)  # dried capsule base
            blob(mb, (pos[0], pos[1], pos[2] + 0.02), 0.03, hexc('#F4F2EA'), seed=i + 40, squash=(1, 1, 0.8))  # fluff
    return mb


def cotton_withered():
    mb = MeshBuilder()
    r = random.Random(399)
    stem_c = hexc('#5E4632'); leaf_c = hexc('#8A7A3E'); leaf_t = hexc('#A8944E')
    stem(mb, (0, 0, 0), (0, 0, 0.8), 0.01, 0.005, stem_c, stem_c)
    for i in range(6):
        az = i * 1.3 + r.uniform(-0.2, 0.2)
        leaf(mb, (0, 0, 0.2 + 0.1 * i), az, 0.08, 0.06, 0.1, 1.6, leaf_c, leaf_t)
    return mb


# ---------------------------------------------------------------- soybean
def soybean(stage):
    mb = MeshBuilder()
    r = random.Random(400 + stage)
    stem_c = hexc('#5E7A3E'); leaf_c = hexc('#4A8E38'); leaf_t = hexc('#6AAE48')
    if stage == 0:
        leaf(mb, (0, 0, 0.015), 0.4, 0.045, 0.028, 0.9, 0.4, leaf_c, leaf_t)
        leaf(mb, (0, 0, 0.015), math.pi + 0.4, 0.045, 0.028, 0.9, 0.4, leaf_c, leaf_t)
        return mb
    h = [0, 0.18, 0.42, 0.62, 0.72][stage]
    stem(mb, (0, 0, 0), (0, 0, h), 0.009, 0.004, stem_c, stem_c)
    # trifoliate leaves: 3 leaflets per node
    n_nodes = 2 + stage * 2
    for i in range(n_nodes):
        z0 = h * (0.2 + 0.75 * i / n_nodes)
        az = i * 2.2 + r.uniform(-0.3, 0.3)
        for k in range(3):
            laz = az + k * 2.09
            leaf(mb, (math.cos(az) * 0.02, math.sin(az) * 0.02, z0), laz, 0.07 + r.random() * 0.03, 0.05, 0.7, 0.7, leaf_c, leaf_t)
    if stage == 3:  # small purple-white flowers in axils
        for i in range(5):
            z0 = h * (0.3 + 0.12 * i)
            az = i * 2.2
            blob(mb, (math.cos(az) * 0.05, math.sin(az) * 0.05, z0), 0.008, hexc('#C8A8E8'), seed=i)
    if stage == 4:  # brown pods clustered along stem
        for i in range(8):
            z0 = h * (0.25 + 0.09 * i)
            az = i * 2.2 + 0.5
            stem(mb, (0, 0, z0), (math.cos(az) * 0.045, math.sin(az) * 0.045, z0 + 0.045), 0.008, 0.003, hexc('#B8944E'), hexc('#C8A85E'))
    return mb


def soybean_withered():
    mb = MeshBuilder()
    r = random.Random(499)
    stem(mb, (0, 0, 0), (0, 0, 0.55), 0.008, 0.003, hexc('#6E5A32'), hexc('#6E5A32'))
    for i in range(5):
        az = i * 1.5 + r.uniform(-0.3, 0.3)
        leaf(mb, (0, 0, 0.15 + 0.09 * i), az, 0.06, 0.045, 0.1, 1.7, hexc('#9A8A4E'), hexc('#B09A5E'))
    return mb


# ---------------------------------------------------------------- eggplant
def eggplant(stage):
    mb = MeshBuilder()
    r = random.Random(500 + stage)
    stem_c = hexc('#5E6E4A'); leaf_c = hexc('#4E8E42'); leaf_t = hexc('#6AAE52')
    if stage == 0:
        leaf(mb, (0, 0, 0.015), 0.2, 0.05, 0.032, 0.9, 0.4, leaf_c, leaf_t)
        leaf(mb, (0, 0, 0.015), math.pi, 0.05, 0.032, 0.9, 0.4, leaf_c, leaf_t)
        return mb
    h = [0, 0.2, 0.45, 0.65, 0.8][stage]
    stem(mb, (0, 0, 0), (0, 0, h), 0.011, 0.005, stem_c, stem_c)
    n = 2 + stage * 2
    for i in range(n):
        z0 = h * (0.18 + 0.72 * i / n)
        az = i * 2.35 + r.uniform(-0.3, 0.3)
        # big broad ovate leaf
        leaf(mb, (math.cos(az) * 0.015, math.sin(az) * 0.015, z0), az, 0.13 + r.random() * 0.04, 0.1, 0.65, 0.75, leaf_c, leaf_t, taper=0.35)
    if stage == 3:  # purple star flowers
        for i in range(3):
            az = i * 2.2 + 0.7
            z0 = h * (0.4 + 0.18 * i)
            blob(mb, (math.cos(az) * 0.08, math.sin(az) * 0.08, z0), 0.018, hexc('#A878D8'), seed=i + 3)
    if stage == 4:  # hanging glossy dark-purple fruits
        for i in range(3):
            az = i * 2.2 + 0.4
            z0 = h * (0.35 + 0.2 * i)
            fx, fy = math.cos(az) * 0.09, math.sin(az) * 0.09
            stem(mb, (math.cos(az) * 0.03, math.sin(az) * 0.03, z0 + 0.05), (fx, fy, z0), 0.004, 0.002, stem_c, stem_c)  # pedicel
            blob(mb, (fx, fy, z0 - 0.05), 0.045, hexc('#4A2868'), seed=i + 13, squash=(0.7, 0.7, 1.4))  # purple fruit
    return mb


def eggplant_withered():
    mb = MeshBuilder()
    r = random.Random(599)
    stem(mb, (0, 0, 0), (0, 0, 0.6), 0.01, 0.004, hexc('#5A4A32'), hexc('#5A4A32'))
    for i in range(5):
        az = i * 1.4 + r.uniform(-0.3, 0.3)
        leaf(mb, (0, 0, 0.15 + 0.1 * i), az, 0.09, 0.07, 0.1, 1.8, hexc('#94884A'), hexc('#A89A5A'), taper=0.35)
    return mb


BUILDERS = {}
for st in range(5):
    BUILDERS[f"cotton_stage_{st}"] = ("cotton", lambda st=st: cotton(st))
    BUILDERS[f"soybean_stage_{st}"] = ("soybean", lambda st=st: soybean(st))
    BUILDERS[f"eggplant_stage_{st}"] = ("eggplant", lambda st=st: eggplant(st))
BUILDERS["cotton_withered"] = ("cotton", cotton_withered)
BUILDERS["soybean_withered"] = ("soybean", soybean_withered)
BUILDERS["eggplant_withered"] = ("eggplant", eggplant_withered)

report = []
for name, (crop, fn) in BUILDERS.items():
    mb = fn()
    mat = L.material(f"Crop2_{crop}", rough=0.72, double_sided=True)
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    obj = mb.build(name, [mat], COL)
    vs = np.array([v.co[:] for v in obj.data.vertices])
    report.append(f"   {name:20s} tris={mb.tris:4d} height={vs[:, 2].max():.2f} m")
    L.export_glb(obj, os.path.join(L.MODELS, "crops", crop, f"{name}.glb"))
print("\n".join(report))
print("[crops2] done")
