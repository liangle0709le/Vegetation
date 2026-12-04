"""Rebuild public/models/props/weather_station.glb and wooden_sign.glb (SPEC.md §3.3).

  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_props.py -- [--save]

Both pivots sit at the base centre (0,0,0); footprints match the previous props so the
web layer's placement (station at (0,0.22,0), signs at (+-1.15,0.18,+-1.15)) is unchanged.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix  # noqa: E402

SAVE = "--save" in sys.argv
COL = L.collection("Collection")

STEEL, STEEL_D, WHITE, OFF = hexc("#b9c0c4"), hexc("#7d868c"), hexc("#f2f2ee"), hexc("#d9dad5")
SOLAR, SOLAR_LINE, ACCENT, CONC = hexc("#1f3550"), hexc("#7a8fa6"), hexc("#e0a12a"), hexc("#b4b1a8")


def weather_station():
    mb = L.MeshBuilder()
    M_METAL, M_WHITE, M_SOLAR, M_ACCENT = range(4)
    mb.box((0, 0, 0.025), (0.46, 0.46, 0.05), CONC, mat=M_WHITE)
    mb.cyl((0, 0, 0.05), 0.032, 0.026, 1.72, STEEL, seg=8, mat=M_METAL)
    for k in range(3):                                            # tripod stays
        a = k * 2 * math.pi / 3 + 0.5
        foot = Vector((math.cos(a) * 0.2, math.sin(a) * 0.2, 0.05))
        top = Vector((0, 0, 0.62))
        d = top - foot
        mb.cyl((0, 0, 0), 0.011, 0.009, d.length, STEEL_D, seg=5, mat=M_METAL,
               mtx=Matrix.Translation(foot) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
    # cross arm with cup anemometer (east) and wind vane (west)
    mb.box((0, 0, 1.56), (0.62, 0.03, 0.03), STEEL, mat=M_METAL)
    mb.cyl((0.29, 0, 1.56), 0.012, 0.012, 0.1, STEEL_D, seg=6, mat=M_METAL)
    for k in range(3):
        a = k * 2 * math.pi / 3
        arm_end = Vector((0.29 + math.cos(a) * 0.09, math.sin(a) * 0.09, 1.665))
        mb.box(((0.29 + arm_end.x) / 2, arm_end.y / 2, 1.665), (0.09, 0.008, 0.008), STEEL_D, mat=M_METAL,
               rot=a)
        mb.blob(tuple(arm_end), 0.028, lambda pl, pw: WHITE, subdiv=2, squash=(1, 1, 0.75), jitter=0.0,
                mat=M_WHITE, smooth=True)
    mb.cyl((-0.29, 0, 1.56), 0.01, 0.01, 0.12, STEEL_D, seg=6, mat=M_METAL)
    mb.box((-0.36, 0, 1.68), (0.14, 0.006, 0.07), ACCENT, mat=M_ACCENT)
    mb.box((-0.24, 0, 1.68), (0.12, 0.012, 0.012), STEEL_D, mat=M_METAL)
    mb.cyl((0, 0, 0), 0.016, 0.0, 0.05, ACCENT, seg=6, mat=M_ACCENT,
           mtx=Matrix.Translation((-0.18, 0, 1.68)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    mb.cyl((0, 0, 1.77), 0.005, 0.002, 0.16, STEEL_D, seg=4, mat=M_METAL)        # lightning rod
    # louvred radiation shield on a north bracket
    mb.box((0, 0.1, 1.2), (0.03, 0.2, 0.03), STEEL, mat=M_METAL)
    for k in range(7):
        r0 = 0.085 - 0.004 * k
        mb.cyl((0, 0.2, 1.06 + k * 0.028), r0, r0 - 0.012, 0.016, WHITE if k % 2 == 0 else OFF, seg=12, mat=M_WHITE)
    mb.cyl((0, 0.2, 1.06 + 7 * 0.028), 0.06, 0.03, 0.025, WHITE, seg=12, mat=M_WHITE)
    # south-facing solar panel with cell grid
    tilt = Matrix.Translation((0, -0.14, 1.28)) @ Matrix.Rotation(math.radians(-50), 4, "X")
    mb.box((0, 0, 0), (0.3, 0.2, 0.016), STEEL_D, mat=M_METAL, mtx=tilt)
    for i in range(4):
        for j in range(3):
            mb.box((-0.105 + i * 0.07, -0.062 + j * 0.062, 0.009), (0.064, 0.056, 0.004),
                   mix(SOLAR, SOLAR_LINE, 0.12 * ((i + j) % 2)), mat=M_SOLAR, mtx=tilt)
    mb.box((0, -0.07, 1.25), (0.03, 0.12, 0.03), STEEL, mat=M_METAL)
    # data logger enclosure + antenna
    mb.box((0, -0.1, 0.86), (0.22, 0.12, 0.28), WHITE, mat=M_WHITE)
    mb.box((0, -0.162, 0.86), (0.18, 0.006, 0.22), OFF, mat=M_WHITE)
    mb.box((0.06, -0.167, 0.93), (0.04, 0.004, 0.02), hexc("#3cb46e"), mat=M_ACCENT)
    mb.cyl((0.08, -0.1, 1.0), 0.006, 0.004, 0.22, hexc("#2b2b2b"), seg=4, mat=M_METAL)
    # tipping-bucket rain gauge beside the mast
    mb.cyl((0.24, 0.16, 0.05), 0.012, 0.012, 0.4, STEEL_D, seg=5, mat=M_METAL)
    mb.cyl((0.24, 0.16, 0.45), 0.07, 0.075, 0.16, WHITE, seg=12, mat=M_WHITE)
    mb.cyl((0.24, 0.16, 0.61), 0.075, 0.075, 0.012, STEEL, seg=12, mat=M_METAL)
    mats = [L.material("WS_Metal", rough=0.38, metal=0.6), L.material("WS_White", rough=0.55),
            L.material("WS_Solar", rough=0.18, metal=0.2), L.material("WS_Accent", rough=0.5)]
    return mb, mats


WOOD_D, WOOD, WOOD_L, BOARD, INK = hexc("#5b4231"), hexc("#7e5d40"), hexc("#a27c55"), hexc("#e6d4ae"), hexc("#5d4a36")


def wooden_sign():
    mb = L.MeshBuilder()
    M_DARK, M_LIGHT, M_FACE = range(3)
    for sx in (-1, 1):
        mb.box((sx * 0.24, 0, 0.47), (0.075, 0.075, 0.94), WOOD_D, mat=M_DARK)
        mb.box((sx * 0.24, 0, 0.03), (0.11, 0.11, 0.06), mix(WOOD_D, hexc("#3a2b20"), 0.4), mat=M_DARK)
    mb.box((0, 0.012, 0.76), (0.6, 0.045, 0.42), WOOD, mat=M_LIGHT)                 # frame
    mb.box((0, -0.012, 0.76), (0.52, 0.006, 0.34), BOARD, mat=M_FACE)              # board face (south)
    for k, wdt in enumerate((0.36, 0.42, 0.3, 0.38)):
        mb.box((-0.02 + (0.42 - wdt) * -0.5 + 0.0, -0.0155, 0.86 - k * 0.07), (wdt, 0.002, 0.018), INK, mat=M_FACE)
    mb.box((0.18, -0.0155, 0.645), (0.07, 0.002, 0.07), hexc("#6f9447"), mat=M_FACE)   # leaf badge
    mb.box((0, 0.012, 0.53), (0.56, 0.05, 0.04), WOOD_D, mat=M_DARK)                # lower rail
    for s in (-1, 1):                                                               # little gable roof
        mtx = Matrix.Translation((0, s * 0.075, 1.0)) @ Matrix.Rotation(-s * math.radians(28), 4, "X")
        mb.box((0, 0, 0), (0.74, 0.17, 0.025), WOOD_D, mat=M_DARK, mtx=mtx)
    mb.box((0, 0.0, 1.04), (0.76, 0.03, 0.03), WOOD, mat=M_LIGHT)
    mb.box((0, 0.012, 0.975), (0.6, 0.06, 0.03), WOOD_L, mat=M_LIGHT)
    # turn 180 deg so the painted face is on +Y (north in Blender), like the original sign
    mb.v = [[-x, -y, z] for x, y, z in mb.v]
    mats = [L.material("SignWoodDark", rough=0.85), L.material("SignWoodLight", rough=0.8),
            L.material("SignBoardFace", rough=0.9)]
    return mb, mats


for name, fn in (("weather_station", weather_station), ("wooden_sign", wooden_sign)):
    mb, mats = fn()
    old = bpy.data.objects.get(name)
    loc = old.location.copy() if old else Vector((0, 0, 0))
    old_mesh = old.data if old else None
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    obj = mb.build(name, mats, COL)
    if old_mesh is not None:
        for o in bpy.data.objects:
            if o.type == "MESH" and o.data == old_mesh:
                o.data = obj.data
    print(f"[props] {name} tris={mb.tris}")
    L.export_glb(obj, os.path.join(L.MODELS, "props", f"{name}.glb"))
    obj.location = loc
if SAVE:
    bpy.ops.wm.save_mainfile(compress=True)
    print("[props] saved .blend")
