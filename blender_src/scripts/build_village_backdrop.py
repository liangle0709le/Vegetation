"""Procedural rebuild of public/models/terrain/village_backdrop.glb (SPEC.md §3.3).

Run from the repo root:
  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_village_backdrop.py -- [--save]

Keeps the hand-modelled near-field pieces (Village_Buildings / Village_Landmarks /
Village_Water / Village_Well_Inst) and regenerates everything around them:
layered mountain ranges with valley mist, a 30+ house Jiangnan village, curved
terraced fields, winding roads, a reservoir pond and GPU-instanced forests.
The original 2026-12-04 ground & foliage are parked in `_Legacy_Reference`
(never exported) and used as the height/road reference for the inner valley.
"""
import math
import os
import random
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from mathutils.kdtree import KDTree  # noqa: E402

import df_lib as L  # noqa: E402
import foliage_detail  # noqa: E402
from window_detail import window_joinery  # noqa: E402
from df_lib import hexc, mix, fbm, ridged, smoothstep  # noqa: E402

SAVE = "--save" in sys.argv
rng = random.Random(20261204)
noise.seed_set(1204) if hasattr(noise, "seed_set") else None

ENV = L.collection("Village_Environment")
LEG = L.collection("_Legacy_Reference")
root = bpy.data.objects["village_backdrop"]

GENERATED = ["Village_Ground", "Village_Roads", "Village_Fields", "Village_Houses", "Village_Props",
             "Village_Water_Pond", "Village_Mist", "Village_Trees_Near", "Village_Forest_Far",
             "Village_Shrubs"]
# ------------------------------------------------------------------ legacy reference
for old, new in (("Village_Ground", "Legacy_Village_Ground"), ("Village_Foliage", "Legacy_Village_Foliage")):
    o = bpy.data.objects.get(old)
    if o is not None and bpy.data.objects.get(new) is None:
        o.name = new
for name in GENERATED:
    L.remove_object_tree(name)
for name in ("Legacy_Village_Ground", "Legacy_Village_Foliage"):
    o = bpy.data.objects[name]
    o.parent = None
    for c in list(o.users_collection):
        c.objects.unlink(o)
    LEG.objects.link(o)
    o.hide_render = True
    o.hide_set(True)
lc = bpy.context.view_layer.layer_collection.children.get(LEG.name)
if lc:
    lc.exclude = False
    lc.hide_viewport = True

depsgraph = bpy.context.evaluated_depsgraph_get()
legacy_ground = bpy.data.objects["Legacy_Village_Ground"]
bvh_old = BVHTree.FromObject(legacy_ground, depsgraph)
OLD_MATS = [m.name for m in legacy_ground.data.materials]
water_obj = bpy.data.objects["Village_Water"]
bvh_water = BVHTree.FromObject(water_obj, depsgraph)
kd_water = KDTree(len(water_obj.data.vertices))
for i, v in enumerate(water_obj.data.vertices):
    co = water_obj.matrix_world @ v.co
    kd_water.insert((co.x, co.y, 0.0), i)
kd_water.balance()


def old_sample(x, y):
    hit = bvh_old.ray_cast(Vector((x, y, 200.0)), Vector((0, 0, -1)))
    if hit[0] is None:
        return None, None
    return hit[0].z, OLD_MATS[legacy_ground.data.polygons[hit[2]].material_index]


def in_water(x, y, margin=0.0):
    hit = bvh_water.ray_cast(Vector((x, y, 50.0)), Vector((0, 0, -1)))
    if hit[0] is not None:
        return True
    if margin > 0:
        _, _, d = kd_water.find((x, y, 0.0))
        return d < margin
    return False


def water_dist(x, y):
    return kd_water.find((x, y, 0.0))[2]


# ------------------------------------------------------------------ height field
def RV(th):
    north = 0.5 + 0.5 * math.sin(th)
    return 100 + 9 * fbm(math.cos(th) * 1.3, math.sin(th) * 1.3, 3, z=2.2) - 9 * north


def h_new(x, y):
    r = math.hypot(x, y)
    th = math.atan2(y, x)
    north = 0.5 + 0.5 * math.sin(th)
    cx, cy = math.cos(th), math.sin(th)
    floor = 0.25 + 1.4 * fbm(x / 70, y / 70, 3, z=1.3) * smoothstep(25, 75, r)
    rv = RV(th)
    hills = smoothstep(rv - 12, rv + 55, r) * (8 + 7 * north) * (0.75 + 0.5 * fbm(x / 50, y / 50, 4, z=5.1))

    def ring(R, W, A, z, sc):
        rr = R * (1 + 0.07 * fbm(cx * 1.8 + z, cy * 1.8, 3, z=z)) + 0.16 * R * fbm(x / (R * 0.55), y / (R * 0.55), 3, z=z + 2)
        prof = math.exp(-((r - rr) / W) ** 2)
        amp = 0.5 + 0.75 * max(0.0, fbm(x / (R * 0.42), y / (R * 0.42), 2, z=z + 5) + 0.35)
        peaks = 0.42 + 0.58 * ridged(x / sc, y / sc, 4, z=z)
        return A * amp * prof * peaks

    m1 = ring(134, 24, 17 + 11 * north, 11.0, 34)
    m2 = ring(192, 32, 27 + 17 * north, 23.0, 52)
    m3 = ring(268, 46, 40 + 24 * north, 37.0, 78)
    m = max(hills, m1, m2, m3)
    return floor + m + 0.10 * m * fbm(x / 16, y / 16, 3, z=9.7)


def w_old(x, y):
    r = math.hypot(x, y)
    w = 1.0 - float(smoothstep(46, 62, r))
    if w < 1.0:
        d = water_dist(x, y)
        w = max(w, 1.0 - float(smoothstep(9, 18, d)))
    return w


def base_height(x, y):
    w = w_old(x, y)
    hn = h_new(x, y) if w < 1.0 else 0.0
    if w > 0.0:
        ho, _ = old_sample(x, y)
        if ho is None:
            ho = 0.2
        return hn * (1 - w) + ho * w
    return hn


# ------------------------------------------------------------------ zones (SDF based)
class Zone:
    """Signed-distance zone used both for terrain flattening and exclusion."""

    def __init__(self, kind, level=None, blend=2.0, margin=0.0, tag="", **p):
        self.kind, self.level, self.blend, self.margin, self.tag, self.p = kind, level, blend, margin, tag, p
        if kind == "road":
            pts = p["pts"]
            self.a = pts[:-1]
            self.b = pts[1:]
            self.bb = (pts.min(0) - p["hw"] - 8, pts.max(0) + p["hw"] + 8)

    def sdf(self, X, Y):
        p = self.p
        if self.kind == "rect":
            c, s = math.cos(-p["rot"]), math.sin(-p["rot"])
            dx, dy = X - p["cx"], Y - p["cy"]
            lx, ly = dx * c - dy * s, dx * s + dy * c
            qx, qy = np.abs(lx) - p["hx"], np.abs(ly) - p["hy"]
            return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0)
        if self.kind == "circle":
            return np.hypot(X - p["cx"], Y - p["cy"]) - p["r"]
        if self.kind == "ellipse":
            c, s = math.cos(-p["rot"]), math.sin(-p["rot"])
            dx, dy = X - p["cx"], Y - p["cy"]
            lx, ly = dx * c - dy * s, dx * s + dy * c
            k = np.hypot(lx / p["rx"], ly / p["ry"])
            return (k - 1.0) * min(p["rx"], p["ry"])
        if self.kind == "arc":
            dx, dy = X - p["cx"], Y - p["cy"]
            rho = np.hypot(dx, dy)
            phi = np.arctan2(dy, dx)
            dphi = np.abs((phi - p["am"] + np.pi) % (2 * np.pi) - np.pi) - p["ah"]
            qx = np.maximum(p["r0"] - rho, rho - p["r1"])
            qy = dphi * rho
            return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0)
        if self.kind == "road":
            best = np.full(np.shape(X), 1e9)
            for a, b in zip(self.a, self.b):
                ab = b - a
                t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1]) / (ab @ ab + 1e-9), 0, 1)
                d = np.hypot(X - (a[0] + t * ab[0]), Y - (a[1] + t * ab[1]))
                best = np.minimum(best, d)
            return best - p["hw"]
        raise ValueError(self.kind)

    def road_level(self, X, Y):
        """Level of the nearest centreline sample (roads follow smoothed ground)."""
        pts, lv = self.p["pts"], self.p["levels"]
        d = (X[..., None] - pts[:, 0]) ** 2 + (Y[..., None] - pts[:, 1]) ** 2
        return lv[np.argmin(d, axis=-1)]


ZONES = []  # flatten + exclusion
BLOCKERS = []  # exclusion only

# existing hand-modelled structures (Blender XY)
for cx, cy, hx, hy in [(-19.3, 2.5, 5.2, 5.8), (4.3, 22.0, 8.2, 4.8), (25.5, 10.5, 6.8, 6.2),
                       (-5.0, 13.5, 3.2, 4.8), (1.5, 15.5, 1.6, 4.5), (16.4, 9.0, 4.4, 1.8),
                       (17.5, -23.0, 3.0, 2.0), (11.8, -12.2, 1.4, 3.2), (0.0, -15.0, 14.0, 0.9)]:
    BLOCKERS.append(Zone("rect", cx=cx, cy=cy, hx=hx, hy=hy, rot=0.0, tag="structure"))
BLOCKERS.append(Zone("circle", cx=-17.2, cy=-10.5, r=2.6, tag="well"))
BLOCKERS.append(Zone("rect", cx=0, cy=0, hx=14.5, hy=14.5, rot=0.0, tag="farmland"))
BLOCKERS.append(Zone("rect", cx=0, cy=-25.0, hx=2.6, hy=11.5, rot=0.0, tag="oldroad"))
BLOCKERS.append(Zone("rect", cx=-15.0, cy=0.0, hx=1.8, hy=14.5, rot=0.0, tag="oldroad"))

# ------------------------------------------------------------------ roads
ROAD_DEFS = [
    # (name, control points, half width, lamp posts)
    ("south_loop", [(0, -36), (4, -48), (18, -57), (38, -56), (56, -44), (64, -24), (66, -2), (60, 18),
                    (48, 32), (32, 42), (14, 34), (4, 30)], 2.4, True),
    ("west_loop", [(-18, -15), (-30, -13), (-44, -8), (-56, 2), (-60, 18), (-52, 32), (-40, 40),
                   (-28, 26), (-20, 17), (-15, 12)], 2.1, True),
    ("hill_road", [(32, 42), (30, 56), (20, 66), (8, 72), (-2, 82), (8, 94), (22, 100)], 1.6, False),
    ("north_lane", [(-40, 40), (-46, 52), (-58, 60), (-70, 64)], 1.5, False),
    ("east_lane", [(64, -24), (78, -20), (90, -10)], 1.5, False),
    ("sw_lane", [(-44, -8), (-40, -26), (-28, -40), (-8, -46), (4, -48)], 1.6, False),
]
ROADS = []
for name, ctrl, hw, lamps in ROAD_DEFS:
    pts = L.catmull(ctrl, step=1.6)
    raw = np.array([base_height(x, y) for x, y in pts])
    k = 9
    pad = np.pad(raw, (k, k), mode="edge")
    lv = np.convolve(pad, np.ones(2 * k + 1) / (2 * k + 1), mode="valid")
    z = Zone("road", level=None, blend=3.5, tag="road", pts=pts, hw=hw, levels=lv)
    z.name, z.lamps = name, lamps
    ROADS.append(z)
road_kd_pts = np.concatenate([r.p["pts"] for r in ROADS])
road_hw = np.concatenate([[r.p["hw"]] * len(r.p["pts"]) for r in ROADS])
kd_road = KDTree(len(road_kd_pts))
for i, (x, y) in enumerate(road_kd_pts):
    kd_road.insert((x, y, 0), i)
kd_road.balance()


def road_clear(x, y):
    _, i, d = kd_road.find((x, y, 0))
    return d - road_hw[i]


# ------------------------------------------------------------------ pond (north reservoir)
POND = dict(cx=24.0, cy=50.0, rx=15.0, ry=8.5, rot=math.radians(14))
pond_level = base_height(POND["cx"], POND["cy"]) - 0.35
POND_ZONE = Zone("ellipse", level=pond_level - 1.1, blend=5.0, tag="pond", **POND)


def exclusion_reason(x, y, margin=1.5, roads=True, water=True, structures=True, skip=()):
    X, Y = np.array([x]), np.array([y])
    if math.hypot(x, y) > RV(math.atan2(y, x)) - 8:
        return "hills"
    if structures:
        for z in BLOCKERS + [POND_ZONE]:
            if z.sdf(X, Y)[0] < margin:
                return "struct:" + z.tag
    if roads and road_clear(x, y) < margin + 1.0:
        return "road"
    if water and in_water(x, y, margin=margin + 3.0):
        return "water"
    for z in ZONES:
        if z.tag not in skip and z.sdf(X, Y)[0] < margin + z.margin:
            return "zone:" + z.tag
    if math.hypot(x, y) < 64:
        cls = old_sample(x, y)[1]
        if cls in ("VG_CountryRoad", "VG_StreamBank"):
            return "old:" + cls
    return None


STATS = {}


def excluded(x, y, **kw):
    why = exclusion_reason(x, y, **kw)
    if why:
        STATS[why] = STATS.get(why, 0) + 1
    return why is not None


# ------------------------------------------------------------------ houses
WALLS = [hexc("#f4f1ea"), hexc("#efe9dc"), hexc("#f7f6f1"), hexc("#ebe4d4")]
ROOFS_MODERN = [hexc("#9b4b3a"), hexc("#a85d43"), hexc("#55606b"), hexc("#4b525b"), hexc("#8a4033"),
                hexc("#6b7480")]
ROOF_TILE = hexc("#3f444b")
TRIM = hexc("#5b4a3c")
PLINTH = hexc("#8f8d86")
GLASS = hexc("#3e5263")
CONCRETE = hexc("#c4c0b5")
CAP = hexc("#33373d")
HOUSES = []


def hip_roof(mb, mtx, w, d, z, over, pitch, col):
    W, D = w / 2 + over, d / 2 + over
    rh = D * math.tan(pitch)
    rx = max(W - D, 0.05)
    v = [(-W, -D, z), (W, -D, z), (W, D, z), (-W, D, z), (-rx, 0, z + rh), (rx, 0, z + rh),
         (-W, -D, z - 0.22), (W, -D, z - 0.22), (W, D, z - 0.22), (-W, D, z - 0.22)]
    f = [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4], [6, 7, 1, 0], [7, 8, 2, 1], [8, 9, 3, 2],
         [9, 6, 0, 3], [9, 8, 7, 6]]
    shade = [col] * 6 + [L.scale_col(col, 0.7)] * 4
    mb.add(L.xform(v, mtx), f, shade, mat=1)


def gable_mtq(mb, mtx, w, d, z, col_wall):
    """Jiangnan gable roof with stepped horse-head walls (马头墙)."""
    D = d / 2 + 0.45
    rh = (d / 2) * math.tan(math.radians(27))
    v = [(-w / 2, -D, z - 0.2), (w / 2, -D, z - 0.2), (w / 2, 0, z + rh), (-w / 2, 0, z + rh),
         (w / 2, D, z - 0.2), (-w / 2, D, z - 0.2)]
    mb.add(L.xform(v, mtx), [[0, 1, 2, 3], [3, 2, 4, 5], [5, 4, 1, 0]], ROOF_TILE, mat=1)
    steps = [(-d / 2, -d / 6, 0.55), (-d / 6, d / 6, rh + 0.7), (d / 6, d / 2, 0.55)]
    for sx in (-1, 1):
        x = sx * (w / 2 + 0.12)
        for y0, y1, top in steps:
            top_z = z + top if abs(y0 + y1) < 0.01 else z + rh * 0.45 + 0.5
            mb.box((x, (y0 + y1) / 2, (z + top_z) / 2), (0.28, y1 - y0, top_z - z), col_wall, mat=0, mtx=mtx)
            mb.box((x, (y0 + y1) / 2, top_z + 0.09), (0.5, y1 - y0 + 0.3, 0.18), CAP, mat=1, mtx=mtx)


def window(mb, mtx, x, y, z, w, h, facing, lit):
    """Thin glass quad slightly proud of the wall, with a lighter frame."""
    if facing in ("-y", "+y"):
        sgn = -1 if facing == "-y" else 1
        o = sgn * 0.03
        v = [(x - w / 2, y + o, z), (x + w / 2, y + o, z), (x + w / 2, y + o, z + h), (x - w / 2, y + o, z + h)]
        f = [[0, 1, 2, 3]] if sgn < 0 else [[3, 2, 1, 0]]
        fr = [(x - w / 2 - 0.08, y + o * 0.5, z - 0.1), (x + w / 2 + 0.08, y + o * 0.5, z - 0.1),
              (x + w / 2 + 0.08, y + o * 0.5, z), (x - w / 2 - 0.08, y + o * 0.5, z)]
        ff = [[0, 1, 2, 3]] if sgn < 0 else [[3, 2, 1, 0]]
    else:
        sgn = -1 if facing == "-x" else 1
        o = sgn * 0.03
        v = [(x + o, y + w / 2, z), (x + o, y - w / 2, z), (x + o, y - w / 2, z + h), (x + o, y + w / 2, z + h)]
        f = [[0, 1, 2, 3]] if sgn < 0 else [[3, 2, 1, 0]]
        fr = [(x + o * 0.5, y + w / 2 + 0.08, z - 0.1), (x + o * 0.5, y - w / 2 - 0.08, z - 0.1),
              (x + o * 0.5, y - w / 2 - 0.08, z), (x + o * 0.5, y + w / 2 + 0.08, z)]
        ff = [[0, 1, 2, 3]] if sgn < 0 else [[3, 2, 1, 0]]
    mb.add(L.xform(v, mtx), f, GLASS, mat=2 if lit else 5)
    mb.add(L.xform(fr, mtx), ff, CONCRETE, mat=4)
    outward = (0, sgn, 0) if facing in ("-y", "+y") else (sgn, 0, 0)
    frame, profiles, colours = window_joinery(v, outward)
    mb.add(L.xform(frame, mtx), profiles, colours, mat=3)


def build_house(mb, h):
    r = random.Random(h["seed"])
    cx, cy, z0, rot, w, d, floors, style = (h[k] for k in ("cx", "cy", "z", "rot", "w", "d", "floors", "style"))
    mtx = Matrix.Translation((cx, cy, z0)) @ Matrix.Rotation(rot, 4, "Z")
    fh = 3.05
    H = floors * fh
    wall = r.choice(WALLS)
    mb.box((0, 0, -0.55), (w + 0.3, d + 0.3, 1.5), PLINTH, mat=3, mtx=mtx)
    mb.box((0, 0, 0.2 + H / 2), (w, d, H), wall, mat=0, mtx=mtx)
    for fl in range(1, floors):
        mb.box((0, 0, 0.2 + fl * fh), (w + 0.12, d + 0.12, 0.16), CONCRETE, mat=4, mtx=mtx)
    if style == "hui":
        gable_mtq(mb, mtx, w, d, 0.2 + H, wall)
    else:
        hip_roof(mb, mtx, w, d, 0.2 + H, 0.55, math.radians(r.uniform(22, 30)), h["roof"])
    nwin = max(2, int(w / 2.7))
    for fl in range(floors):
        zb = 0.2 + fl * fh + 0.95
        for i in range(nwin):
            x = -w / 2 + (i + 0.5) * w / nwin
            if fl == 0 and i == nwin // 2:
                mb.add(L.xform([(x - 0.75, -d / 2 - 0.03, 0.2), (x + 0.75, -d / 2 - 0.03, 0.2),
                                (x + 0.75, -d / 2 - 0.03, 2.55), (x - 0.75, -d / 2 - 0.03, 2.55)], mtx),
                       [[0, 1, 2, 3]], TRIM, mat=3)
                continue
            window(mb, mtx, x, -d / 2, zb, 1.15, 1.35, "-y", r.random() < 0.55)
            if r.random() < 0.8:
                window(mb, mtx, x, d / 2, zb, 1.0, 1.2, "+y", r.random() < 0.4)
        if d > 6.5:
            window(mb, mtx, -w / 2, 0, zb, 0.9, 1.2, "-x", r.random() < 0.4)
            window(mb, mtx, w / 2, 0, zb, 0.9, 1.2, "+x", r.random() < 0.4)
    if style == "villa" and floors >= 2:
        bw = w * r.uniform(0.4, 0.6)
        mb.box((0, -d / 2 - 0.6, 0.2 + fh), (bw, 1.2, 0.16), CONCRETE, mat=4, mtx=mtx)
        mb.box((0, -d / 2 - 1.15, 0.2 + fh + 0.5), (bw, 0.08, 0.9), hexc("#d9d6cf"), mat=4, mtx=mtx)
    if h.get("annex"):
        aw, ad = r.uniform(3.5, 5.0), d * 0.75
        ax = (w / 2 + aw / 2) * h["annex"]
        mb.box((ax, d * 0.1, -0.3), (aw + 0.2, ad + 0.2, 1.0), PLINTH, mat=3, mtx=mtx)
        mb.box((ax, d * 0.1, 0.2 + 1.45), (aw, ad, 2.9), wall, mat=0, mtx=mtx)
        mb.box((ax, d * 0.1, 3.2), (aw + 0.25, ad + 0.25, 0.2), CONCRETE, mat=4, mtx=mtx)
        window(mb, mtx, ax, d * 0.1 - ad / 2, 1.2, 1.0, 1.1, "-y", r.random() < 0.5)
    if h.get("yard"):
        yd = h["yard"]
        y0, y1 = -d / 2 - yd, -d / 2
        mb.box((0, (y0 + y1) / 2, 0.05), (w + 1.6, yd, 0.12), CONCRETE, mat=4, mtx=mtx)
        wc = hexc("#e9e5dc")
        for sx in (-1, 1):
            mb.box((sx * (w / 2 + 0.8), (y0 + y1) / 2, 0.75), (0.24, yd, 1.5), wc, mat=0, mtx=mtx)
            mb.box((sx * (w / 4 + 0.95), y0, 0.75), (w / 2 - 0.3, 0.24, 1.5), wc, mat=0, mtx=mtx)
            mb.box((sx * (w / 2 + 0.8), (y0 + y1) / 2, 1.55), (0.36, yd + 0.1, 0.12), CAP, mat=1, mtx=mtx)


HOUSE_KEEPOUT = [Zone("rect", cx=-6.0, cy=-38.0, hx=36.0, hy=23.0, rot=0.0, tag="view")]


def try_house(cx, cy, rot, rnd, style=None, min_gap=12.5, road=None):
    w = rnd.uniform(8.0, 11.5)
    d = rnd.uniform(6.2, 8.2)
    yard = rnd.choice([0, 0, 4.5, 5.5])
    if road is not None:
        p, nrm, side, hw = road
        off = hw + 2.2 + yard + d / 2 + rnd.uniform(0.0, 2.5)
        cx, cy = p[0] + nrm[0] * side * off, p[1] + nrm[1] * side * off
    c, s = math.cos(rot), math.sin(rot)
    rad = math.hypot(w / 2 + 2.5, d / 2 + yard + 1)
    for hh in HOUSES:
        if math.hypot(hh["cx"] - cx, hh["cy"] - cy) < min_gap:
            return False
    if any(z.sdf(np.array([cx]), np.array([cy]))[0] < 6.0 for z in HOUSE_KEEPOUT):
        return False
    for lx in (-w / 2 - 1, 0, w / 2 + 1):
        for ly in (-d / 2 - yard - 0.5, 0, d / 2 + 1):
            x, y = cx + lx * c - ly * s, cy + lx * s + ly * c
            if excluded(x, y, margin=0.6, roads=True, skip=("house",)):
                return False
    style = style or rnd.choices(["villa", "hip", "hui"], weights=[4, 3, 3])[0]
    floors = rnd.choice([2, 2, 3]) if style != "hui" else rnd.choice([1, 2, 2])
    z = base_height(cx, cy)
    h = dict(cx=cx, cy=cy, z=z, rot=rot, w=w, d=d, floors=floors, style=style, yard=yard,
             roof=rnd.choice(ROOFS_MODERN), annex=rnd.choice([0, 0, -1, 1]), seed=rnd.randint(0, 1 << 30))
    HOUSES.append(h)
    ZONES.append(Zone("rect", level=z, blend=3.5, margin=0.0, tag="house", cx=cx + yard / 2 * s,
                      cy=cy - yard / 2 * c, hx=w / 2 + 1.6 + (2.2 if h["annex"] else 0.0),
                      hy=(d + yard) / 2 + 1.4, rot=rot))
    return True


# houses lining the roads (front faces the road)
# south-facing house clusters (Jiangnan villages orient their fronts to the south)
CLUSTERS = [((66, 38), 2, 3), ((42, 4), 2, 2), ((-38, 18), 2, 2), ((-74, 6), 2, 2), ((-62, 42), 2, 2),
            ((40, -42), 2, 3), ((-52, -40), 2, 2), ((-20, 66), 2, 3), ((24, -74), 2, 3), ((48, 58), 1, 2),
            ((6, 48), 2, 2), ((-10, -60), 2, 2), ((50, -12), 2, 2), ((-62, -20), 2, 2), ((-36, 62), 1, 2)]
# jittered candidate lattice; acceptance is driven by the cluster attractors above
cands = [(x + rng.uniform(-3, 3), y + rng.uniform(-3, 3)) for x in np.arange(-96, 97, 12.5)
         for y in np.arange(-96, 97, 12.0)]
rng.shuffle(cands)
for hx, hy in cands:
    pr = max(math.exp(-((hx - ccx) ** 2 + (hy - ccy) ** 2) / (2 * 15.0 ** 2)) for (ccx, ccy), _, _ in CLUSTERS)
    pr = 1.3 * pr + 0.06
    if 3.5 < road_clear(hx, hy) < 13:
        pr += 0.3
    if rng.random() < pr:
        try_house(hx, hy, rng.uniform(-0.1, 0.1), rng, min_gap=11.5)
print(f"[village] lattice houses: {len(HOUSES)}")
HOUSE_RUNS = {"south_loop": [(0.84, 0.97)], "west_loop": [(0.3, 0.5)]}
for road in ROADS:
    runs = HOUSE_RUNS.get(road.name)
    if not runs:
        continue
    pts = road.p["pts"]
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    cum = np.concatenate([[0], np.cumsum(seg)])
    total = cum[-1]
    for t0, t1 in runs:
        s = t0 * total + rng.uniform(2, 8)
        while s < t1 * total:
            i = min(np.searchsorted(cum, s), len(pts) - 2)
            p = pts[i]
            tdir = pts[i + 1] - pts[max(i - 1, 0)]
            tdir = tdir / (np.linalg.norm(tdir) + 1e-9)
            nrm = np.array([-tdir[1], tdir[0]])
            for side in rng.sample([1, -1], 2):
                # local -y (front) must face the road: front normal = -nrm*side
                fx, fy = -nrm * side
                rot = math.atan2(fx, -fy)
                if rng.random() < 0.9:
                    try_house(0, 0, rot + rng.uniform(-0.06, 0.06), rng, road=(p, nrm, side, road.p["hw"]))
            s += rng.uniform(15, 22)

# a few hillside / outlying farmhouses
for cx, cy in [(-70, 44), (72, 40), (-24, 72), (44, 68), (-80, -18), (84, 4), (-48, -48), (52, -66)]:
    for _ in range(6):
        if try_house(cx + rng.uniform(-6, 6), cy + rng.uniform(-6, 6), rng.uniform(0, math.tau), rng,
                     min_gap=10):
            break
print(f"[village] houses placed: {len(HOUSES)}  rejections={dict(sorted(STATS.items(), key=lambda kv: -kv[1]))}")
STATS.clear()

# ------------------------------------------------------------------ fields
FIELD_KINDS = {
    #        soil, row colour, spacing, ridge height
    "rice": (hexc("#5f6b50"), hexc("#7fa84c"), 0.95, 0.16),
    "veg": (hexc("#6b5a40"), hexc("#46783a"), 1.15, 0.26),
    "young": (hexc("#6e5f43"), hexc("#9cb862"), 0.9, 0.14),
    "rape": (hexc("#6b5e42"), hexc("#c4b55a"), 1.0, 0.24),
    "fallow": (hexc("#68543c"), hexc("#69543e"), 1.0, 0.12),
    "lush": (hexc("#5a4c37"), hexc("#588a40"), 1.05, 0.3),
}
FIELD_WEIGHTS = [("veg", 4), ("young", 3), ("rice", 3), ("lush", 4), ("rape", 1), ("fallow", 1)]
FIELDS = []


def pick_kind():
    return rng.choices([k for k, _ in FIELD_WEIGHTS], [w for _, w in FIELD_WEIGHTS])[0]


def fmap(z, u, v):
    """Field parameter space -> world XY. u runs along the rows, v across them."""
    p = z.p
    if z.kind == "arc":
        t = p["am"] - p["ah"] + 2 * p["ah"] * u
        r = p["r0"] + (p["r1"] - p["r0"]) * v
        return p["cx"] + r * np.cos(t), p["cy"] + r * np.sin(t)
    c, s_ = math.cos(p["rot"]), math.sin(p["rot"])
    lx, ly = -p["hx"] + 2 * p["hx"] * u, -p["hy"] + 2 * p["hy"] * v
    return p["cx"] + lx * c - ly * s_, p["cy"] + lx * s_ + ly * c


def fdims(z):
    p = z.p
    if z.kind == "arc":
        return 2 * p["ah"] * (p["r0"] + p["r1"]) / 2, p["r1"] - p["r0"]
    return 2 * p["hx"], 2 * p["hy"]


def clip_ok(xs, ys, self_zone=None):
    xs, ys = np.atleast_1d(np.asarray(xs, float)), np.atleast_1d(np.asarray(ys, float))
    ok = np.ones(len(xs), bool)
    for z in BLOCKERS + [POND_ZONE]:
        ok &= z.sdf(xs, ys) > 0.7
    for z in ZONES:
        if z is self_zone or z.tag not in ("house", "field"):
            continue
        ok &= z.sdf(xs, ys) > (0.4 if z.tag == "house" else 0.25)
    r = np.hypot(xs, ys)
    ok &= r < np.array([RV(t) for t in np.arctan2(ys, xs)]) - 3
    for k in np.where(ok)[0]:
        x, y = xs[k], ys[k]
        if road_clear(x, y) < 1.3 or in_water(x, y, margin=2.2):
            ok[k] = False
        elif r[k] < 64 and old_sample(x, y)[1] in ("VG_CountryRoad", "VG_StreamBank"):
            ok[k] = False
    return ok


def add_field(z, min_ratio=0.45):
    us, vs = np.linspace(0.04, 0.96, 7), np.linspace(0.1, 0.9, 3)
    U, V = np.meshgrid(us, vs)
    xs, ys = fmap(z, U.ravel(), V.ravel())
    ok = clip_ok(xs, ys, z)
    if ok.mean() < min_ratio:
        return False
    level = float(np.mean([base_height(x, y) for x, y in zip(xs[ok], ys[ok])]))
    z.level, z.blend, z.margin, z.tag = level, 2.2, 0.6, "field"
    FIELDS.append(dict(zone=z, kind=pick_kind(), level=level))
    ZONES.append(z)
    return True


def arc_field_system(cx, cy, r0, r1, a0, a1, band=(7, 10), seg_len=(18, 30), gap=1.3):
    r = r0
    made = 0
    while r < r1 - 3:
        ra = r
        rb = min(r + rng.uniform(*band), r1)
        rm = (ra + rb) / 2
        a = math.radians(a0) + rng.uniform(0, 8) / rm
        while a < math.radians(a1) - 6 / rm:
            ab = min(a + rng.uniform(*seg_len) / rm, math.radians(a1))
            z = Zone("arc", cx=cx, cy=cy, r0=ra, r1=rb, am=(a + ab) / 2, ah=(ab - a) / 2 - gap / 2 / rm)
            made += add_field(z)
            a = ab
        r = rb + gap
    return made


def rect_field_system(x0, x1, y0, y1, rot=0.0, size=((16, 26), (11, 16)), gap=1.4):
    c, s_ = math.cos(rot), math.sin(rot)
    y = y0
    while y < y1:
        hy = rng.uniform(*size[1])
        x = x0
        while x < x1:
            hx = rng.uniform(*size[0])
            lx, ly = x + hx / 2, y + hy / 2
            add_field(Zone("rect", cx=lx * c - ly * s_, cy=lx * s_ + ly * c, hx=hx / 2 - gap / 2,
                           hy=hy / 2 - gap / 2, rot=rot))
            x += hx
        y += hy


for args, kw in [((6, -4, 26, 80, 190, 350), {}),                 # south/south-west curved terraces
                 ((6, 2, 28, 80, 30, 150), dict(band=(6, 9))),     # north valley behind the granary
                 ((-110, 8, 36, 80, -50, 50), {}),                 # west terraces
                 ((130, -6, 48, 92, 140, 222), {}),                # east fields bending towards the lake
                 ((0, 0, 66, 104, 0, 360), dict(band=(7, 10)))]:   # foot-of-hill terraces all around
    print(f"[fields] system {args}: +{arc_field_system(*args, **kw)}")
rect_field_system(-31, -3.2, -31, -17.2, size=((9, 13), (6.5, 8)))   # trial strips south of the station
rect_field_system(3.2, 12.5, -31, -17.2, size=((9, 10), (6.5, 8)))
rect_field_system(24, 64, -18, 34, rot=math.radians(8))
rect_field_system(-58, -38, -6, 36, rot=math.radians(-6))  # 东界-38（rot-6°剪切+3.8m，实际到-34）：让出 x-33..-22 给玉米大田
print(f"[village] fields placed: {len(FIELDS)}")

ZONES.append(POND_ZONE)

# ------------------------------------------------------------------ terrain
def axis():
    pos = [0.0]
    for a, b, n in [(0, 12, 10), (12, 40, 22), (40, 90, 25), (90, 170, 22), (170, 335, 20)]:
        pos += [a + (b - a) * i / n for i in range(1, n + 1)]
    pos = np.array(pos)
    return np.concatenate([-pos[:0:-1], pos])


AX = axis()
N = len(AX)
GX, GY = np.meshgrid(AX, AX, indexing="xy")
X, Y = GX.ravel(), GY.ravel()
print(f"[terrain] grid {N}x{N} = {len(X)} verts")
Hb = np.empty(len(X))
CLS = np.empty(len(X), dtype=object)
CAN = np.empty(len(X))
for i, (x, y) in enumerate(zip(X, Y)):
    w = w_old(x, y)
    hn = h_new(x, y) if w < 1.0 else 0.0
    cls = None
    if w > 0.0:
        ho, cls = old_sample(x, y)
        if ho is None:
            ho = 0.2
        hn = hn * (1 - w) + ho * w
        if w < 0.5:
            cls = None
    Hb[i] = hn
    CLS[i] = cls
    CAN[i] = noise.noise(Vector((x / 5.2, y / 5.2, 4.4))) + 0.5 * noise.noise(Vector((x / 2.3, y / 2.3, 8.8)))

H = Hb.copy()
FLAT = np.zeros(len(X))
WD = np.array([water_dist(x, y) for x, y in zip(X, Y)])
BLK = np.min([z.sdf(X, Y) for z in BLOCKERS], axis=0)
FIELD_ALLOW = smoothstep(3.5, 8.0, WD) * smoothstep(0.5, 3.0, BLK)
PRIO = {"field": 0, "house": 1, "pond": 2, "road": 3}
for z in sorted(ZONES + ROADS, key=lambda zz: PRIO.get(zz.tag, 1)):
    if z.kind == "road":
        lo, hi = z.bb
        sel = np.where((X > lo[0]) & (X < hi[0]) & (Y > lo[1]) & (Y < hi[1]))[0]
        if len(sel) == 0:
            continue
        sd = z.sdf(X[sel], Y[sel])
        m = 1.0 - smoothstep(0.8, 0.8 + z.blend, sd)
        lvl = z.road_level(X[sel], Y[sel])
        H[sel] = H[sel] * (1 - m) + lvl * m
        FLAT[sel] = np.maximum(FLAT[sel], m)
        continue
    sd = z.sdf(X, Y)
    sel = np.where(sd < z.blend + 0.5)[0]
    m = 1.0 - smoothstep(0.0, z.blend, sd[sel])
    if z.tag == "field":
        m = m * FIELD_ALLOW[sel]
    if z.tag == "pond":
        H[sel] = np.minimum(H[sel], H[sel] * (1 - m) + z.level * m)
    else:
        H[sel] = H[sel] * (1 - m) + z.level * m
    FLAT[sel] = np.maximum(FLAT[sel], m)

R = np.hypot(X, Y)
TH = np.arctan2(Y, X)
RVv = np.array([RV(t) for t in TH])
FOREST = smoothstep(RVv - 6, RVv + 14, R) * (1 - FLAT)
H += FOREST * (0.55 + 0.75 * CAN) * (1 - smoothstep(210, 280, R))
H2 = H.reshape(N, N)

# slope for colouring
dzdx = np.gradient(H2, AX, axis=1)
dzdy = np.gradient(H2, AX, axis=0)
SLOPE = np.hypot(dzdx, dzdy).ravel()

G_SUN, G_MID, G_DARK = hexc("#8aa35a"), hexc("#68884a"), hexc("#4c6c37")
F_DARK, F_MID, F_LIGHT = hexc("#2a4a24"), hexc("#3c6230"), hexc("#628a44")
ROAD_C, BANK_C, SOIL_C, ROCK_C = hexc("#8d9091"), hexc("#8b8d67"), hexc("#7b6a4c"), hexc("#7e7a6c")
HAZE = hexc("#a6b8c6")


def terrain_color(i):
    x, y, r = X[i], Y[i], R[i]
    n1 = fbm(x / 14, y / 14, 2, z=2.0)
    n2 = fbm(x / 45, y / 45, 2, z=6.0)
    meadow = mix(G_MID, G_SUN, 0.5 + 1.1 * n1)
    meadow = mix(meadow, G_DARK, 0.35 + 0.9 * n2)
    f = FOREST[i]
    can = CAN[i]
    forest = mix(F_DARK, F_MID, 0.55 + 0.6 * can)
    forest = mix(forest, F_LIGHT, max(0.0, can - 0.35) * 1.2 + 0.25 * fbm(x / 30, y / 30, 2, z=3.0))
    c = mix(meadow, forest, f)
    if SLOPE[i] > 0.85 and r > 110:
        c = mix(c, ROCK_C, min(0.45, (SLOPE[i] - 0.85) * 0.8))
    cls = CLS[i]
    if cls == "VG_CountryRoad":
        c = mix(ROAD_C, hexc("#9a9c9b"), 0.5 + n1)
    elif cls == "VG_StreamBank":
        c = mix(BANK_C, meadow, 0.35 + 0.5 * n1)
    c = mix(c, HAZE, 0.38 * float(smoothstep(130, 330, r)))
    return c


COLS = [terrain_color(i) for i in range(len(X))]

mb = L.MeshBuilder()
faces = []
hole = 12.0
for j in range(N - 1):
    for i in range(N - 1):
        a = j * N + i
        cxm, cym = (AX[i] + AX[i + 1]) / 2, (AX[j] + AX[j + 1]) / 2
        if abs(cxm) < hole and abs(cym) < hole:
            continue
        if math.hypot(cxm, cym) > 338:
            continue
        faces.append([a, a + 1, a + N + 1, a + N])
used = np.unique(np.array(faces).ravel())
remap = -np.ones(len(X), dtype=np.int64)
remap[used] = np.arange(len(used))
V = np.stack([X[used], Y[used], H[used]], axis=1)
mb.add(V, [[int(remap[k]) for k in f] for f in faces], [COLS[k] for k in used], mat=0, smooth=True)
mat_terrain = L.material("VG_Terrain", rough=0.95)
ground = mb.build("Village_Ground", [mat_terrain], ENV, root)
print(f"[terrain] Village_Ground tris={mb.tris}")

# BVH of the final terrain for precise placement
bvh_t = BVHTree.FromPolygons([tuple(v) for v in V], [[int(remap[k]) for k in f] for f in faces])


def ground_z(x, y):
    hit = bvh_t.ray_cast(Vector((x, y, 500.0)), Vector((0, 0, -1)))
    return hit[0].z if hit[0] is not None else 0.0


# ------------------------------------------------------------------ roads mesh + lamps
mb = L.MeshBuilder()
props = L.MeshBuilder()
ASPHALT, CURB = hexc("#7f8385"), hexc("#b7b6ae")
for road in ROADS:
    pts, hw = road.p["pts"], road.p["hw"]
    zc = np.array([ground_z(x, y) for x, y in pts])
    lift = 0.07 + 0.08 * smoothstep(30, 90, np.hypot(pts[:, 0], pts[:, 1]))
    zc = zc + lift

    def tone(v):
        return [mix(ASPHALT, hexc("#8f9293"), 0.5 + fbm(p[0] / 9, p[1] / 9, 2, z=1.0)) for p in v]

    mb.ribbon(pts, [2 * hw] * len(pts), zc, tone, mat=0)
    for side in (-1, 1):
        tdir = np.gradient(pts, axis=0)
        tdir /= np.linalg.norm(tdir, axis=1, keepdims=True) + 1e-9
        nrm = np.stack([-tdir[:, 1], tdir[:, 0]], axis=1)
        edge = pts + nrm * side * (hw + 0.22)
        mb.ribbon(edge, [0.44] * len(pts), zc + 0.03, CURB, mat=1)
    if road.lamps:
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        cum = np.concatenate([[0], np.cumsum(seg)])
        s, side = 10.0, 1
        while s < cum[-1] - 5:
            i = np.searchsorted(cum, s)
            p = pts[i]
            tdir = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
            tdir /= np.linalg.norm(tdir) + 1e-9
            nrm = np.array([-tdir[1], tdir[0]]) * side
            q = p + nrm * (hw + 0.9)
            zb = ground_z(q[0], q[1])
            ang = math.atan2(-nrm[1], -nrm[0])
            mtx = Matrix.Translation((q[0], q[1], zb)) @ Matrix.Rotation(ang, 4, "Z")
            props.cyl((0, 0, -0.3), 0.09, 0.06, 6.6, hexc("#9aa0a4"), seg=6, mat=0, mtx=mtx)
            props.box((0.55, 0, 6.2), (1.2, 0.08, 0.08), hexc("#9aa0a4"), mat=0, mtx=mtx)
            props.box((1.15, 0, 6.08), (0.5, 0.24, 0.14), hexc("#f2ead2"), mat=1, mtx=mtx)
            s += 24.0
            side = -side
mat_road = L.material("VG_CountryRoad", rough=0.88)
mat_curb = L.material("VG_RoadCurb", rough=0.9)
roads_obj = mb.build("Village_Roads", [mat_road, mat_curb], ENV, root)
print(f"[roads] tris={mb.tris}")

# ------------------------------------------------------------------ fields mesh
mb = L.MeshBuilder()
BUND = hexc("#6e8f4a")


def runs(mask):
    out, start = [], None
    for k, m in enumerate(list(mask) + [False]):
        if m and start is None:
            start = k
        elif not m and start is not None:
            if k - start >= 2:
                out.append((start, k))
            start = None
    return out


def field_geometry(mb, f):
    z = f["zone"]
    soil, rowc, sp, rh = FIELD_KINDS[f["kind"]]
    lvl = f["level"] + 0.05
    length, width = fdims(z)
    nu = max(3, int(length / 2.0) + 1)
    us = np.linspace(0, 1, nu)
    # soil: (nu x nv) grid, quads kept where all corners are clear
    nv = max(2, int(width / 2.5) + 1)
    vs = np.linspace(0, 1, nv)
    U, V = np.meshgrid(us, vs, indexing="ij")
    gx, gy = fmap(z, U.ravel(), V.ravel())
    gok = clip_ok(gx, gy, z).reshape(nu, nv)
    verts = np.stack([gx, gy, np.full(len(gx), lvl)], axis=1)
    e1 = np.array(fmap(z, us[1], 0.0)) - np.array(fmap(z, 0.0, 0.0))
    e2 = np.array(fmap(z, 0.0, 1.0)) - np.array(fmap(z, 0.0, 0.0))
    up = e1[0] * e2[1] - e1[1] * e2[0] > 0
    fc = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            if gok[i, j] and gok[i + 1, j] and gok[i, j + 1] and gok[i + 1, j + 1]:
                q = [i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1]
                fc.append(q if up else q[::-1])
    if not fc:
        return
    tint = mix(soil, hexc("#000000"), 0.07 * rng.random())
    mb.add(verts, fc, tint, mat=0, smooth=True)
    rowc2 = mix(rowc, hexc("#ffffff"), 0.1)
    hwr = sp * 0.36
    for vv_ in np.arange(sp * 0.6, width - sp * 0.4, sp) / width:
        xs, ys = fmap(z, us, np.full(nu, vv_))
        ok = clip_ok(xs, ys, z)
        row = np.stack([xs, ys], axis=1)
        tdir = np.gradient(row, axis=0)
        tdir /= np.linalg.norm(tdir, axis=1, keepdims=True) + 1e-9
        nrm = np.stack([-tdir[:, 1], tdir[:, 0]], axis=1)
        for a, b in runs(ok):
            vv, ff, cc = [], [], []
            for k in range(a, b):
                wob = 0.85 + 0.3 * noise.noise(Vector((row[k][0] * 0.35, row[k][1] * 0.35, 1.7)))
                lp, rp = row[k] + nrm[k] * hwr, row[k] - nrm[k] * hwr
                vv += [(lp[0], lp[1], lvl + 0.005), (row[k][0], row[k][1], lvl + rh * wob),
                       (rp[0], rp[1], lvl + 0.005)]
                g = 0.5 + 0.5 * noise.noise(Vector((row[k][0] * 0.2, row[k][1] * 0.2, 3.1)))
                cc += [mix(rowc, soil, 0.45), mix(rowc2, rowc, g), mix(rowc, soil, 0.45)]
            for k in range(b - a - 1):
                i0 = 3 * k
                ff.append([i0, i0 + 1, i0 + 4, i0 + 3])
                ff.append([i0 + 1, i0 + 2, i0 + 5, i0 + 4])
            mb.add(np.array(vv), ff, cc, mat=1, smooth=True)
    # grassy bunds around the parcel
    for edge_v in (0.0, 1.0):
        xs, ys = fmap(z, us, np.full(nu, edge_v))
        pts = np.stack([xs, ys], axis=1)
        for a, b in runs(gok[:, 0 if edge_v == 0 else -1]):
            mb.ribbon(pts[a:b], [0.55] * (b - a), [lvl + 0.1] * (b - a), BUND, mat=2)
    for edge_u, col_i in ((0.0, 0), (1.0, -1)):
        xs, ys = fmap(z, np.full(nv, edge_u), vs)
        pts = np.stack([xs, ys], axis=1)
        for a, b in runs(gok[col_i, :]):
            mb.ribbon(pts[a:b], [0.5] * (b - a), [lvl + 0.09] * (b - a), BUND, mat=2)
    f["edge"] = [p for p, m in zip(np.stack(fmap(z, us, np.zeros(nu)), axis=1), gok[:, 0]) if m]


for f in FIELDS:
    field_geometry(mb, f)
mat_soil = L.material("VG_FieldSoil", rough=0.97)
mat_rows = L.material("VG_FieldCrops", rough=0.8)
mat_bund = L.material("VG_FieldBund", rough=0.95)
fields_obj = mb.build("Village_Fields", [mat_soil, mat_rows, mat_bund], ENV, root)
print(f"[fields] tris={mb.tris}")

# ------------------------------------------------------------------ houses mesh
mb = L.MeshBuilder()
for h in HOUSES:
    h["z"] = ground_z(h["cx"], h["cy"])
    build_house(mb, h)
mats_h = [L.material("VH_Wall", rough=0.9), L.material("VH_Roof", rough=0.75),
          L.material("VH_Glass_WarmWindow", rough=0.25, emission=hexc("#ffb85a"), emission_strength=0.0),
          L.material("VH_Trim", rough=0.8), L.material("VH_Concrete", rough=0.92),
          L.material("VH_Glass", rough=0.25)]
houses_obj = mb.build("Village_Houses", mats_h, ENV, root)
print(f"[houses] tris={mb.tris}")

# ------------------------------------------------------------------ pond water
mb = L.MeshBuilder()
n = 36
v = [(POND["cx"], POND["cy"], pond_level)]
pc, ps = math.cos(POND["rot"]), math.sin(POND["rot"])
for k in range(n):
    t = 2 * math.pi * k / n
    wob = 1.0 + 0.06 * math.sin(3 * t + 1.1) + 0.04 * math.sin(5 * t)
    lx, ly = POND["rx"] * math.cos(t) * wob * 1.06, POND["ry"] * math.sin(t) * wob * 1.06
    v.append((POND["cx"] + lx * pc - ly * ps, POND["cy"] + lx * ps + ly * pc, pond_level))
fc = [[0, 1 + k, 1 + (k + 1) % n] for k in range(n)]
mb.add(v, fc, hexc("#6f9fb2"), mat=0, smooth=True)
pond_mat = bpy.data.materials.get("VG_StreamWater")
pond = mb.build("Village_Water_Pond", [pond_mat], ENV, root)

# ------------------------------------------------------------------ props (lamps etc.)
props_obj = props.build("Village_Props", [L.material("VP_Metal", rough=0.5, metal=0.4),
                                          L.material("VP_Lamp_WarmWindow", rough=0.3,
                                                     emission=hexc("#ffcf80"), emission_strength=0.0)],
                        ENV, root)

# ------------------------------------------------------------------ tree library
mat_fol = L.material("VF_Foliage", rough=0.88)
mat_near_fol = foliage_detail.make_material(mat_fol)
LIB = L.collection("_Tree_Library", LEG)
TRUNK = hexc("#5a4632")


def canopy_color(base_dark, base_light, top_bias=0.0):
    def fn(pl, pw):
        t = 0.5 + 0.5 * pl.z + top_bias
        t += 0.15 * noise.noise(pw * 1.3)
        return mix(base_dark, base_light, t)
    return fn


def lib_mesh(name, build):
    me = bpy.data.meshes.get(name)
    if me:
        bpy.data.meshes.remove(me)
    mbt = L.MeshBuilder()
    build(mbt)
    if name.startswith(("Tree_", "Shrub_")):
        obj = foliage_detail.build_near_template(mbt, name, mat_near_fol, LIB)
    else:
        obj = mbt.build(name, [mat_fol], LIB)
    obj.data.name = name
    tmp = obj.data
    bpy.data.objects.remove(obj)
    return tmp


def t_camphor(dark, light, seed):
    def b(m):
        r = random.Random(seed)
        m.cyl((0, 0, -0.3), 0.22, 0.14, 2.6, TRUNK, seg=6)
        for k in range(3):
            a = k * 2.1 + r.random()
            m.cyl((0, 0, 0), 0.1, 0.05, 1.5, TRUNK, seg=5,
                  mtx=Matrix.Translation((0, 0, 1.7)) @
                  Matrix.Rotation(0.6, 4, Vector((math.cos(a), math.sin(a), 0)).cross(Vector((0, 0, 1)))))
        blobs = [((0, 0, 3.7), 1.95)] + [((math.cos(a) * 1.3, math.sin(a) * 1.3, 3.15 + r.uniform(-0.2, 0.4)),
                                          r.uniform(1.2, 1.5)) for a in np.linspace(0, math.tau, 4)[:-1] + r.random()]
        for (cx, cy, cz), rad in blobs:
            m.blob((cx, cy, cz), rad, canopy_color(dark, light), subdiv=2, squash=(1, 1, 0.82),
                   seed=r.randint(0, 999), jitter=0.22)
    return b


def t_metasequoia(seed):
    def b(m):
        r = random.Random(seed)
        m.cyl((0, 0, -0.3), 0.18, 0.05, 7.8, TRUNK, seg=5)
        dark, light = hexc("#2c5427"), hexc("#5c8a3a")
        for k, (z, rad, hgt) in enumerate([(1.4, 1.5, 2.6), (2.9, 1.25, 2.4), (4.3, 0.95, 2.2), (5.6, 0.6, 2.0)]):
            m.cyl((0, 0, z), rad, 0.05, hgt, mix(dark, light, k / 4), seg=7, mat=0, top_color=mix(dark, light, k / 4 + 0.3),
                  mtx=Matrix.Rotation(r.uniform(0, 1), 4, "Z"))
    return b


def t_poplar(seed):
    def b(m):
        r = random.Random(seed)
        m.cyl((0, 0, -0.3), 0.16, 0.08, 3.0, TRUNK, seg=5)
        for z, rad in [(3.0, 1.2), (4.6, 1.05), (6.0, 0.75)]:
            m.blob((r.uniform(-0.15, 0.15), r.uniform(-0.15, 0.15), z), rad,
                   canopy_color(hexc("#3d6a2a"), hexc("#8db552")), subdiv=2, squash=(1, 1, 1.45),
                   seed=r.randint(0, 999), jitter=0.15)
    return b


def t_willow(seed):
    def b(m):
        r = random.Random(seed)
        m.cyl((0, 0, -0.3), 0.26, 0.16, 2.6, TRUNK, seg=6)
        jade, light = hexc("#5f8f3c"), hexc("#a9c86a")
        for a in np.linspace(0, math.tau, 4)[:-1]:
            m.blob((math.cos(a) * 0.9, math.sin(a) * 0.9, 3.1), 1.35, canopy_color(jade, light),
                   subdiv=2, squash=(1, 1, 0.7), seed=r.randint(0, 999))
        for k in range(10):
            a = r.uniform(0, math.tau)
            rad = r.uniform(1.3, 2.1)
            x, y = math.cos(a) * rad, math.sin(a) * rad
            ln = r.uniform(1.6, 2.6)
            m.cyl((x, y, 3.1 - ln), 0.05, 0.16, ln, light, seg=3, caps=False, top_color=jade)
    return b


def t_bamboo(seed):
    def b(m):
        r = random.Random(seed)
        for k in range(8):
            a, d = r.uniform(0, math.tau), r.uniform(0, 0.9)
            hgt = r.uniform(4.0, 6.5)
            lean = Matrix.Rotation(r.uniform(0.05, 0.22), 4, Vector((math.cos(a + 1.57), math.sin(a + 1.57), 0)))
            base = Vector((math.cos(a) * d, math.sin(a) * d, -0.2))
            m.cyl((0, 0, 0), 0.06, 0.035, hgt, hexc("#7c9a3e"), seg=4, mtx=Matrix.Translation(base) @ lean)
            top = base + lean @ Vector((0, 0, hgt * 0.78))
            m.blob(tuple(top), r.uniform(0.75, 1.0), canopy_color(hexc("#4f7f2e"), hexc("#a3c65d")),
                   subdiv=1, squash=(1, 1, 1.3), seed=r.randint(0, 999), jitter=0.25)
    return b


def t_shrub(dark, light, seed):
    def b(m):
        m.blob((0, 0, 0.45), 0.85, canopy_color(dark, light), subdiv=2, squash=(1.15, 1, 0.75), seed=seed,
               jitter=0.25)
    return b


def t_forest(dark, light, seed, subdiv=2):
    def b(m):
        vertices, colours, triangles = foliage_detail.forest_crowns(dark, light, seed, subdiv == 1)
        m.add(vertices, triangles, colours, smooth=True)
    return b


TREES = {
    "Tree_Camphor_A": lib_mesh("Tree_Camphor_A", t_camphor(hexc("#2f5a24"), hexc("#7ea545"), 1)),
    "Tree_Camphor_B": lib_mesh("Tree_Camphor_B", t_camphor(hexc("#3c6a29"), hexc("#93b357"), 2)),
    "Tree_Camphor_C": lib_mesh("Tree_Camphor_C", t_camphor(hexc("#294d22"), hexc("#5f8d3a"), 3)),
    "Tree_Metasequoia": lib_mesh("Tree_Metasequoia", t_metasequoia(4)),
    "Tree_Poplar": lib_mesh("Tree_Poplar", t_poplar(5)),
    "Tree_Willow": lib_mesh("Tree_Willow", t_willow(6)),
    "Tree_Bamboo": lib_mesh("Tree_Bamboo", t_bamboo(7)),
}
SHRUBS = {
    "Shrub_Green": lib_mesh("Shrub_Green", t_shrub(hexc("#2f5a26"), hexc("#6f9a40"), 11)),
    "Shrub_Bright": lib_mesh("Shrub_Bright", t_shrub(hexc("#4a7a2c"), hexc("#a5c860"), 12)),
    "Shrub_Flower": lib_mesh("Shrub_Flower", t_shrub(hexc("#4f7a33"), hexc("#e7b9c4"), 13)),
}
FOREST = {
    "Forest_Dark": lib_mesh("Forest_Dark", t_forest(hexc("#1f3f1b"), hexc("#3f6b2c"), 21)),
    "Forest_Mid": lib_mesh("Forest_Mid", t_forest(hexc("#244520"), hexc("#4e7834"), 22)),
    "Forest_Light": lib_mesh("Forest_Light", t_forest(hexc("#33592a"), hexc("#719845"), 23)),
}
# Lighter canopy clusters for the second range (145–220 m, 65 triangles).
FOREST.update({
    "Forest_Dark_Lo": lib_mesh("Forest_Dark_Lo", t_forest(hexc("#1f3f1b"), hexc("#3f6b2c"), 21, subdiv=1)),
    "Forest_Mid_Lo": lib_mesh("Forest_Mid_Lo", t_forest(hexc("#244520"), hexc("#4e7834"), 22, subdiv=1)),
    "Forest_Light_Lo": lib_mesh("Forest_Light_Lo", t_forest(hexc("#33592a"), hexc("#719845"), 23, subdiv=1)),
})

near_grp = L.empty("Village_Trees_Near", ENV, root)
shrub_grp = L.empty("Village_Shrubs", ENV, root)
far_grp = L.empty("Village_Forest_Far", ENV, root)
# Angular sectors: each sector becomes its own InstancedMesh, so Three.js can
# frustum-cull the forest behind the camera instead of drawing the whole ring.
SECTORS = {}


def sector_group(grp, x, y, n):
    k = int(((math.atan2(y, x) + math.pi) / math.tau) * n) % n
    key = (grp.name, k)
    if key not in SECTORS:
        SECTORS[key] = L.empty(f"{grp.name}_S{k}", ENV, grp)
    return SECTORS[key]
COUNTS = {}


def place(lib, name, grp, x, y, s, rot=None, sink=0.0, tilt=0.0):
    z = ground_z(x, y) - sink * s
    o = bpy.data.objects.new(f"{name}.{COUNTS.get(name, 0)}", lib[name])
    COUNTS[name] = COUNTS.get(name, 0) + 1
    ENV.objects.link(o)
    o.parent = sector_group(grp, x, y, 8 if grp is far_grp else 4)
    o.location = (x, y, z)
    o.rotation_euler = (rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt), rot if rot is not None else rng.uniform(0, math.tau))
    o.scale = (s, s, s * rng.uniform(0.9, 1.12))


# 1) replace the legacy trees at their original spots (keeps the look-dev composition)
leg = bpy.data.objects["Legacy_Village_Foliage"]
lmats = [m.name for m in leg.data.materials]
pts_by_cell = {}
for poly in leg.data.polygons:
    c = leg.matrix_world @ poly.center
    key = (round(c.x / 2.5), round(c.y / 2.5))
    e = pts_by_cell.setdefault(key, [Vector((0, 0, 0)), 0, {}, -1e9])
    e[0] += Vector((c.x, c.y, 0))
    e[1] += 1
    mn = lmats[poly.material_index]
    e[2][mn] = e[2].get(mn, 0) + 1
    e[3] = max(e[3], c.z)
legacy_trees = []
for key, (acc, cnt, mats, top) in pts_by_cell.items():
    if top < 1.5 or cnt < 6:
        continue
    p = acc / cnt
    kind = max(mats, key=mats.get)
    if any(math.hypot(p.x - q.x, p.y - q.y) < 2.6 for q, _, _ in legacy_trees):
        continue
    legacy_trees.append((p, kind, top))
for p, kind, top in legacy_trees:
    if in_water(p.x, p.y, margin=1.5):
        continue  # 原位树落水即弃种
    if "Willow" in kind:
        name = "Tree_Willow"
    elif "Bamboo" in kind:
        name = "Tree_Bamboo"
    elif "Ginkgo" in kind:
        name = "Tree_Camphor_B"
    else:
        name = rng.choice(["Tree_Camphor_A", "Tree_Camphor_C", "Tree_Camphor_A"])
    place(TREES, name, near_grp, p.x, p.y, max(0.75, min(1.35, top / 5.0)), sink=0.0)

# 2) village trees: around houses, along roads and the stream
for h in HOUSES:
    for _ in range(rng.randint(2, 4)):
        a = rng.uniform(0, math.tau)
        d = rng.uniform(7.0, 11.0)
        x, y = h["cx"] + math.cos(a) * d, h["cy"] + math.sin(a) * d
        if not excluded(x, y, margin=0.5, skip=("field",)):
            place(TREES, rng.choice(["Tree_Camphor_A", "Tree_Camphor_B", "Tree_Camphor_C", "Tree_Bamboo",
                                     "Tree_Poplar"]), near_grp, x, y, rng.uniform(0.8, 1.2))
for road in ROADS:
    pts = road.p["pts"]
    for k in range(0, len(pts), 4):
        if rng.random() < 0.35:
            continue
        p = pts[k]
        t = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]
        t /= np.linalg.norm(t) + 1e-9
        nrm = np.array([-t[1], t[0]]) * rng.choice([-1, 1])
        q = p + nrm * (road.p["hw"] + rng.uniform(2.2, 3.5))
        if not excluded(q[0], q[1], margin=0.3, roads=False, skip=("field",)) and road_clear(q[0], q[1]) > 1.5:
            name = "Tree_Metasequoia" if road.name in ("south_loop", "hill_road") and rng.random() < 0.6 else \
                rng.choice(["Tree_Camphor_A", "Tree_Camphor_C", "Tree_Poplar"])
            place(TREES, name, near_grp, q[0], q[1], rng.uniform(0.85, 1.15))
for i, v in enumerate(water_obj.data.vertices):
    if i % 5:
        continue
    co = water_obj.matrix_world @ v.co
    for _ in range(2):
        x, y = co.x + rng.uniform(-6, 6), co.y + rng.uniform(-6, 6)
        if in_water(x, y, margin=2.0) or excluded(x, y, margin=0.8, water=False, skip=("field",)):
            continue
        if water_dist(x, y) < 6.5:
            place(TREES, rng.choice(["Tree_Willow", "Tree_Willow", "Tree_Camphor_B"]), near_grp, x, y,
                  rng.uniform(0.85, 1.1))
            break
for k in range(28):
    t = k / 28 * math.tau
    x = POND["cx"] + (POND["rx"] + 4.5) * math.cos(t) * pc - (POND["ry"] + 4.5) * math.sin(t) * ps
    y = POND["cy"] + (POND["rx"] + 4.5) * math.cos(t) * ps + (POND["ry"] + 4.5) * math.sin(t) * pc
    if rng.random() < 0.6 and not excluded(x, y, margin=1.4, structures=False, skip=("field",)) and not in_water(x, y, margin=1.8):
        place(TREES, rng.choice(["Tree_Willow", "Tree_Camphor_B"]), near_grp, x, y, rng.uniform(0.8, 1.1))

# 3) hedgerows & shrubs along field edges and garden clumps
for f in FIELDS:
    edge = f.get("edge") or []
    if len(edge) < 2:
        continue
    for k, p in enumerate(edge):
        if rng.random() < 0.5:
            continue
        place(SHRUBS, rng.choice(["Shrub_Green", "Shrub_Green", "Shrub_Bright"]), shrub_grp, p[0], p[1],
              rng.uniform(0.7, 1.15), sink=0.1)
    for k in range(0, len(edge), 5):
        p = edge[k]
        if rng.random() < 0.3 and not excluded(p[0], p[1], margin=0.4, skip=("field",)):
            place(TREES, rng.choice(["Tree_Camphor_A", "Tree_Camphor_C", "Tree_Poplar", "Tree_Camphor_B"]),
                  near_grp, p[0], p[1], rng.uniform(0.8, 1.15))
for h in HOUSES:
    for _ in range(rng.randint(2, 5)):
        a, d = rng.uniform(0, math.tau), rng.uniform(5.5, 8.5)
        x, y = h["cx"] + math.cos(a) * d, h["cy"] + math.sin(a) * d
        if not excluded(x, y, margin=0.2):
            place(SHRUBS, rng.choice(["Shrub_Green", "Shrub_Bright", "Shrub_Flower"]), shrub_grp, x, y,
                  rng.uniform(0.8, 1.3), sink=0.1)

# 4) valley-floor copses in the gaps
for _ in range(260):
    x, y = rng.uniform(-105, 105), rng.uniform(-105, 105)
    r = math.hypot(x, y)
    if r < 20 or r > RV(math.atan2(y, x)) - 2 or excluded(x, y, margin=1.0):
        continue
    if fbm(x / 35, y / 35, 2, z=12.0) < 0.05:
        continue
    for _ in range(rng.randint(2, 5)):
        xx, yy = x + rng.uniform(-6, 6), y + rng.uniform(-6, 6)
        if not excluded(xx, yy, margin=0.8):
            place(TREES, rng.choice(["Tree_Camphor_A", "Tree_Camphor_B", "Tree_Camphor_C", "Tree_Poplar",
                                     "Tree_Metasequoia"]), near_grp, xx, yy, rng.uniform(0.8, 1.25))

# 5) forest carpets on the hills (instanced canopy clumps, no shadows)
far_count = 0
for zone_r0, zone_r1, spacing, smin, smax in [(0, 145, 4.0, 2.7, 3.9), (145, 220, 7.0, 4.2, 6.2)]:
    gx = np.arange(-zone_r1, zone_r1, spacing)
    for x0 in gx:
        for y0 in gx:
            x, y = x0 + rng.uniform(-0.45, 0.45) * spacing, y0 + rng.uniform(-0.45, 0.45) * spacing
            r = math.hypot(x, y)
            if r < zone_r0 or r > zone_r1:
                continue
            th = math.atan2(y, x)
            rv = RV(th)
            if r < rv - 2:
                continue
            density = 0.8 + 0.12 * math.sin(th) + 0.45 * fbm(x / 40, y / 40, 2, z=17.0)
            if r < rv + 8:
                density *= (r - rv + 2) / 10
            if rng.random() > density:
                continue
            X1, Y1 = np.array([x]), np.array([y])
            if any(zz.sdf(X1, Y1)[0] < 2.0 for zz in ZONES if zz.tag in ("house", "field", "pond")):
                continue
            if road_clear(x, y) < 2.0:
                continue
            name = rng.choices(["Forest_Dark", "Forest_Mid", "Forest_Light"], [5, 4, 2])[0]
            if zone_r0 >= 145:
                name += "_Lo"
            place(FOREST, name, far_grp, x, y, rng.uniform(smin, smax), sink=0.35)
            far_count += 1
print(f"[trees] near/shrub/far instances: {COUNTS}  forest={far_count}")

# ------------------------------------------------------------------ valley mist
mb = L.MeshBuilder()
rs = np.arange(106, 336, 5.0)
ths = np.radians(np.arange(0, 360, 2.0))
GZ = {(round(th, 4), r): ground_z(r * math.cos(th), r * math.sin(th)) for th in ths for r in rs}


def mist_layer(lift, amul, seed):
    """Sheet that hugs the terrain on ridges (alpha 0) and lies flat over valleys
    below the pooling level (alpha > 0): mist sits between the ranges."""
    verts, cols = [], []
    for th in ths:
        north = 0.5 + 0.5 * math.sin(th)
        for r in rs:
            x, y = r * math.cos(th), r * math.sin(th)
            hz = GZ[(round(th, 4), r)]
            level = 15.0 + 8.0 * north + 0.12 * (r - 106) + 4.0 * fbm(x / 60, y / 60, 2, z=31.0)
            dens = float(np.clip((level - hz) / 9.0, 0, 1))
            dens *= float(smoothstep(110, 145, r)) * (1 - float(smoothstep(300, 334, r)))
            dens *= float(np.clip(0.5 + 0.9 * fbm(x / 55, y / 55, 3, z=seed), 0, 1))
            verts.append((x, y, max(hz + 2.5, level) + lift))
            cols.append((1.0, 1.0, 1.0, dens * amul))
    nr = len(rs)
    fc = []
    for a in range(len(ths)):
        b = (a + 1) % len(ths)
        for k in range(nr - 1):
            q = [a * nr + k, a * nr + k + 1, b * nr + k + 1, b * nr + k]
            if max(cols[i][3] for i in q) >= 0.02:
                fc.append(q)
    mb.add(np.array(verts), fc, cols, mat=0, smooth=True)


mist_layer(0.0, 1.0, 44.0)
mist_layer(5.0, 0.55, 53.0)
mist_mat = L.material("VM_Mist", rough=1.0, alpha=1.0, double_sided=True)
mist = mb.build("Village_Mist", [mist_mat], ENV, root)
print(f"[mist] tris={mb.tris}")

# ------------------------------------------------------------------ export
L.export_glb(root, os.path.join(L.MODELS, "terrain", "village_backdrop.glb"), gpu_instances=True, pos_q=16)
total = 0
for o in root.children_recursive:
    if o.type == "MESH" and o.parent == root:
        t = L.tri_count(o)
        total += t
        print(f"   {o.name:28s} tris={t}")
print(f"[village] merged-mesh tris={total}")
if SAVE:
    bpy.ops.wm.save_mainfile(compress=True)
    print("[village] saved .blend")
