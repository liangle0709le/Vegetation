"""Procedural rebuild of the 24 crop GLBs (SPEC.md §3.2/§3.3).

  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_crops.py -- [--save]

Each model: one mesh, one double-sided vertex-colour material (= one InstancedMesh
draw call per plot), pivot at the root (0,0,0), 300-800 triangles for grown stages,
heights matched to the 2026-12-04 models so the phenology engine's stages read the same:
  rice     0.09 / 0.31 / 0.55 / 0.71 / 0.78 m      wheat    0.08 / 0.12 / 0.45 / 0.76 / 0.81 m
  rapeseed 0.06 / 0.20 / 0.59 / 0.96 / 0.99 m      maize    0.15 / 0.49 / 1.09 / 1.78 / 1.82 m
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
from df_lib import hexc, mix  # noqa: E402

SAVE = "--save" in sys.argv
MAX_TRIS = 800


# ------------------------------------------------------------------ organ builders
def leaf(mb, base, az, length, width, lift, droop, col_base, col_tip, segs=5, fold=0.25, twist=0.0,
         taper=0.75, start_w=0.35):
    """Curved, tapered blade with a V-fold midrib (3 vertices per section)."""
    p = Vector(base)
    el = lift
    v, cols = [], []
    for i in range(segs + 1):
        t = i / segs
        d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        side = Vector((-math.sin(az), math.cos(az), 0.0))
        side = Matrix.Rotation(twist * t, 3, d) @ side
        w = width * (start_w + (1 - start_w) * min(1.0, t * 3.0)) * (1 - t) ** taper if i < segs else 0.0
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
    uv = []
    for i in range(segs + 1):
        t = i / segs
        uv += [(0.0, t), (0.5, t), (1.0, t)]
    mb.add([tuple(x) for x in v], f, cols, mat=0, smooth=True, uvs=uv)
    return p


def stem(mb, base, top, r0, r1, col0, col1, seg=4):
    base, top = Vector(base), Vector(top)
    d = top - base
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r0, r1, d.length, col0, seg=seg, caps=False, top_color=col1,
           mtx=Matrix.Translation(base) @ rot)


def bipyramid(mb, center, axis, length, radius, col, sides=3):
    c, a = Vector(center), Vector(axis).normalized()
    ref = Vector((0, 0, 1)) if abs(a.z) < 0.9 else Vector((1, 0, 0))
    u = a.cross(ref).normalized()
    w = a.cross(u)
    v = [c + a * (length / 2), c - a * (length / 2)]
    for k in range(sides):
        ang = 2 * math.pi * k / sides
        v.append(c + (u * math.cos(ang) + w * math.sin(ang)) * radius)
    f = []
    for k in range(sides):
        i, j = 2 + k, 2 + (k + 1) % sides
        f += [[0, i, j], [1, j, i]]
    mb.add([tuple(x) for x in v], f, col, mat=0, smooth=True)


def curve_pts(base, az, el0, length, droop, n):
    p, el, pts = Vector(base), el0, []
    for i in range(n + 1):
        pts.append(p.copy())
        d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        p = p + d * (length / n)
        el -= droop / n
    return pts


def ribbon3d(mb, pts, widths, az, col0, col1):
    side = Vector((-math.sin(az), math.cos(az), 0.0))
    v, cols, f = [], [], []
    n = len(pts)
    for i, p in enumerate(pts):
        w = widths[i] / 2
        v += [p + side * w, p - side * w]
        c = mix(col0, col1, i / max(1, n - 1))
        cols += [c, c]
    for i in range(n - 1):
        a = 2 * i
        f.append([a, a + 1, a + 3, a + 2])
    mb.add([tuple(x) for x in v], f, cols, mat=0, smooth=True)


# ------------------------------------------------------------------ crops
def grass_clump(mb, r, n_tillers, height, leaf_len, leaf_w, cols, leaves_per=3, spread=0.06, droop=1.1,
                lodge=0.0, stem_col=None, lift=(52, 78)):
    """Tillered grass habit shared by rice & wheat. Returns tiller tops."""
    base_c, tip_c = cols
    tops = []
    for k in range(n_tillers):
        az = 2 * math.pi * k / n_tillers + r.uniform(-0.3, 0.3)
        tilt = r.uniform(0.04, 0.16) + lodge
        h = height * r.uniform(0.86, 1.0)
        b = Vector((math.cos(az) * spread * r.random(), math.sin(az) * spread * r.random(), 0.0))
        top = b + Vector((math.cos(az) * math.sin(tilt) * h, math.sin(az) * math.sin(tilt) * h, math.cos(tilt) * h))
        stem(mb, b, top, 0.006, 0.0035, stem_col or base_c, mix(stem_col or base_c, tip_c, 0.4))
        tops.append((top, az, tilt))
        for j in range(leaves_per):
            t = (j + 0.6) / (leaves_per + 0.4)
            lb = b.lerp(top, t * 0.55)
            leaf(mb, lb, az + r.uniform(-0.9, 0.9), leaf_len * r.uniform(0.75, 1.05), leaf_w,
                 math.radians(r.uniform(*lift)) - lodge * 0.8, droop * r.uniform(0.8, 1.2), base_c, tip_c,
                 segs=4)
    return tops


def rice(stage):
    r = random.Random(100 + stage)
    mb = L.MeshBuilder()
    G0, G1 = hexc("#3f6f2a"), hexc("#86b84f")
    if stage == 0:
        for k in range(4):
            leaf(mb, (0, 0, 0), k * 1.7 + 0.3, 0.095, 0.007, math.radians(78), 0.5, G0, G1, segs=4)
        stem(mb, (0, 0, -0.01), (0, 0, 0.03), 0.004, 0.003, G0, G0)
    elif stage == 1:
        grass_clump(mb, r, 5, 0.15, 0.28, 0.011, (G0, G1), leaves_per=2, droop=0.55, lift=(68, 84))
    elif stage == 2:
        grass_clump(mb, r, 9, 0.3, 0.44, 0.016, (G0, G1), leaves_per=3, droop=0.75, spread=0.07, lift=(64, 84))
    elif stage in (3, 4):
        ripe = stage == 4
        lc0, lc1 = (hexc("#62803a"), hexc("#c2b558")) if ripe else (G0, hexc("#7fb34a"))
        tops = grass_clump(mb, r, 9, 0.56 if not ripe else 0.7, 0.44, 0.016, (lc0, lc1), leaves_per=2,
                           droop=0.95, spread=0.08, stem_col=hexc("#8a9a4a") if ripe else None, lift=(60, 82))
        for top, az, tilt in tops[:7]:
            pc0, pc1 = (hexc("#c9a443"), hexc("#e2c35e")) if ripe else (hexc("#93b45a"), hexc("#c7d68a"))
            droop = 2.6 if ripe else 1.0
            pts = curve_pts(top, az, math.radians(80), 0.2, droop, 5)
            ribbon3d(mb, pts, [0.006] * 6, az, pc0, pc1)
            for bi in range(3):
                p0 = pts[2 + bi]
                bpts = curve_pts(p0, az + r.uniform(-0.6, 0.6), math.radians(40) - droop * 0.35, 0.07, droop * 0.4, 3)
                ribbon3d(mb, bpts, [0.016, 0.014, 0.011, 0.004], az, pc0, pc1)
            if not ripe:
                for gi in range(3):
                    bipyramid(mb, pts[2 + gi] + Vector((0, 0, 0.004)), (0, 0, 1), 0.01, 0.003, hexc("#f4f0d8"))
    return mb


def rice_withered():
    r = random.Random(150)
    mb = L.MeshBuilder()
    tops = grass_clump(mb, r, 7, 0.5, 0.4, 0.012, (hexc("#7a6236"), hexc("#b89a5c")), leaves_per=2, droop=1.6,
                       lodge=1.05, spread=0.06, stem_col=hexc("#8b7444"))
    for top, az, tilt in tops[:4]:
        pts = curve_pts(top, az, math.radians(-10), 0.16, 1.2, 4)
        ribbon3d(mb, pts, [0.008, 0.016, 0.016, 0.012, 0.004], az, hexc("#8f7440"), hexc("#a98c50"))
    return mb


def wheat(stage):
    r = random.Random(200 + stage)
    mb = L.MeshBuilder()
    G0, G1 = hexc("#46773a"), hexc("#94c06a")
    if stage == 0:
        for k in range(2):
            leaf(mb, (0, 0, 0), k * 2.6, 0.085, 0.006, math.radians(80), 0.4, G0, G1, segs=4)
    elif stage == 1:
        for k in range(8):
            leaf(mb, (0, 0, 0), k * 0.8 + r.uniform(-0.2, 0.2), r.uniform(0.15, 0.2), 0.011,
                 math.radians(r.uniform(45, 66)), 0.7, G0, G1, segs=4)
    elif stage == 2:
        grass_clump(mb, r, 6, 0.4, 0.26, 0.012, (G0, G1), leaves_per=3, droop=0.8, spread=0.05, lift=(60, 82))
    elif stage in (3, 4):
        ripe = stage == 4
        lc0, lc1 = (hexc("#b19a52"), hexc("#dcc685")) if ripe else (G0, hexc("#86b45e"))
        tops = grass_clump(mb, r, 6, 0.62 if not ripe else 0.66, 0.22, 0.014, (lc0, lc1), leaves_per=1,
                           droop=0.9, spread=0.05, stem_col=hexc("#d2bd76") if ripe else hexc("#6f9a4a"))
        ec0, ec1 = (hexc("#cfae5a"), hexc("#ecd38a")) if ripe else (hexc("#7fa858"), hexc("#b9d088"))
        for top, az, tilt in tops:
            axis = Vector((math.cos(az) * math.sin(tilt + (0.25 if ripe else 0.0)),
                           math.sin(az) * math.sin(tilt + (0.25 if ripe else 0.0)), 1.0)).normalized()
            n = 6
            for k in range(n):
                c = top + axis * (0.012 + k * 0.015)
                for s in (-1, 1):
                    side = Vector((-math.sin(az + k * 0.3), math.cos(az + k * 0.3), 0)) * s * 0.0065
                    col = mix(ec0, ec1, k / n)
                    bipyramid(mb, c + side, axis, 0.019, 0.0055, col)
                    awn_tip = c + side * 2.2 + axis * 0.07
                    mb.add([tuple(c + side), tuple(c + side + axis * 0.004 + side * 0.15), tuple(awn_tip)],
                           [[0, 1, 2]], [col, col, mix(col, hexc("#f2e2a8"), 0.5)], mat=0, smooth=True)
    return mb


def wheat_withered():
    r = random.Random(250)
    mb = L.MeshBuilder()
    tops = grass_clump(mb, r, 5, 0.5, 0.22, 0.012, (hexc("#7d6539"), hexc("#a8905a")), leaves_per=2, droop=1.4,
                       lodge=1.1, spread=0.05, stem_col=hexc("#8c7646"))
    for top, az, tilt in tops:
        axis = Vector((math.cos(az), math.sin(az), -0.15)).normalized()
        for k in range(5):
            bipyramid(mb, top + axis * (0.015 + k * 0.016), axis, 0.02, 0.006, hexc("#8f7746"))
    return mb


def rapeseed(stage):
    r = random.Random(300 + stage)
    mb = L.MeshBuilder()
    L0, L1 = hexc("#456f45"), hexc("#7ea56c")
    if stage == 0:
        for k in range(2):
            leaf(mb, (0, 0, 0.02), k * math.pi, 0.035, 0.03, math.radians(20), 0.2, L0, L1, segs=3, taper=0.4,
                 start_w=0.6)
        stem(mb, (0, 0, -0.01), (0, 0, 0.022), 0.003, 0.003, L0, L0)
        for k in range(2):
            leaf(mb, (0, 0, 0.02), k * math.pi + 1.57, 0.05, 0.026, math.radians(55), 0.4, L0, L1, segs=3,
                 taper=0.5, start_w=0.5)
        return mb
    if stage == 1:
        for k in range(9):
            leaf(mb, (0, 0, 0.005), k * 2.4, r.uniform(0.17, 0.23), r.uniform(0.07, 0.09),
                 math.radians(r.uniform(52, 74)), 0.6, L0, L1, segs=5, taper=0.55, start_w=0.25, fold=0.15)
        return mb
    # rosette at the base
    for k in range(6):
        leaf(mb, (0, 0, 0.01), k * 2.4, r.uniform(0.16, 0.22), 0.075, math.radians(r.uniform(25, 45)), 0.6,
             L0 if stage < 4 else hexc("#7a8a4a"), L1 if stage < 4 else hexc("#b0a75e"), segs=4, taper=0.55,
             start_w=0.3, fold=0.15)
    H = {2: 0.55, 3: 0.9, 4: 0.94}[stage]
    top = Vector((0, 0, H))
    stem(mb, (0, 0, 0), top, 0.012, 0.006, hexc("#4e7a45"), hexc("#7ea56c") if stage < 4 else hexc("#a7a560"), seg=5)
    # clasping stem leaves
    for k in range(3):
        z = H * (0.25 + 0.18 * k)
        leaf(mb, (0, 0, z), k * 2.1, 0.12 - 0.02 * k, 0.04, math.radians(40), 0.5, L0, L1, segs=3, taper=0.6)
    # branches with racemes
    racemes = [(top, 0.0, 0.0)]
    nb = 0 if stage == 2 else 5
    for k in range(nb):
        az = k * 1.26 + r.uniform(-0.3, 0.3)
        bz = H * (0.5 + 0.08 * k)
        b0 = Vector((0, 0, bz))
        b1 = b0 + Vector((math.cos(az) * 0.12, math.sin(az) * 0.12, H - bz - 0.06 + r.uniform(-0.04, 0.02)))
        stem(mb, b0, b1, 0.005, 0.004, hexc("#5f8a50"), hexc("#86ad6e"), seg=4)
        racemes.append((b1, az, 0.2))
    for rp, az, tilt in racemes:
        if stage == 2:
            for k in range(9):
                a = k * 2.4
                rr = 0.012 + 0.01 * (k % 3)
                bipyramid(mb, rp + Vector((math.cos(a) * rr, math.sin(a) * rr, 0.01 * (k % 3))), (0, 0, 1), 0.016,
                          0.007, hexc("#b8c95a"))
        elif stage == 3:
            nf = 13
            for k in range(nf):
                a = k * 2.4
                t = k / nf
                rr = 0.012 + 0.04 * math.sqrt(t)
                c = rp + Vector((math.cos(a) * rr, math.sin(a) * rr, 0.02 - 0.07 * t))
                y1 = hexc("#f7d62c") if k % 3 else hexc("#ffe45c")
                for pa in (a, a + math.pi / 2):
                    dx, dy = math.cos(pa) * 0.019, math.sin(pa) * 0.019
                    mb.add([(c.x - dx, c.y - dy, c.z), (c.x, c.y, c.z + 0.006), (c.x + dx, c.y + dy, c.z),
                            (c.x, c.y, c.z - 0.004)], [[0, 1, 2, 3]], y1, mat=0, smooth=True)
            for k in range(3):
                bipyramid(mb, rp + Vector((0.005 * (k - 1), 0, 0.03 + 0.008 * k)), (0, 0, 1), 0.014, 0.006,
                          hexc("#d6d54e"))
        else:
            for k in range(11):
                a = k * 2.4
                z = -0.02 - 0.012 * k
                b0 = rp + Vector((0, 0, z))
                tip = b0 + Vector((math.cos(a) * 0.045, math.sin(a) * 0.045, 0.06))
                stem(mb, b0, tip, 0.0035, 0.0015, hexc("#a9a85c"), hexc("#c9b46a"), seg=3)
    return mb


def rapeseed_withered():
    r = random.Random(350)
    mb = L.MeshBuilder()
    for k in range(6):
        leaf(mb, (0, 0, 0.005), k * 2.4, r.uniform(0.15, 0.2), 0.07, math.radians(r.uniform(5, 18)), 0.6,
             hexc("#7b6a3c"), hexc("#a8935a"), segs=4, taper=0.55, start_w=0.3, fold=0.1)
    pts = curve_pts((0, 0, 0), 0.4, math.radians(35), 0.42, 0.9, 5)
    for a, b in zip(pts[:-1], pts[1:]):
        stem(mb, a, b, 0.009, 0.007, hexc("#8a7647"), hexc("#9c8650"), seg=4)
    for k in range(8):
        tip = pts[-1] + Vector((math.cos(k) * 0.05, math.sin(k) * 0.05, -0.02))
        stem(mb, pts[-1], tip, 0.003, 0.0015, hexc("#9b8550"), hexc("#b49a5e"), seg=3)
    return mb


def maize(stage):
    r = random.Random(400 + stage)
    mb = L.MeshBuilder()
    G0, G1 = hexc("#3a6f2c"), hexc("#82b14c")
    if stage == 0:
        stem(mb, (0, 0, -0.01), (0, 0, 0.06), 0.008, 0.006, G0, G0, seg=5)
        for k in range(3):
            leaf(mb, (0, 0, 0.02 + 0.015 * k), k * 2.3, 0.13, 0.022, math.radians(70), 0.7, G0, G1, segs=4)
        return mb
    spec = {1: (0.26, 5, 0.36, 0.045, 66, 0.9), 2: (0.8, 8, 0.56, 0.07, 58, 1.15), 3: (1.42, 11, 0.64, 0.085, 50, 1.4),
            4: (1.44, 11, 0.62, 0.085, 50, 1.45)}
    H, nl, ll, lw, lift0, droop0 = spec[stage]
    dry = stage == 4
    sc0, sc1 = (hexc("#6f8f3e"), hexc("#a6a65a")) if dry else (hexc("#4e7f34"), hexc("#7ea54a"))
    nodes = 6
    for k in range(nodes):
        z0, z1 = H * k / nodes, H * (k + 1) / nodes
        stem(mb, (0, 0, z0), (0, 0, z1), 0.022 - 0.012 * k / nodes, 0.02 - 0.012 * (k + 1) / nodes,
             mix(sc0, sc1, k / nodes), mix(sc0, sc1, (k + 1) / nodes), seg=6)
    for k in range(nl):
        t = (k + 0.5) / nl
        z = H * (0.06 + 0.9 * t)
        az = k * math.pi + r.uniform(-0.35, 0.35)
        c0, c1 = (G0, G1)
        if dry:
            c0, c1 = mix(G0, hexc("#9a9a4a"), 0.3 + 0.5 * (1 - t)), mix(G1, hexc("#d8c27c"), 0.5 + 0.4 * (1 - t))
        leaf(mb, (0, 0, z), az, ll * (1.05 - 0.5 * abs(t - 0.45)), lw, math.radians(lift0 + 14 * t),
             droop0 + r.uniform(-0.2, 0.25), c0, c1, segs=6 if stage >= 2 else 5, fold=0.2, twist=0.4)
    if stage >= 3:
        tc0, tc1 = (hexc("#c6b66a"), hexc("#e3d28e")) if not dry else (hexc("#b39a5c"), hexc("#cdb579"))
        top = Vector((0, 0, H))
        stem(mb, top, top + Vector((0, 0, 0.36)), 0.006, 0.002, tc0, tc1, seg=4)
        for k in range(7):
            az = k * 0.9
            b = top + Vector((0, 0, 0.04 + 0.03 * (k % 3)))
            pts = curve_pts(b, az, math.radians(55), 0.2, 1.2, 3)
            ribbon3d(mb, pts, [0.006, 0.006, 0.005, 0.002], az, tc0, tc1)
        # ear with husk and silk on the upper-middle node
        ez = H * 0.5
        az = 0.6
        axis = Vector((math.cos(az) * 0.35, math.sin(az) * 0.35, 1)).normalized()
        base = Vector((math.cos(az) * 0.03, math.sin(az) * 0.03, ez))
        husk = hexc("#9fbf62") if not dry else hexc("#d4c18a")
        if dry:
            cob = base + axis * 0.1
            mb.cyl((0, 0, 0), 0.026, 0.02, 0.17, hexc("#e8b73a"), seg=6, top_color=hexc("#f0c94c"),
                   mtx=Matrix.Translation(base + axis * 0.02) @ axis.to_track_quat("Z", "Y").to_matrix().to_4x4())
            for k in range(3):
                a2 = az + k * 2.1
                leaf(mb, base + axis * 0.02, a2, 0.15, 0.04, math.radians(70), 0.9, husk, hexc("#e6d6a2"), segs=3)
        else:
            mb.cyl((0, 0, 0), 0.032, 0.012, 0.2, husk, seg=6, top_color=mix(husk, hexc("#c9d88a"), 0.5),
                   mtx=Matrix.Translation(base) @ axis.to_track_quat("Z", "Y").to_matrix().to_4x4())
            silk_b = base + axis * 0.2
            for k in range(3):
                stem(mb, silk_b, silk_b + Vector((math.cos(k * 2.1) * 0.03, math.sin(k * 2.1) * 0.03, 0.05)),
                     0.004, 0.001, hexc("#c78150"), hexc("#a85a3a"), seg=3)
    return mb


def maize_withered():
    r = random.Random(450)
    mb = L.MeshBuilder()
    sc0, sc1 = hexc("#7f6b3c"), hexc("#a38c55")
    stem(mb, (0, 0, 0), (0, 0, 0.18), 0.022, 0.02, sc0, sc0, seg=6)
    p0 = Vector((0, 0, 0.18))
    axis = Vector((1.0, -0.35, 0.18)).normalized()
    for k in range(5):
        a, b = p0 + axis * (0.16 * k), p0 + axis * (0.16 * (k + 1))
        stem(mb, a, b, 0.02 - 0.002 * k, 0.018 - 0.002 * k, mix(sc0, sc1, k / 5), mix(sc0, sc1, (k + 1) / 5), seg=6)
        for s in (-1, 1):
            leaf(mb, b, -0.33 + s * 1.3 + r.uniform(-0.3, 0.3), 0.36, 0.06, math.radians(r.uniform(-8, 12)), 0.6,
                 hexc("#8a7442"), hexc("#b49c62"), segs=4, fold=0.1, twist=0.8)
    return mb


BUILDERS = {}
for st in range(5):
    BUILDERS[f"rice_stage_{st}"] = ("rice", lambda st=st: rice(st))
    BUILDERS[f"wheat_stage_{st}"] = ("wheat", lambda st=st: wheat(st))
    BUILDERS[f"rapeseed_stage_{st}"] = ("rapeseed", lambda st=st: rapeseed(st))
    BUILDERS[f"maize_stage_{st}"] = ("maize", lambda st=st: maize(st))
BUILDERS["rice_withered"] = ("rice", rice_withered)
BUILDERS["wheat_withered"] = ("wheat", wheat_withered)
BUILDERS["rapeseed_withered"] = ("rapeseed", rapeseed_withered)
BUILDERS["maize_withered"] = ("maize", maize_withered)

COL = L.collection("Collection")
report = []
for name, (crop, fn) in BUILDERS.items():
    mb = fn()
    tris = mb.tris
    assert tris <= MAX_TRIS, f"{name}: {tris} tris exceeds SPEC 3.2 budget"
    mat = L.material(f"Crop_{crop.capitalize()}", rough=0.72, double_sided=True)
    old = bpy.data.objects.get(name)
    loc = old.location.copy() if old else Vector((0, 0, 0))
    old_mesh = old.data if old else None
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    obj = mb.build(name, [mat], COL)
    obj.data.name = name
    if old_mesh is not None:
        for o in bpy.data.objects:
            if o.type == "MESH" and o.data == old_mesh:
                o.data = obj.data
    vs = np.array([v.co[:] for v in obj.data.vertices])
    report.append(f"   {name:20s} tris={tris:4d} height={vs[:, 2].max():.2f} m  radius={np.hypot(vs[:, 0], vs[:, 1]).max():.2f} m")
    L.export_glb(obj, os.path.join(L.MODELS, "crops", crop, f"{name}.glb"))
    obj.location = loc
print("\n".join(report))
if SAVE:
    bpy.ops.wm.save_mainfile(compress=True)
    print("[crops] saved .blend")
