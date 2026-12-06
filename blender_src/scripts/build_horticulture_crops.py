"""Protected horticulture crops: tomato / strawberry / cucumber, stages 0-4 + withered (diseased).
Matches build_crops2.py conventions: Z-up, root pivot at (0,0,0), vertex-colored MeshBuilder.
  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_horticulture_crops.py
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

COL = L.collection('hort_crops_build')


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


def stem(mb, base, top, r0, r1, col0, col1, seg=5):
    base, top = Vector(base), Vector(top)
    d = top - base
    if d.length < 1e-5:
        return
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r0, r1, d.length, col0, seg=seg, caps=True, top_color=col1,
           mtx=Matrix.Translation(base) @ rot)


def blob(mb, center, r, col, seed=0, squash=(1, 1, 1)):
    def cf(pl, pw):
        return col
    mb.blob(center, r, cf, subdiv=1, squash=squash, jitter=0.06, seed=seed)


# ================================================================ 1. TOMATO (设施番茄)
def tomato(stage):
    mb = MeshBuilder()
    r = random.Random(600 + stage)
    stem_c = hexc('#4E7A38')
    leaf_c = hexc('#3D8434')
    leaf_t = hexc('#62A848')
    stake_c = hexc('#9E8254')
    stake_t = hexc('#B89A68')

    if stage == 0:
        stem(mb, (0, 0, 0), (0, 0, 0.03), 0.005, 0.003, stem_c, stem_c)
        for az in (0.3, math.pi + 0.3):
            leaf(mb, (0, 0, 0.025), az, 0.045, 0.022, 0.8, 0.45, leaf_c, leaf_t)
        return mb

    h = [0, 0.24, 0.62, 0.96, 1.18][stage]

    # Trellis bamboo stake from stage 2 onward
    if stage >= 2:
        stem(mb, (0.04, 0.02, 0), (0.035, 0.015, h + 0.14), 0.011, 0.009, stake_c, stake_t, seg=5)

    # Main vine stem
    stem(mb, (0, 0, 0), (0.01, 0.0, h), 0.012, 0.006, stem_c, stem_c)

    # Compound pinnate leaf branches
    n_nodes = 3 + stage * 2
    for i in range(n_nodes):
        z0 = h * (0.16 + 0.78 * i / n_nodes)
        az = i * 2.39 + r.uniform(-0.25, 0.25)
        blen = 0.14 + 0.03 * stage + r.random() * 0.05
        bx, by, bz = math.cos(az) * blen, math.sin(az) * blen, z0 + 0.05
        stem(mb, (0, 0, z0), (bx, by, bz), 0.005, 0.002, stem_c, stem_c)
        # 3 leaflets along each compound leaf stalk
        for k, frac in enumerate((0.4, 0.72, 1.0)):
            px, py, pz = bx * frac, by * frac, z0 + (bz - z0) * frac
            laz = az + (0 if k == 2 else (-0.85 if k == 0 else 0.85))
            leaf(mb, (px, py, pz), laz, 0.075 + r.random() * 0.025, 0.048, 0.55, 0.8, leaf_c, leaf_t, taper=0.55)

    if stage == 3:  # Bright yellow star flowers + small green fruits
        for i in range(6):
            az = i * 1.85 + 0.5
            z0 = h * (0.35 + 0.1 * i)
            fx, fy = math.cos(az) * 0.13, math.sin(az) * 0.13
            blob(mb, (fx, fy, z0), 0.018, hexc('#F7D832'), seed=i + 10)  # yellow flower
            if i < 3:
                blob(mb, (fx * 0.85, fy * 0.85, z0 - 0.04), 0.024, hexc('#7CB842'), seed=i + 20)  # young green tomato

    if stage == 4:  # Clusters of vivid red ripe tomatoes with green calyx
        for i in range(7):
            az = i * 1.7 + 0.3
            z0 = h * (0.24 + 0.1 * i)
            fx, fy = math.cos(az) * 0.12, math.sin(az) * 0.12
            stem(mb, (math.cos(az) * 0.03, math.sin(az) * 0.03, z0 + 0.04), (fx, fy, z0), 0.004, 0.002, stem_c, stem_c)
            fruit_c = hexc('#E52820') if i % 3 != 0 else hexc('#F04A24')
            blob(mb, (fx, fy, z0 - 0.038), 0.044, fruit_c, seed=i + 30, squash=(1.05, 1.05, 0.86))
            blob(mb, (fx, fy, z0 - 0.005), 0.016, hexc('#3A7A2E'), seed=i + 40, squash=(1.2, 1.2, 0.35))  # calyx
    return mb


def tomato_withered():
    """Diseased / blighted tomato: drooping bent vine, curled yellow-brown leaves, dark blighted fruits."""
    mb = MeshBuilder()
    r = random.Random(699)
    stake_c = hexc('#8E7448')
    stem_c = hexc('#6A5636')
    leaf_c = hexc('#9E8B3E')
    leaf_t = hexc('#7A562E')
    # Stake stays upright, vine droops over
    stem(mb, (0.04, 0.02, 0), (0.035, 0.015, 0.98), 0.011, 0.009, stake_c, stake_c, seg=5)
    stem(mb, (0, 0, 0), (0.04, 0.02, 0.55), 0.011, 0.007, stem_c, stem_c)
    stem(mb, (0.04, 0.02, 0.55), (0.18, -0.06, 0.72), 0.007, 0.004, stem_c, stem_c)
    for i in range(8):
        az = i * 1.45 + r.uniform(-0.25, 0.25)
        z0 = 0.16 + 0.08 * i
        leaf(mb, (0.02, 0, z0), az, 0.10, 0.055, -0.1, 1.9, leaf_c, leaf_t, taper=0.55)
    # Dark blighted / shriveled fruits
    for i in range(3):
        az = i * 2.1 + 0.6
        blob(mb, (math.cos(az) * 0.10, math.sin(az) * 0.10, 0.30 + 0.14 * i), 0.030, hexc('#5C3A28'), seed=i + 55, squash=(0.9, 0.85, 0.75))
    return mb


# ================================================================ 2. STRAWBERRY (设施草莓)
def strawberry(stage):
    mb = MeshBuilder()
    r = random.Random(700 + stage)
    stem_c = hexc('#588A38')
    leaf_c = hexc('#358030')
    leaf_t = hexc('#58A646')

    if stage == 0:
        for az in (0.4, 2.5, 4.6):
            leaf(mb, (0, 0, 0.012), az, 0.045, 0.032, 0.8, 0.5, leaf_c, leaf_t, taper=0.35)
        return mb

    h = [0, 0.14, 0.23, 0.27, 0.30][stage]
    # Crown base
    blob(mb, (0, 0, 0.02), 0.025, hexc('#6E5238'), seed=1, squash=(1.1, 1.1, 0.7))

    # Rosette of trifoliate leaves radiating from crown
    n_stalks = 4 + stage * 2
    for i in range(n_stalks):
        az = (i / n_stalks) * math.pi * 2 + r.uniform(-0.22, 0.22)
        rad = 0.09 + 0.035 * stage + r.random() * 0.04
        tip = (math.cos(az) * rad, math.sin(az) * rad, h * (0.65 + r.random() * 0.35))
        stem(mb, (0, 0, 0.02), tip, 0.005, 0.003, stem_c, stem_c)
        # 3 broad rounded strawberry leaflets
        for k in (-0.8, 0.0, 0.8):
            leaf(mb, tip, az + k, 0.075 + 0.01 * stage, 0.058, 0.35, 0.85, leaf_c, leaf_t, taper=0.28)

    if stage >= 2:  # Stolons (runners) arching outward
        for i in range(2):
            az = i * math.pi + 0.8
            stem(mb, (0, 0, 0.03), (math.cos(az) * 0.24, math.sin(az) * 0.24, 0.04), 0.004, 0.003, hexc('#74A446'), hexc('#74A446'))

    if stage == 3:  # Crisp white strawberry blossoms with yellow centers
        for i in range(6):
            az = i * 1.05 + 0.4
            rad = 0.14 + r.random() * 0.05
            fx, fy, fz = math.cos(az) * rad, math.sin(az) * rad, h * 0.88
            stem(mb, (0, 0, 0.02), (fx, fy, fz - 0.01), 0.003, 0.002, stem_c, stem_c)
            blob(mb, (fx, fy, fz), 0.024, hexc('#FBFBF6'), seed=i + 10, squash=(1.25, 1.25, 0.35))
            blob(mb, (fx, fy, fz + 0.008), 0.011, hexc('#F6CC28'), seed=i + 20)

    if stage == 4:  # Bright ruby-red conical berries hanging around canopy rim
        for i in range(8):
            az = (i / 8) * math.pi * 2 + 0.2
            rad = 0.17 + (i % 2) * 0.04
            fx, fy, fz = math.cos(az) * rad, math.sin(az) * rad, 0.09 + (i % 2) * 0.04
            stem(mb, (0, 0, 0.03), (fx * 0.85, fy * 0.85, fz + 0.07), 0.003, 0.002, stem_c, stem_c)
            stem(mb, (fx * 0.85, fy * 0.85, fz + 0.07), (fx, fy, fz + 0.025), 0.003, 0.002, stem_c, stem_c)
            # Conical strawberry fruit (wider at top, pointed down)
            blob(mb, (fx, fy, fz), 0.034, hexc('#E61E2A'), seed=i + 30, squash=(0.95, 0.95, 1.25))
            blob(mb, (fx, fy, fz + 0.03), 0.018, hexc('#3C8A30'), seed=i + 40, squash=(1.2, 1.2, 0.35))  # green calyx
    return mb


def strawberry_withered():
    """Diseased strawberry (powdery mildew / anthracnose wilt): flattened scorched rosette + moldy shriveled berries."""
    mb = MeshBuilder()
    r = random.Random(799)
    stem_c = hexc('#6A5838')
    leaf_c = hexc('#8E7A42')
    leaf_t = hexc('#6E4E2E')
    blob(mb, (0, 0, 0.018), 0.024, hexc('#4E3A28'), seed=2, squash=(1.1, 1.1, 0.6))
    for i in range(7):
        az = (i / 7) * math.pi * 2 + r.uniform(-0.2, 0.2)
        tip = (math.cos(az) * 0.14, math.sin(az) * 0.14, 0.06)
        stem(mb, (0, 0, 0.02), tip, 0.004, 0.002, stem_c, stem_c)
        leaf(mb, tip, az, 0.07, 0.05, -0.15, 1.6, leaf_c, leaf_t, taper=0.32)
    for i in range(4):
        az = i * 1.6 + 0.3
        blob(mb, (math.cos(az) * 0.16, math.sin(az) * 0.16, 0.04), 0.022, hexc('#7A6858'), seed=i + 60, squash=(0.9, 0.9, 0.8))
    return mb


# ================================================================ 3. CUCUMBER (设施黄瓜)
def cucumber(stage):
    mb = MeshBuilder()
    r = random.Random(800 + stage)
    stem_c = hexc('#548836')
    leaf_c = hexc('#3B8632')
    leaf_t = hexc('#5EAA48')
    stake_c = hexc('#A28656')

    if stage == 0:
        stem(mb, (0, 0, 0), (0, 0, 0.03), 0.006, 0.004, stem_c, stem_c)
        for az in (0.2, math.pi + 0.2):
            leaf(mb, (0, 0, 0.028), az, 0.055, 0.035, 0.75, 0.45, leaf_c, leaf_t, taper=0.35)
        return mb

    h = [0, 0.26, 0.72, 1.08, 1.30][stage]

    # A-frame / vertical greenhouse trellis pole from stage 2 onward
    if stage >= 2:
        stem(mb, (-0.06, 0.02, 0), (0.01, 0.0, h + 0.12), 0.011, 0.009, stake_c, stake_c, seg=5)
        stem(mb, (0.06, -0.02, 0), (0.01, 0.0, h + 0.12), 0.011, 0.009, stake_c, stake_c, seg=5)

    # Climbing main vine
    stem(mb, (0, 0, 0), (0, 0, h), 0.011, 0.006, stem_c, stem_c)

    # Large broad palmate cucumber leaves
    n_nodes = 3 + stage * 2
    for i in range(n_nodes):
        z0 = h * (0.14 + 0.80 * i / n_nodes)
        az = i * 2.35 + r.uniform(-0.3, 0.3)
        px, py = math.cos(az) * 0.04, math.sin(az) * 0.04
        stem(mb, (0, 0, z0), (px, py, z0 + 0.03), 0.005, 0.003, stem_c, stem_c)
        # Main broad palmate blade + 2 side lobes
        leaf(mb, (px, py, z0 + 0.03), az, 0.15 + r.random() * 0.04, 0.13, 0.55, 0.85, leaf_c, leaf_t, taper=0.32)
        leaf(mb, (px, py, z0 + 0.03), az + 0.65, 0.095, 0.075, 0.45, 0.8, leaf_c, leaf_t, taper=0.38)
        leaf(mb, (px, py, z0 + 0.03), az - 0.65, 0.095, 0.075, 0.45, 0.8, leaf_c, leaf_t, taper=0.38)

    if stage == 3:  # Bright yellow trumpet flowers + tiny baby cucumbers
        for i in range(5):
            az = i * 1.9 + 0.4
            z0 = h * (0.30 + 0.12 * i)
            fx, fy = math.cos(az) * 0.11, math.sin(az) * 0.11
            blob(mb, (fx, fy, z0), 0.022, hexc('#F9D62E'), seed=i + 10, squash=(1.2, 1.2, 0.65))
            if i < 3:
                stem(mb, (fx * 0.9, fy * 0.9, z0 - 0.01), (fx * 0.9, fy * 0.9, z0 - 0.09), 0.012, 0.009, hexc('#3A8A2E'), hexc('#52A842'), seg=6)

    if stage == 4:  # Long hanging glossy emerald cucumbers with tiny yellow blossom tips
        for i in range(5):
            az = i * 1.85 + 0.5
            z0 = h * (0.28 + 0.14 * i)
            fx, fy = math.cos(az) * 0.11, math.sin(az) * 0.11
            stem(mb, (math.cos(az) * 0.03, math.sin(az) * 0.03, z0 + 0.03), (fx, fy, z0), 0.004, 0.002, stem_c, stem_c)
            # Hanging cylindrical cucumber fruit (~20cm long)
            stem(mb, (fx, fy, z0), (fx * 1.04, fy * 1.04, z0 - 0.21), 0.022, 0.017, hexc('#226E24'), hexc('#3A9638'), seg=7)
            blob(mb, (fx * 1.04, fy * 1.04, z0 - 0.215), 0.011, hexc('#F2CF38'), seed=i + 40)  # blossom tip
    return mb


def cucumber_withered():
    """Diseased cucumber (downy mildew / fusarium wilt): trellis stands, vine wilted, scorched drooping leaves + yellowed stunted fruit."""
    mb = MeshBuilder()
    r = random.Random(899)
    stake_c = hexc('#92784C')
    stem_c = hexc('#6C5A34')
    leaf_c = hexc('#9E8A3C')
    leaf_t = hexc('#7A582C')
    stem(mb, (-0.06, 0.02, 0), (0.01, 0.0, 1.05), 0.011, 0.009, stake_c, stake_c, seg=5)
    stem(mb, (0.06, -0.02, 0), (0.01, 0.0, 1.05), 0.011, 0.009, stake_c, stake_c, seg=5)
    stem(mb, (0, 0, 0), (0.06, 0.03, 0.72), 0.010, 0.005, stem_c, stem_c)
    for i in range(7):
        az = i * 1.6 + r.uniform(-0.25, 0.25)
        z0 = 0.18 + 0.09 * i
        leaf(mb, (0.02, 0, z0), az, 0.12, 0.095, -0.15, 2.0, leaf_c, leaf_t, taper=0.35)
    for i in range(2):
        az = i * 2.5 + 0.6
        fx, fy = math.cos(az) * 0.10, math.sin(az) * 0.10
        stem(mb, (fx, fy, 0.45 + 0.18 * i), (fx + 0.02, fy, 0.31 + 0.18 * i), 0.016, 0.011, hexc('#9E9244'), hexc('#7A6A30'), seg=6)
    return mb


BUILDERS = {}
for st in range(5):
    BUILDERS[f"tomato_stage_{st}"] = ("tomato", lambda st=st: tomato(st))
    BUILDERS[f"strawberry_stage_{st}"] = ("strawberry", lambda st=st: strawberry(st))
    BUILDERS[f"cucumber_stage_{st}"] = ("cucumber", lambda st=st: cucumber(st))
BUILDERS["tomato_withered"] = ("tomato", tomato_withered)
BUILDERS["strawberry_withered"] = ("strawberry", strawberry_withered)
BUILDERS["cucumber_withered"] = ("cucumber", cucumber_withered)

report = []
for name, (crop, fn) in BUILDERS.items():
    mb = fn()
    mat = L.material(f"HortCrop_{crop}", rough=0.68, double_sided=True)
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    obj = mb.build(name, [mat], COL)
    vs = np.array([v.co[:] for v in obj.data.vertices])
    report.append(f"   {name:22s} tris={mb.tris:4d} height={vs[:, 2].max():.2f} m")
    out_dir = os.path.join(L.MODELS, "crops", crop)
    os.makedirs(out_dir, exist_ok=True)
    L.export_glb(obj, os.path.join(out_dir, f"{name}.glb"))

print("\n".join(report))
print("[hort_crops] done: 18 GLBs generated (tomato, strawberry, cucumber x 6 states)")
