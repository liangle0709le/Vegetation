"""Procedural rebuild of the 24 m farmland frame and the four 8.8 m plot tiles (SPEC.md §2).

  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_farmland.py -- [--save]

Exports (all Draco, origin (0,0,0), planting surface on Y = 0):
  public/models/terrain/farmland_base.glb           Farmland_Frame            (<= 10,000 tris)
  public/models/terrain/plots/plot_paddy.glb        Paddy_Soil + Paddy_Water  (water at +0.045 m)
  public/models/terrain/plots/plot_dryland.glb      Dryland_Soil              (12 N-S ridges on the crop columns)
  public/models/terrain/plots/plot_mulch.glb        Mulch_Soil                (6 film beds, 144 planting holes, drip lines)
  public/models/terrain/plots/plot_greenhouse.glb   Greenhouse_Base + Greenhouse_Film
The layout reproduces the 2026-12-04 frame exactly (canal/ditch/bund extents, sluice
and outlet positions, 1.6 m cross walk, centre platform top at 0.22 m, sign piers at
(+-1.15, +-1.15)); only the modelling detail changes.
"""
import math
import os
import random
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix  # noqa: E402

SAVE = "--save" in sys.argv
rng = random.Random(2412)
COL = L.collection("Collection")

GRASS = [hexc("#6b8749"), hexc("#5b7841"), hexc("#7b9555"), hexc("#647f45")]
EARTH, EARTH_D = hexc("#6b5a42"), hexc("#4d4030")
GRAVEL, GRAVEL_D = hexc("#bcb4a3"), hexc("#a0988a")
CURB, CONC, CONC_D, COPING = hexc("#cdcabf"), hexc("#b6b3a8"), hexc("#8e8b80"), hexc("#d3d0c6")
WOOD, WOOD_D = hexc("#80603f"), hexc("#5a4330")
STEEL, GATE_BLUE, WHEEL_RED = hexc("#8c959b"), hexc("#4f7486"), hexc("#b4432e")
STONE, STONE_D = hexc("#aaaaa4"), hexc("#8f8f89")
MUD_BANK, DITCH_FLOOR = hexc("#6e744a"), hexc("#4b4636")


def grass_col(p):
    n = noise.noise(Vector((p[0] * 0.9, p[1] * 0.9, 3.3)))
    m = noise.noise(Vector((p[0] * 3.1, p[1] * 3.1, 7.7)))
    return mix(mix(GRASS[1], GRASS[2], 0.5 + 0.8 * n), GRASS[0], 0.3 + 0.4 * m)


def seg_count(length, step=1.0):
    return max(1, int(round(length / step)))


# ------------------------------------------------------------------ primitives
def bund(mb, x0, x1, y0, y1, top, bottom=-0.3, chamfer=0.05, mat=0, step=1.0):
    """Earth bund with chamfered grassy top; long axis subdivided for colour variation."""
    along_x = (x1 - x0) >= (y1 - y0)
    n = seg_count((x1 - x0) if along_x else (y1 - y0), step)
    c = chamfer
    rows = []
    for k in range(n + 1):
        t = k / n
        if along_x:
            x = x0 + (x1 - x0) * t
            ring = [(x, y0, bottom), (x, y0, top - c), (x, y0 + c, top), (x, y1 - c, top), (x, y1, top - c), (x, y1, bottom)]
        else:
            y = y0 + (y1 - y0) * t
            ring = [(x1, y, bottom), (x1, y, top - c), (x1 - c, y, top), (x0 + c, y, top), (x0, y, top - c), (x0, y, bottom)]
        rows.append(ring)
    v, f, cols = [], [], []
    for ring in rows:
        for i, p in enumerate(ring):
            v.append(p)
            if i in (0, 5):
                cols.append(EARTH_D)
            elif i in (1, 4):
                cols.append(mix(EARTH, grass_col(p), 0.55))
            else:
                cols.append(grass_col(p))
    for k in range(n):
        a, b = k * 6, (k + 1) * 6
        for i in range(5):
            f.append([b + i, b + i + 1, a + i + 1, a + i])
    # end caps
    f.append([0, 1, 2, 3, 4, 5])
    e = n * 6
    f.append([e + 5, e + 4, e + 3, e + 2, e + 1, e])
    mb.add(np.array(v), f, cols, mat=mat, smooth=False)


def strip(mb, x0, x1, y0, y1, z, color_fn, mat, step=0.8):
    """Flat top surface subdivided along its long axis (for vertex-colour noise)."""
    along_x = (x1 - x0) >= (y1 - y0)
    n = seg_count((x1 - x0) if along_x else (y1 - y0), step)
    v = []
    for k in range(n + 1):
        t = k / n
        if along_x:
            x = x0 + (x1 - x0) * t
            v += [(x, y0, z), (x, y1, z)]
        else:
            y = y0 + (y1 - y0) * t
            v += [(x1, y, z), (x0, y, z)]
    f = []
    for k in range(n):
        a = 2 * k
        f.append([a, a + 2, a + 3, a + 1] if along_x else [a, a + 2, a + 3, a + 1])
    vv = np.array(v)
    e1, e2 = vv[2] - vv[0], vv[1] - vv[0]
    if e1[0] * e2[1] - e1[1] * e2[0] < 0:
        f = [q[::-1] for q in f]
    mb.add(vv, f, [color_fn(p) for p in vv], mat=mat, smooth=False)


def gravel_col(p):
    n = noise.noise(Vector((p[0] * 2.3, p[1] * 2.3, 1.1)))
    return mix(GRAVEL_D, GRAVEL, 0.5 + 0.9 * n)


def segmented_wall(mb, x0, x1, y0, y1, z0, z1, color, mat, seg=2.0, gap=0.02, cap=None):
    along_x = (x1 - x0) >= (y1 - y0)
    length = (x1 - x0) if along_x else (y1 - y0)
    n = max(1, int(round(length / seg)))
    for k in range(n):
        a = k * length / n + gap / 2
        b = (k + 1) * length / n - gap / 2
        tone = mix(color, CONC_D, 0.12 * rng.random())
        if along_x:
            mb.box(((x0 + a + x0 + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (b - a, y1 - y0, z1 - z0), tone, mat=mat)
            if cap:
                mb.box(((x0 + a + x0 + b) / 2, (y0 + y1) / 2, z1 + 0.02), (b - a, y1 - y0 + 0.06, 0.04), cap, mat=mat)
        else:
            mb.box(((x0 + x1) / 2, (y0 + a + y0 + b) / 2, (z0 + z1) / 2), (x1 - x0, b - a, z1 - z0), tone, mat=mat)
            if cap:
                mb.box(((x0 + x1) / 2, (y0 + a + y0 + b) / 2, z1 + 0.02), (x1 - x0 + 0.06, b - a, 0.04), cap, mat=mat)


def tufts(mb, x0, x1, y0, y1, z, count, mat):
    for _ in range(count):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        h = rng.uniform(0.06, 0.14)
        base = grass_col((x, y))
        tip = mix(base, hexc("#a9c06a"), 0.5)
        for k in range(3):
            a = rng.uniform(0, math.pi)
            dx, dy = math.cos(a) * 0.035, math.sin(a) * 0.035
            lean = (rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03))
            mb.add([(x - dx, y - dy, z), (x + dx, y + dy, z), (x + lean[0], y + lean[1], z + h)],
                   [[0, 1, 2]], [base, base, tip], mat=mat, smooth=True)


def sluice_gate(mb, cx, cy, facing_x, mat_conc, mat_steel):
    """Concrete posts, painted steel gate leaf, lifting stem and red hand wheel."""
    r = Matrix.Rotation(0 if facing_x else math.pi / 2, 4, "Z")
    mt = Matrix.Translation((cx, cy, 0)) @ r
    for s in (-1, 1):
        mb.box((0, s * 0.31, 0.14), (0.16, 0.1, 0.52), CONC, mat=mat_conc, mtx=mt)
    mb.box((0, 0, 0.42), (0.18, 0.72, 0.07), COPING, mat=mat_conc, mtx=mt)
    mb.box((0.02, 0, 0.06), (0.03, 0.52, 0.34), GATE_BLUE, mat=mat_steel, mtx=mt)
    mb.cyl((0.02, 0, 0.2), 0.012, 0.012, 0.46, STEEL, seg=6, mat=mat_steel, mtx=mt)
    wheel_c = mt @ Vector((0.02, 0, 0.67))
    n = 10
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        p0 = Vector((math.cos(a0) * 0.09, math.sin(a0) * 0.09, 0))
        p1 = Vector((math.cos(a1) * 0.09, math.sin(a1) * 0.09, 0))
        mid = (p0 + p1) / 2
        ln = (p1 - p0).length
        ang = math.atan2(p1.y - p0.y, p1.x - p0.x)
        m = Matrix.Translation(wheel_c) @ r @ Matrix.Translation(mid) @ Matrix.Rotation(ang, 4, "Z")
        mb.box((0, 0, 0), (ln + 0.01, 0.018, 0.018), WHEEL_RED, mat=mat_steel, mtx=m)
    for k in range(3):
        a = k * math.pi / 3
        m = Matrix.Translation(wheel_c) @ r @ Matrix.Rotation(a, 4, "Z")
        mb.box((0, 0, 0), (0.18, 0.012, 0.012), WHEEL_RED, mat=mat_steel, mtx=m)


def outlet(mb, cx, cy, dir_xy, mat_conc, mat_steel):
    """Concrete headwall with a drain pipe pointing into the ditch."""
    ang = math.atan2(dir_xy[1], dir_xy[0])
    mt = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(ang, 4, "Z")
    mb.box((0, 0, -0.04), (0.14, 0.6, 0.26), CONC, mat=mat_conc, mtx=mt)
    mb.box((0, 0, 0.1), (0.18, 0.66, 0.04), COPING, mat=mat_conc, mtx=mt)
    mb.cyl((0, 0, 0), 0.075, 0.075, 0.32, CONC_D, seg=8, mat=mat_conc,
           mtx=mt @ Matrix.Translation((0.02, 0, -0.06)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))


# ------------------------------------------------------------------ farmland frame
def build_frame():
    mb = L.MeshBuilder()
    M_EARTH, M_GRASS, M_GRAVEL, M_CONC, M_IRR, M_DRAIN, M_WOOD, M_STEEL = range(8)
    # subsoil block / socket floor
    mb.box((0, 0, -0.45), (24, 24, 0.3), EARTH_D, mat=M_EARTH)
    # outer bunds (tops as in the original frame)
    bund(mb, -12.0, -11.3, -12.0, 12.0, 0.26, mat=M_GRASS)
    bund(mb, -11.3, 12.0, -12.0, -10.9, 0.18, mat=M_GRASS)
    bund(mb, -11.3, 11.2, 11.3, 12.0, 0.26, mat=M_GRASS)
    bund(mb, 11.2, 12.0, -10.9, 12.0, 0.20, mat=M_GRASS)
    # inner bunds around the four sockets + 1.6 m cross
    bund(mb, -11.3, -10.1, -10.9, -9.8, 0.22, mat=M_GRASS)
    bund(mb, -10.07, -9.6, -9.8, 10.07, 0.22, mat=M_GRASS)
    bund(mb, -9.6, 9.9, -10.1, -9.6, 0.16, mat=M_GRASS)
    bund(mb, -9.6, 9.6, 9.6, 10.07, 0.22, mat=M_GRASS)
    bund(mb, 9.6, 10.2, -9.6, 9.9, 0.16, mat=M_GRASS)
    bund(mb, -9.6, -0.8, -0.8, 0.8, 0.18, mat=M_GRASS)
    bund(mb, 0.8, 9.6, -0.8, 0.8, 0.18, mat=M_GRASS)
    bund(mb, -0.8, 0.8, -9.6, -0.8, 0.18, mat=M_GRASS)
    bund(mb, -0.8, 0.8, 0.8, 9.6, 0.18, mat=M_GRASS)
    # gravel walks with concrete kerbs (south service walk + cross walk)
    strip(mb, -11.6, 11.6, -11.79, -11.11, 0.195, gravel_col, M_GRAVEL)
    for y in (-11.84, -11.06):
        mb.box((0, y, 0.2), (23.2, 0.07, 0.05), CURB, mat=M_CONC)
    for a, b in ((-9.5, -1.15), (1.15, 9.5)):
        strip(mb, a, b, -0.46, 0.46, 0.19, gravel_col, M_GRAVEL)
        strip(mb, -0.46, 0.46, a, b, 0.19, gravel_col, M_GRAVEL)
        for s in (-1, 1):
            mb.box(((a + b) / 2, s * 0.5, 0.2), (b - a, 0.07, 0.05), CURB, mat=M_CONC)
            mb.box((s * 0.5, (a + b) / 2, 0.2), (0.07, b - a, 0.05), CURB, mat=M_CONC)
    # stone observation platform (top at 0.22) on a grassy plinth
    mb.box((0, 0, 0.02), (2.3, 2.3, 0.36), mix(EARTH, GRASS[1], 0.5), mat=M_GRASS)
    mb.box((0, 0, 0.185), (2.18, 2.18, 0.03), STONE_D, mat=M_CONC)
    for i in range(6):
        for j in range(6):
            t = mix(STONE, STONE_D, 0.25 * rng.random())
            mb.box((-0.875 + i * 0.35, -0.875 + j * 0.35, 0.21), (0.335, 0.335, 0.02), t, mat=M_CONC)
    # sign piers at (+-1.15, +-1.15)
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box((sx * 1.15, sy * 1.15, 0.055), (0.5, 0.5, 0.22), STONE_D, mat=M_CONC)
            mb.box((sx * 1.15, sy * 1.15, 0.175), (0.54, 0.54, 0.03), STONE, mat=M_CONC)
    # concrete-lined irrigation canals (north + west), floor -0.1, water top +0.09
    strip(mb, -12.0, 10.8, 10.23, 11.3, -0.1, lambda p: CONC_D, M_CONC, step=2.0)
    strip(mb, -11.3, -10.23, -9.8, 10.23, -0.1, lambda p: CONC_D, M_CONC, step=2.0)
    segmented_wall(mb, -10.8, 10.8, 10.07, 10.23, -0.3, 0.2, CONC, M_CONC, cap=COPING)
    segmented_wall(mb, -10.23, -10.07, -10.0, 10.07, -0.3, 0.2, CONC, M_CONC, cap=COPING)
    segmented_wall(mb, -11.3, 10.8, 11.27, 11.33, -0.1, 0.24, CONC, M_CONC)
    segmented_wall(mb, -11.33, -11.27, -9.8, 11.3, -0.1, 0.24, CONC, M_CONC)
    mb.box((10.75, 11.0, -0.03), (1.3, 0.6, 0.54), CONC, mat=M_CONC)                 # NE junction box
    mb.box((10.75, 11.0, 0.26), (1.36, 0.66, 0.05), COPING, mat=M_CONC)
    mb.box((-10.75, 10.75, -0.2), (1.06, 1.06, 0.02), CONC_D, mat=M_CONC)
    # irrigation water
    mb.box((-0.55, 10.75, -0.005), (22.5, 1.04, 0.19), (1, 1, 1, 1), mat=M_IRR)
    mb.box((-10.75, 0.475, -0.005), (1.04, 20.45, 0.19), (1, 1, 1, 1), mat=M_IRR)
    # earthen drainage ditches (south + east) with sloped banks, water top -0.14
    strip(mb, -10.1, 11.2, -10.85, -10.15, -0.3, lambda p: DITCH_FLOOR, M_EARTH, step=2.0)
    strip(mb, 10.25, 11.15, -10.9, 11.3, -0.3, lambda p: DITCH_FLOOR, M_EARTH, step=2.0)
    for (x0, x1, y0, y1, zt_a, zt_b, axis) in [(-10.1, 11.2, -10.9, -10.75, 0.18, -0.3, "s"),
                                                 (-9.6, 10.2, -10.25, -10.1, -0.3, 0.16, "s"),
                                                 (11.05, 11.2, -10.9, 11.3, -0.3, 0.2, "e"),
                                                 (10.2, 10.35, -10.1, 9.9, 0.16, -0.3, "e")]:
        if axis == "s":
            v = [(x0, y0, zt_a), (x1, y0, zt_a), (x1, y1, zt_b), (x0, y1, zt_b)]
        else:
            v = [(x0, y0, zt_a), (x1, y0, zt_b), (x1, y1, zt_b), (x0, y1, zt_a)]
        vv = np.array(v)
        e1, e2 = vv[1] - vv[0], vv[3] - vv[0]
        nz = e1[0] * e2[1] - e1[1] * e2[0]
        face = [0, 1, 2, 3] if nz > 0 else [3, 2, 1, 0]
        mb.add(vv, [face], [mix(MUD_BANK, grass_col(p), 0.4) for p in vv], mat=M_EARTH, smooth=False)
    mb.box((0.55, -10.5, -0.22), (21.3, 0.8, 0.16), (1, 1, 1, 1), mat=M_DRAIN)
    mb.box((10.7, 0.2, -0.22), (0.95, 22.2, 0.16), (1, 1, 1, 1), mat=M_DRAIN)
    # sluice gates (west canal -> SW plot, north canal -> NW & NE plots, cross gate SW -> SE)
    sluice_gate(mb, -9.9, -5.2, True, M_CONC, M_STEEL)
    sluice_gate(mb, -5.2, 9.9, False, M_CONC, M_STEEL)
    sluice_gate(mb, 5.2, 9.9, False, M_CONC, M_STEEL)
    sluice_gate(mb, 0.72, -5.2, True, M_CONC, M_STEEL)
    # drainage outlets into the ditches
    outlet(mb, -5.2, -9.85, (0, -1), M_CONC, M_STEEL)
    outlet(mb, 5.2, -9.85, (0, -1), M_CONC, M_STEEL)
    outlet(mb, 9.9, -5.2, (1, 0), M_CONC, M_STEEL)
    outlet(mb, 9.9, 5.2, (1, 0), M_CONC, M_STEEL)
    # south timber footbridge over the drain (deck x+-0.75, y -11.1..-9.6)
    for s in (-1, 1):
        mb.box((s * 0.55, -10.35, 0.15), (0.1, 1.6, 0.08), WOOD_D, mat=M_WOOD)
    for k in range(8):
        y = -11.06 + k * 0.188
        mb.box((rng.uniform(-0.02, 0.02), y + 0.085, 0.205), (1.5, 0.165, 0.04), mix(WOOD, WOOD_D, 0.25 * rng.random()), mat=M_WOOD)
    for s in (-1, 1):
        for y in (-10.95, -10.35, -9.75):
            mb.box((s * 0.68, y, 0.4), (0.08, 0.08, 0.36), WOOD_D, mat=M_WOOD)
        mb.box((s * 0.68, -10.35, 0.56), (0.1, 1.38, 0.06), WOOD, mat=M_WOOD)
        mb.box((s * 0.68, -10.35, 0.38), (0.05, 1.3, 0.04), WOOD_D, mat=M_WOOD)
    # grass tufts on the wide bunds
    for (x0, x1, y0, y1, z, n) in [(-11.95, -11.35, -11.9, 11.9, 0.26, 70), (-11.2, 11.1, 11.35, 11.95, 0.26, 70),
                                   (11.25, 11.95, -10.8, 11.9, 0.2, 60), (-11.2, 11.5, -11.98, -11.9, 0.18, 30),
                                   (-9.5, -1.0, 0.52, 0.76, 0.18, 22), (-9.5, -1.0, -0.76, -0.52, 0.18, 22),
                                   (1.0, 9.5, 0.52, 0.76, 0.18, 22), (1.0, 9.5, -0.76, -0.52, 0.18, 22),
                                   (0.52, 0.76, 1.0, 9.5, 0.18, 22), (-0.76, -0.52, 1.0, 9.5, 0.18, 22),
                                   (0.52, 0.76, -9.5, -1.0, 0.18, 22), (-0.76, -0.52, -9.5, -1.0, 0.18, 22),
                                   (-9.9, -9.65, -9.5, 9.5, 0.22, 26), (-9.5, 9.5, 9.65, 10.0, 0.22, 26),
                                   (9.65, 10.15, -9.5, 9.5, 0.16, 26), (-9.5, 9.5, -10.05, -9.65, 0.16, 26)]:
        tufts(mb, x0, x1, y0, y1, z, n, M_GRASS)
    mats = [L.material("FM_SubsoilEarth", rough=0.97), L.material("FM_GrassBund", rough=0.92),
            L.material("FM_GravelWalkway", rough=0.95), L.material("FM_CanalStone", rough=0.85),
            L.material("FM_IrrigWater", rough=0.1, vcol=False, base=(0.14, 0.48, 0.58, 1)),
            L.material("FM_DrainWater", rough=0.18, vcol=False, base=(0.1, 0.3, 0.34, 1)),
            L.material("FM_SluiceWood", rough=0.8), L.material("FM_GateSteel", rough=0.45, metal=0.3)]
    for name in ("Farmland_Frame",):
        o = bpy.data.objects.get(name)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)
    frame = mb.build("Farmland_Frame", mats, COL)
    print(f"[frame] Farmland_Frame tris={mb.tris}")
    assert mb.tris <= 10000, "SPEC 3.2: farmland base must stay within 10,000 triangles"
    return frame


# ------------------------------------------------------------------ plot tiles
def tile_base(mb, color_side, color_top=None, top=0.0, mat=0):
    mb.box((0, 0, -0.15 + top / 2), (8.8, 8.8, 0.3 + top), color_side, mat=mat)


def soil_grid(mb, x0, x1, y0, y1, z, nx, ny, color_fn, mat, wobble=0.0, smooth=True):
    xs, ys = np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1)
    v = []
    for y in ys:
        for x in xs:
            v.append((x, y, z + wobble * noise.noise(Vector((x * 1.3, y * 1.3, 5.5)))))
    f = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            f.append([a, a + 1, a + nx + 2, a + nx + 1])
    mb.add(np.array(v), f, [color_fn(p) for p in v], mat=mat, smooth=smooth)


def ridge(mb, xc, y0, y1, width, top, base_z, color_top, color_side, mat, ny=12):
    """Rounded ridge (垄) running north-south, 7-vertex profile."""
    prof = [(-0.5, 0.0), (-0.38, 0.45), (-0.2, 0.88), (0.0, 1.0), (0.2, 0.88), (0.38, 0.45), (0.5, 0.0)]
    ys = np.linspace(y0, y1, ny + 1)
    v, cols = [], []
    for y in ys:
        for u, h in prof:
            hh = h * (top - base_z) * (0.92 + 0.08 * noise.noise(Vector((xc * 2.1, y * 2.7, 9.1))))
            p = (xc + u * width, y, base_z + hh)
            v.append(p)
            n = noise.noise(Vector((p[0] * 4.0, p[1] * 4.0, 2.2)))
            cols.append(mix(color_side, color_top, h * (0.75 + 0.25 * n)))
    f = []
    k = len(prof)
    for j in range(ny):
        for i in range(k - 1):
            a = j * k + i
            f.append([a, a + 1, a + k + 1, a + k])
    f.append(list(range(k - 1, -1, -1)))
    e = ny * k
    f.append([e + i for i in range(k)])
    mb.add(np.array(v), f, cols, mat=mat, smooth=True)


COL_COLS = [-4.0 + (i + 0.5) * (8.0 / 12) for i in range(12)]  # crop matrix columns/rows (ModularPlot)


def build_paddy():
    mud_d, mud_l = hexc("#3b3528"), hexc("#55503c")
    mb = L.MeshBuilder()
    tile_base(mb, hexc("#3a3326"))
    soil_grid(mb, -4.3, 4.3, -4.3, 4.3, 0.0, 16, 16,
              lambda p: mix(mud_d, mud_l, 0.5 + 0.9 * noise.noise(Vector((p[0] * 0.8, p[1] * 0.8, 1.9)))),
              0, wobble=0.012)
    for (x0, x1, y0, y1) in [(-4.4, 4.4, -4.4, -4.26), (-4.4, 4.4, 4.26, 4.4), (-4.4, -4.26, -4.26, 4.26),
                             (4.26, 4.4, -4.26, 4.26)]:
        bund(mb, x0, x1, y0, y1, 0.07, bottom=-0.02, chamfer=0.03, mat=0, step=0.8)
    # inlet notch facing the gate side
    mb.box((-4.33, 0.0, 0.03), (0.16, 0.42, 0.06), hexc("#4a4434"), mat=0)
    soil_obj = mb.build("Paddy_Soil", [L.material("Plot_PaddyMud", rough=0.75)], COL)
    wb = L.MeshBuilder()
    soil_grid(wb, -4.32, 4.32, -4.32, 4.32, 0.045, 6, 6, lambda p: (1, 1, 1, 1), 0)
    water_mat = L.material("Plot_PaddyWater", rough=0.08, vcol=False, base=(0.16, 0.46, 0.48, 0.72), alpha=0.72,
                           double_sided=True)
    water_obj = wb.build("Paddy_Water", [water_mat], COL)
    print(f"[paddy] soil tris={mb.tris} water tris={wb.tris}")
    return [soil_obj, water_obj]


def build_dryland():
    loam_top, loam_side, furrow = hexc("#9a7d55"), hexc("#7a6243"), hexc("#5f4c35")
    mb = L.MeshBuilder()
    tile_base(mb, hexc("#6c573d"))
    soil_grid(mb, -4.4, 4.4, -4.4, 4.4, -0.012, 10, 10,
              lambda p: mix(furrow, loam_side, 0.4 + 0.6 * noise.noise(Vector((p[0] * 1.6, p[1] * 1.6, 4.1)))),
              1, wobble=0.004)
    for xc in COL_COLS:
        ridge(mb, xc, -4.18, 4.18, 0.5, 0.045, -0.012, loam_top, loam_side, 1, ny=12)
    obj = mb.build("Dryland_Soil", [L.material("Plot_DryLoamBase", rough=0.96),
                                    L.material("Plot_DryLoamRidge", rough=0.95)], COL)
    print(f"[dryland] tris={mb.tris}")
    return [obj]


def build_mulch():
    humus, film_top, film_edge = hexc("#3d3226"), hexc("#d9dde0"), hexc("#2a2c2e")
    mb = L.MeshBuilder()
    tile_base(mb, hexc("#3b3025"))
    soil_grid(mb, -4.4, 4.4, -4.4, 4.4, -0.008, 10, 10,
              lambda p: mix(humus, hexc("#4c3f30"), 0.5 + 0.7 * noise.noise(Vector((p[0] * 1.4, p[1] * 1.4, 6.6)))),
              0, wobble=0.004)
    beds = [-3.333, -2.0, -0.667, 0.667, 2.0, 3.333]
    prof = [(-0.56, 0.0, "s"), (-0.5, 0.045, "e"), (-0.44, 0.058, "f"), (-0.2, 0.064, "f"), (0.2, 0.064, "f"),
            (0.44, 0.058, "f"), (0.5, 0.045, "e"), (0.56, 0.0, "s")]
    for xc in beds:
        ys = np.linspace(-4.08, 4.08, 13)
        v, cols, f = [], [], []
        for y in ys:
            for u, h, kind in prof:
                v.append((xc + u, y, h - 0.008))
                c = humus if kind == "s" else film_edge if kind == "e" else mix(film_top, hexc("#b9bec2"),
                                                                                 0.5 + 0.5 * noise.noise(Vector((xc * 3, y * 2.4, 1.3))))
                cols.append(c)
        k = len(prof)
        for j in range(len(ys) - 1):
            for i in range(k - 1):
                a = j * k + i
                f.append([a, a + 1, a + k + 1, a + k])
        f.append(list(range(k - 1, -1, -1)))
        e = (len(ys) - 1) * k
        f.append([e + i for i in range(k)])
        mb.add(np.array(v), f, cols, mat=1, smooth=True)
        # planting holes on the two crop columns of this bed
        for xo in (xc - 0.333, xc + 0.333):
            for yr in COL_COLS:
                hv = [(xo, yr, 0.06)] + [(xo + 0.055 * math.cos(a), yr + 0.055 * math.sin(a), 0.0575)
                                         for a in np.linspace(0, math.tau, 7)[:-1]]
                hf = [[0, 1 + i, 1 + (i + 1) % 6] for i in range(6)]
                mb.add(hv, hf, hexc("#2b2219"), mat=0, smooth=False)
        # drip tape along the bed centre
        mb.box((xc, 0.0, 0.062), (0.022, 8.16, 0.008), hexc("#1d1f20"), mat=2)
    # PE header main + blue valves at the north end
    mb.cyl((0, 0, 0), 0.035, 0.035, 8.3, hexc("#202224"), seg=8, mat=2,
           mtx=Matrix.Translation((-4.15, 4.17, 0.065)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    for xc in beds:
        mb.box((xc, 4.15, 0.07), (0.07, 0.1, 0.05), hexc("#2f6fb0"), mat=3)
        mb.cyl((xc, 4.15, 0.095), 0.018, 0.018, 0.03, hexc("#3c80c4"), seg=6, mat=3)
    obj = mb.build("Mulch_Soil", [L.material("Plot_HumusSoil", rough=0.97), L.material("Plot_MulchFilm", rough=0.35),
                                  L.material("Plot_DripPipe", rough=0.6), L.material("Plot_DripValve", rough=0.4)],
                   COL)
    print(f"[mulch] tris={mb.tris}")
    return [obj]


def build_greenhouse():
    old = bpy.data.objects["Greenhouse_Base"]
    loam_top, loam_side, humus = hexc("#8f7550"), hexc("#6f5a3e"), hexc("#4a3d2d")
    mb = L.MeshBuilder()
    # keep the original galvanised hoops / purlins / vent skirts
    keep = {i for i, m in enumerate(old.data.materials) if m.name in ("Plot_GH_Steel", "Plot_GH_VentSkirt")}
    me = old.data
    vmap = {}
    verts, faces, mats = [], [], []
    for poly in me.polygons:
        if poly.material_index not in keep:
            continue
        idx = []
        for vi in poly.vertices:
            if vi not in vmap:
                vmap[vi] = len(verts)
                verts.append(tuple(me.vertices[vi].co))
            idx.append(vmap[vi])
        faces.append(idx)
        mats.append(2 if me.materials[poly.material_index].name == "Plot_GH_Steel" else 3)
    base = mb.add(np.array(verts), [], (1, 1, 1, 1))
    for f_, m_ in zip(faces, mats):
        mb.f.append([base + i for i in f_])
        mb.m.append(m_)
        mb.s.append(False)
    tile_base(mb, hexc("#4a3d2d"))
    soil_grid(mb, -4.4, 4.4, -4.4, 4.4, -0.01, 10, 10,
              lambda p: mix(humus, hexc("#5a4a36"), 0.5 + 0.7 * noise.noise(Vector((p[0] * 1.5, p[1] * 1.5, 8.2)))),
              0, wobble=0.004)
    for xc in COL_COLS:
        ridge(mb, xc, -4.0, 4.0, 0.46, 0.042, -0.01, loam_top, loam_side, 1, ny=10)
    old_mats = {m.name: m for m in me.materials}
    mats_out = [L.material("Plot_GH_Humus", rough=0.97), L.material("Plot_GH_Ridge", rough=0.95),
                old_mats["Plot_GH_Steel"], old_mats["Plot_GH_VentSkirt"]]
    bpy.data.objects.remove(old, do_unlink=True)
    base_obj = mb.build("Greenhouse_Base", mats_out, COL)
    # smooth film: elliptical arch x = 4.22 cos t, z = 0.75 + 1.4 sin t, sagging between hoops
    fb = L.MeshBuilder()
    hoops = np.linspace(-4.2, 4.2, 6)
    ys = []
    for a, b in zip(hoops[:-1], hoops[1:]):
        ys += list(np.linspace(a, b, 5)[:-1])
    ys.append(hoops[-1])
    prof = [(4.22, 0.25)] + [(4.22 * math.cos(t), 0.75 + 1.4 * math.sin(t)) for t in np.linspace(0, math.pi, 25)] + [(-4.22, 0.25)]
    v = []
    for y in ys:
        sag = 0.0
        for a, b in zip(hoops[:-1], hoops[1:]):
            if a <= y <= b:
                sag = 0.035 * math.sin(math.pi * (y - a) / (b - a))
        for x, z in prof:
            k = 1.0 - sag / max(0.3, math.hypot(x, z - 0.75))
            v.append((x * (1 - sag * 0.15), y, 0.75 + (z - 0.75) * k if z > 0.75 else z))
    k = len(prof)
    f = []
    for j in range(len(ys) - 1):
        for i in range(k - 1):
            a = j * k + i
            f.append([a, a + 1, a + k + 1, a + k])
    film_mat = bpy.data.materials.get("Plot_GH_ClearFilm") or L.material("Plot_GH_ClearFilm", vcol=False)
    fb.add(np.array(v), f, (1, 1, 1, 1), mat=0, smooth=True)
    old_film = bpy.data.objects.get("Greenhouse_Film")
    if old_film:
        bpy.data.objects.remove(old_film, do_unlink=True)
    film_obj = fb.build("Greenhouse_Film", [film_mat], COL)
    print(f"[greenhouse] base tris={mb.tris} film tris={fb.tris}")
    return [base_obj, film_obj]


def replace_children(root_name, builder):
    root = bpy.data.objects[root_name]
    keep_names = {"Greenhouse_Base"} if root_name == "plot_greenhouse" else set()
    for ch in list(root.children):
        if ch.name not in keep_names:
            bpy.data.objects.remove(ch, do_unlink=True)
    objs = builder()
    for o in objs:
        o.parent = root
        o.matrix_parent_inverse.identity()
    return root


def export_tile(root, filename):
    loc = root.location.copy()
    root.location = (0, 0, 0)
    bpy.context.view_layer.update()
    L.export_glb(root, os.path.join(L.MODELS, "terrain", "plots", filename))
    root.location = loc


frame = build_frame()
L.export_glb(frame, os.path.join(L.MODELS, "terrain", "farmland_base.glb"))

for root_name, builder, fname in [("plot_paddy", build_paddy, "plot_paddy.glb"),
                                  ("plot_dryland", build_dryland, "plot_dryland.glb"),
                                  ("plot_mulch", build_mulch, "plot_mulch.glb"),
                                  ("plot_greenhouse", build_greenhouse, "plot_greenhouse.glb")]:
    export_tile(replace_children(root_name, builder), fname)

if SAVE:
    bpy.ops.wm.save_mainfile(compress=True)
    print("[farmland] saved .blend")
