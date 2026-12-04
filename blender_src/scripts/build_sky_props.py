"""Rebuild public/models/terrain/sky_dome.glb and public/models/props/sun.glb (SPEC.md §3.3).

  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_sky_props.py -- [--save]

Sky_Dome: 340 m gradient dome (encloses the 335 m backdrop and its far ranges).
Sky_Clouds: soft layered cumulus ring (the web layer slowly rotates this mesh).
sun.glb: round glowing core + soft halo ring (billboarded by the web layer).
"""
import math
import os
import random
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix  # noqa: E402

SAVE = "--save" in sys.argv
rng = random.Random(1204)
ENV = L.collection("Village_Environment")
COL = L.collection("Collection")

# ------------------------------------------------------------------ sky dome
sky_root = bpy.data.objects["sky_dome"]
for name in ("Sky_Dome", "Sky_Clouds"):
    o = bpy.data.objects.get(name)
    if o:
        bpy.data.objects.remove(o, do_unlink=True)

R = 340.0
SEG, RINGS = 48, 16
HORIZON, MID, ZENITH = hexc("#e4ecef"), hexc("#b5d0e6"), hexc("#6e9fd1")
mb = L.MeshBuilder()
verts, cols = [], []
lats = [-14] + list(np.linspace(0, 90, RINGS))
for lat in lats:
    for k in range(SEG):
        lon = 2 * math.pi * k / SEG
        a = math.radians(lat)
        verts.append((R * math.cos(a) * math.cos(lon), R * math.cos(a) * math.sin(lon), R * math.sin(a)))
        t = max(0.0, lat / 90.0)
        cols.append(mix(mix(HORIZON, MID, min(1, t * 3.0)), ZENITH, max(0.0, (t - 0.33) / 0.67)))
faces = []
for i in range(len(lats) - 1):
    for k in range(SEG):
        a, b = i * SEG + k, i * SEG + (k + 1) % SEG
        faces.append([a, a + SEG, b + SEG, b])  # inward-facing
mb.add(np.array(verts), faces, cols, mat=0, smooth=True)
sky = mb.build("Sky_Dome", [L.material("Sky_Gradient", rough=1.0, double_sided=True)], ENV, sky_root)

mb = L.MeshBuilder()
TOP, BOT = hexc("#ffffff"), hexc("#c3cdd8")


def cloud_col(pl, pw):
    return mix(BOT, TOP, 0.35 + 0.65 * (0.5 + 0.5 * pl.z))


for k in range(26):
    ang = rng.uniform(0, math.tau)
    rad = rng.uniform(180, 300)
    h = rng.uniform(62, 128)
    base = Vector((rad * math.cos(ang), rad * math.sin(ang), h))
    size = rng.uniform(9, 18)
    tang = Vector((-math.sin(ang), math.cos(ang), 0))
    for j in range(rng.randint(4, 7)):
        off = tang * rng.uniform(-1.6, 1.6) * size + Vector((0, 0, rng.uniform(-0.1, 0.35) * size))
        mb.blob(tuple(base + off), size * rng.uniform(0.55, 1.0), cloud_col, subdiv=2,
                squash=(1.4, 1.0, 0.5), jitter=0.2, seed=rng.randint(0, 9999), rot=ang)
clouds = mb.build("Sky_Clouds", [L.material("Sky_CloudPuff", rough=1.0)], ENV, sky_root)
print(f"[sky] dome tris={L.tri_count(sky)} clouds tris={L.tri_count(clouds)}")
L.export_glb(sky_root, os.path.join(L.MODELS, "terrain", "sky_dome.glb"), pos_q=14)

# ------------------------------------------------------------------ sun
old_sun = bpy.data.objects.get("sun")
parent = old_sun.parent if old_sun else None
loc = old_sun.location.copy() if old_sun else Vector((0, 0, 0))
if old_sun:
    bpy.data.objects.remove(old_sun, do_unlink=True)
mb = L.MeshBuilder()
CORE, RIM = hexc("#fff6df"), hexc("#ffd890")
mb.blob((0, 0, 0), 4.0, lambda pl, pw: mix(RIM, CORE, 0.55 + 0.45 * abs(pl.y)), subdiv=3, jitter=0.0,
        squash=(1, 1, 1))
ring_v, ring_f = [], []
n = 64
for k in range(n):
    a = 2 * math.pi * k / n
    for rr in (4.7, 5.5, 6.4):
        ring_v.append((rr * math.cos(a), 0.0, rr * math.sin(a)))
for k in range(n):
    a0, a1 = k * 3, ((k + 1) % n) * 3
    ring_f += [[a0, a1, a1 + 1, a0 + 1], [a0 + 1, a1 + 1, a1 + 2, a0 + 2]]
ring_c = [hexc("#ffe7b0"), hexc("#ffd88f"), hexc("#ffc977")] * n
mb.add(np.array(ring_v), ring_f, ring_c, mat=1, smooth=True)
mat_core = L.material("Sun_Core", rough=1.0, emission=hexc("#fff1cf"), emission_strength=4.0)
mat_halo = L.material("Sun_Halo", rough=1.0, emission=hexc("#ffcf80"), emission_strength=1.6, double_sided=True)
sun = mb.build("sun", [mat_core, mat_halo], COL, parent)
sun.location = loc
print(f"[sun] tris={L.tri_count(sun)}")
tmp = L.empty("sun_export_root", COL)
sun_parent, sun_loc = sun.parent, sun.location.copy()
sun.parent, sun.location = None, (0, 0, 0)
bpy.ops.object.select_all(action="DESELECT")
sun.select_set(True)
bpy.context.view_layer.objects.active = sun
bpy.ops.export_scene.gltf(
    filepath=os.path.join(L.MODELS, "props", "sun.glb"), export_format="GLB", use_selection=True,
    export_yup=True, export_apply=True, export_vertex_color="MATERIAL",
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14, export_draco_normal_quantization=10,
    export_draco_color_quantization=10)
sun.parent, sun.location = sun_parent, sun_loc
bpy.data.objects.remove(tmp, do_unlink=True)
if SAVE:
    bpy.ops.wm.save_mainfile(compress=True)
    print("[sky] saved .blend")
