"""Build 8.8m x 8.8m modular plot tiles for:
  1. plot_solar_greenhouse.glb  (中国日光温室: 蓄热北墙 + 半拱钢架 + 卷帘保温被 + 南坡PO膜)
  2. plot_glass_greenhouse.glb  (Venlo 玻璃连栋温室: 三连跨人字屋顶 + 铝合金玻璃幕墙 + 顶开窗桁架)

Matches build_farmland.py socket contract:
  - Footprint [-4.4, +4.4] x [-4.4, +4.4], soil top at z ~ 0.0, ridges top at z ~ 0.035
  - Transparent glazing child named 'Greenhouse_Film' so ModularPlot.tsx automatically
    handles close-up opacity lowering!

Run:
  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_greenhouses.py
"""
import math
import os
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Vector, noise  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix, MeshBuilder  # noqa: E402

COL = L.collection("greenhouses_build")
COL_COLS = np.linspace(-3.6667, 3.6667, 6)


def add_soil_and_ridges(mb, mat_soil=0, mat_ridge=1):
    """Standard 8.8m x 8.8m humus soil tile + 6 raised planting ridges."""
    humus = hexc("#4a3d2d")
    loam_top = hexc("#8a704c")
    loam_side = hexc("#6a5539")
    # Subsoil block
    mb.box((0, 0, -0.115), (8.8, 8.8, 0.21), hexc("#3f3427"), mat=mat_soil)
    # Top soil grid
    xs = np.linspace(-4.4, 4.4, 11)
    ys = np.linspace(-4.4, 4.4, 11)
    v, c = [], []
    for y in ys:
        for x in xs:
            z = -0.01 + 0.004 * noise.noise(Vector((x * 1.4, y * 1.4, 3.1)))
            v.append((x, y, z))
            c.append(mix(humus, hexc("#5a4a36"), 0.5 + 0.6 * noise.noise(Vector((x * 1.5, y * 1.5, 8.2)))))
    f = []
    n = len(xs)
    for j in range(len(ys) - 1):
        for i in range(n - 1):
            a = j * n + i
            f.append([a, a + 1, a + n + 1, a + n])
    mb.add(v, f, c, mat=mat_soil, smooth=True)
    # 6 raised ridges
    for xc in COL_COLS:
        mb.box((xc, 0.0, 0.015), (0.46, 7.6, 0.045), loam_top, mat=mat_ridge)
        mb.box((xc, 0.0, 0.039), (0.025, 7.55, 0.008), hexc("#1d1f20"), mat=mat_soil)  # drip tape


def rod(mb, p0, p1, r, col, mat, seg=5):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    if d.length < 1e-5:
        return
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r, r, d.length, col, seg=seg, caps=True, top_color=col,
           mtx=Matrix.Translation(p0) @ rot)


# ================================================================ 1. SOLAR GREENHOUSE (日光温室)
def build_solar_greenhouse():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_WALL, M_STEEL, M_QUILT = 0, 1, 2, 3, 4
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)

    # Colors
    wall_c = hexc("#8b8378")      # 砖混/蓄热北墙
    wall_cap = hexc("#b5ada0")    # 墙顶压顶
    back_roof = hexc("#5c636a")   # 后坡保温屋面
    steel_c = hexc("#bcc4cc")     # 镀锌椭圆钢管
    quilt_c = hexc("#c98a3c")     # 卷起的保温被（暖橙棕）
    quilt_band = hexc("#3c4650")  # 保温被绑带

    # 1) Thick thermal-mass North Wall (at y = +4.1, height 2.35m)
    mb.box((0.0, 4.10, 1.18), (8.45, 0.42, 2.36), wall_c, mat=M_WALL)
    mb.box((0.0, 4.10, 2.40), (8.55, 0.48, 0.08), wall_cap, mat=M_WALL)
    # Buttress pilasters along north wall
    for x in (-3.6, -1.2, 1.2, 3.6):
        mb.box((x, 4.32, 1.15), (0.28, 0.16, 2.30), wall_cap, mat=M_WALL)

    # 2) Insulated Rear Slope Roof (from y=4.15, z=2.42 up to ridge y=2.65, z=3.15)
    rear_v = [
        (-4.22, 4.18, 2.42), (4.22, 4.18, 2.42),
        (4.22, 2.65, 3.16), (-4.22, 2.65, 3.16),
        (-4.22, 4.18, 2.30), (4.22, 4.18, 2.30),
        (4.22, 2.65, 3.04), (-4.22, 2.65, 3.04),
    ]
    rear_f = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 3, 7, 4], [1, 5, 6, 2], [3, 2, 6, 7], [0, 4, 5, 1]]
    mb.add(rear_v, rear_f, back_roof, mat=M_WALL, smooth=False)

    # 3) East & West Gable Half-Walls (low brick skirt + rear gable)
    for sx in (-4.18, 4.18):
        mb.box((sx, 3.35, 1.35), (0.18, 1.55, 2.70), wall_c, mat=M_WALL)
        mb.box((sx, -0.65, 0.30), (0.16, 6.95, 0.60), wall_c, mat=M_WALL)
    # South front footing curb
    mb.box((0.0, -4.18, 0.16), (8.45, 0.18, 0.32), wall_cap, mat=M_WALL)

    # 3b) East-side Buffer Workroom / Ear Room (日光温室东侧耳房操作间，位于 8.8m 槽位内侧不越界)
    room_wall = hexc("#9c9488")
    room_roof = hexc("#4a5868")
    door_blue = hexc("#355c7d")
    win_glass = hexc("#7eb6d8")
    # Ear room box tucked at NE corner (x: 2.95..4.32, y: 1.95..4.15, height 2.35m)
    mb.box((3.64, 3.05, 1.18), (1.36, 2.20, 2.36), room_wall, mat=M_WALL)
    # Sloped color-steel roof cap overhanging slightly
    mb.box((3.64, 3.05, 2.42), (1.48, 2.32, 0.12), room_roof, mat=M_STEEL)
    # Exterior insulated steel entry door on south face of workroom (facing inside/walkway)
    mb.box((3.64, 1.94, 0.98), (0.76, 0.06, 1.88), door_blue, mat=M_STEEL)
    mb.box((3.92, 1.90, 0.98), (0.06, 0.06, 0.18), hexc("#e0e6ec"), mat=M_STEEL)  # door handle
    # Small side window + electrical roller control box on east facade
    mb.box((4.33, 3.25, 1.38), (0.05, 0.72, 0.56), win_glass, mat=M_STEEL)
    mb.box((4.34, 2.35, 1.20), (0.10, 0.36, 0.46), hexc("#d4dce2"), mat=M_STEEL)  # control box
    mb.box((4.39, 2.35, 1.28), (0.02, 0.08, 0.08), hexc("#e53935"), mat=M_QUILT)  # indicator light

    # 4) Rolled-up Thermal Quilt Blanket resting at top ridge (signature Chinese solar greenhouse detail!)
    mb.cyl((0, 0, 0), 0.20, 0.20, 8.35, quilt_c, seg=10, caps=True, top_color=quilt_c,
           mat=M_QUILT, mtx=Matrix.Translation((-4.175, 2.55, 3.32)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))
    for xb in (-3.2, -1.6, 0.0, 1.6, 3.2):
        mb.cyl((0, 0, 0), 0.215, 0.215, 0.08, quilt_band, seg=10, caps=False, top_color=quilt_band,
               mat=M_STEEL, mtx=Matrix.Translation((xb - 0.04, 2.55, 3.32)) @ Matrix.Rotation(math.pi / 2, 4, "Y"))

    # 5) Parabolic Steel Arches spanning from Ridge (y=2.65, z=3.12) down to South Foot (y=-4.18, z=0.30)
    def arch_yz(t):
        # t in [0, 1]: 0 = ridge (2.65, 3.12), 1 = south foot (-4.18, 0.30)
        y = 2.65 - 6.83 * t
        z = 0.30 + 2.82 * math.pow(max(0.0, 1.0 - t * t), 0.68)
        return y, z

    xs_arch = np.linspace(-4.15, 4.15, 7)
    ts_arch = np.linspace(0.0, 1.0, 13)
    for xa in xs_arch:
        pts = [(xa, *arch_yz(t)) for t in ts_arch]
        for p0, p1 in zip(pts[:-1], pts[1:]):
            rod(mb, p0, p1, 0.032, steel_c, M_STEEL, seg=5)
        # Inner truss support post near rear
        rod(mb, (xa, 2.65, 0.0), (xa, 2.65, 3.08), 0.035, steel_c, M_STEEL, seg=5)

    # Longitudinal purlins
    for t in (0.0, 0.25, 0.5, 0.75, 1.0):
        y, z = arch_yz(t)
        rod(mb, (-4.15, y, z), (4.15, y, z), 0.022, steel_c, M_STEEL, seg=5)

    mats_base = [
        L.material("SG_Soil", rough=0.96),
        L.material("SG_Ridge", rough=0.94),
        L.material("SG_Wall", rough=0.88),
        L.material("SG_Steel", rough=0.40, metal=0.65),
        L.material("SG_Quilt", rough=0.85),
    ]
    base_obj = mb.build("SolarGH_Base", mats_base, COL)

    # 6) Transparent South PO Film Glazing (named Greenhouse_Film for ModularPlot close-up opacity)
    fb = MeshBuilder()
    xs_f = np.linspace(-4.16, 4.16, 9)
    ts_f = np.linspace(0.0, 1.0, 15)
    fv = []
    for x in xs_f:
        for t in ts_f:
            y, z = arch_yz(t)
            fv.append((x, y, z + 0.025))
    ff = []
    nt = len(ts_f)
    for j in range(len(xs_f) - 1):
        for i in range(nt - 1):
            a = j * nt + i
            ff.append([a, a + 1, a + nt + 1, a + nt])
    film_mat = bpy.data.materials.get("Plot_GH_ClearFilm") or L.material("Plot_GH_ClearFilm", vcol=False)
    fb.add(np.array(fv), ff, (1, 1, 1, 1), mat=0, smooth=True)
    film_obj = fb.build("Greenhouse_Film", [film_mat], COL)

    root = bpy.data.objects.new("plot_solar_greenhouse", None)
    COL.objects.link(root)
    for ch in (base_obj, film_obj):
        ch.parent = root
    out_path = os.path.join(L.MODELS, "terrain", "plots", "plot_solar_greenhouse.glb")
    L.export_glb(root, out_path)
    print(f"[solar_greenhouse] base tris={mb.tris} film tris={fb.tris}")
    return root


# ================================================================ 2. GLASS GREENHOUSE (玻璃连栋温室 Venlo)
def build_glass_greenhouse():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_CONC, M_STEEL = 0, 1, 2, 3
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)

    conc_c = hexc("#b8bec4")
    steel_c = hexc("#d2dae2")
    gutter_c = hexc("#9aa6b2")

    # Concrete perimeter foundation dwarf wall (0.36m high)
    mb.box((0.0, 4.20, 0.18), (8.50, 0.16, 0.36), conc_c, mat=M_CONC)
    mb.box((0.0, -4.20, 0.18), (8.50, 0.16, 0.36), conc_c, mat=M_CONC)
    mb.box((-4.20, 0.0, 0.18), (0.16, 8.50, 0.36), conc_c, mat=M_CONC)
    mb.box((4.20, 0.0, 0.18), (0.16, 8.50, 0.36), conc_c, mat=M_CONC)

    # Venlo 3-Span pitched glass roof: spans along X in [-4.2, -1.4], [-1.4, +1.4], [+1.4, +4.2]
    eave_z = 2.35
    ridge_z = 3.18
    span_edges = [-4.2, -1.4, 1.4, 4.2]
    span_peaks = [-2.8, 0.0, 2.8]
    ys_bay = [-4.2, -2.1, 0.0, 2.1, 4.2]

    # Columns at span edges x bay lines
    for x in span_edges:
        for y in ys_bay:
            if abs(x) < 4.1 and abs(y) < 4.1:
                # Interior columns only at y = -4.2, 0, +4.2 to keep open interior
                if abs(y) > 0.5:
                    continue
            rod(mb, (x, y, 0.0), (x, y, eave_z), 0.045, steel_c, M_STEEL, seg=6)
        # Galvanised gutter beam along Y
        mb.box((x, 0.0, eave_z), (0.12, 8.48, 0.09), gutter_c, mat=M_STEEL)

    # Perimeter eave beams & mid-transoms
    for y in (-4.2, 4.2):
        rod(mb, (-4.2, y, eave_z), (4.2, y, eave_z), 0.04, steel_c, M_STEEL, seg=5)
        rod(mb, (-4.2, y, 1.30), (4.2, y, 1.30), 0.025, steel_c, M_STEEL, seg=5)
    for x in (-4.2, 4.2):
        rod(mb, (x, -4.2, 1.30), (x, 4.2, 1.30), 0.025, steel_c, M_STEEL, seg=5)

    # Roof trusses, ridges & roof vent frames across 3 Venlo spans
    for i, pk in enumerate(span_peaks):
        xL, xR = span_edges[i], span_edges[i + 1]
        # Ridge purlin
        rod(mb, (pk, -4.2, ridge_z), (pk, 4.2, ridge_z), 0.032, steel_c, M_STEEL, seg=5)
        for y in ys_bay:
            # Pitched rafters
            rod(mb, (xL, y, eave_z), (pk, y, ridge_z), 0.028, steel_c, M_STEEL, seg=5)
            rod(mb, (xR, y, eave_z), (pk, y, ridge_z), 0.028, steel_c, M_STEEL, seg=5)
            # Horizontal truss tie beam
            rod(mb, (xL, y, eave_z), (xR, y, eave_z), 0.022, steel_c, M_STEEL, seg=5)
        # Openable roof vent sash tilted slightly open on middle bay (signature Venlo ventilation!)
        rod(mb, (pk + 0.05, -1.0, ridge_z + 0.02), (pk + 0.65, -1.0, ridge_z - 0.18), 0.02, hexc("#5ca8d8"), M_STEEL, seg=4)
        rod(mb, (pk + 0.05, 1.0, ridge_z + 0.02), (pk + 0.65, 1.0, ridge_z - 0.18), 0.02, hexc("#5ca8d8"), M_STEEL, seg=4)
        rod(mb, (pk + 0.65, -1.0, ridge_z - 0.18), (pk + 0.65, 1.0, ridge_z - 0.18), 0.02, hexc("#5ca8d8"), M_STEEL, seg=4)

    # 4) Evaporative Cooling Wet Pad System on North Wall (北侧端墙蜂窝湿帘降温系统)
    pad_frame = hexc("#a8b4c0")
    pad_core = hexc("#a9783e")
    pad_rib = hexc("#875c2b")
    pipe_blue = hexc("#2b6ca3")
    # 3 wet pad banks spanning across the 3 Venlo spans (y = +4.23, z = 0.52..1.98)
    for pk in span_peaks:
        # Outer aluminum water trough frame (top & bottom + sides)
        mb.box((pk, 4.24, 1.98), (2.42, 0.16, 0.09), pad_frame, mat=M_STEEL)  # top distribution trough
        mb.box((pk, 4.24, 0.52), (2.42, 0.18, 0.10), pad_frame, mat=M_STEEL)  # bottom return gutter
        mb.box((pk - 1.18, 4.24, 1.25), (0.08, 0.15, 1.44), pad_frame, mat=M_STEEL)
        mb.box((pk + 1.18, 4.24, 1.25), (0.08, 0.15, 1.44), pad_frame, mat=M_STEEL)
        # Corrugated cellulose honeycomb wet pad core
        mb.box((pk, 4.24, 1.25), (2.28, 0.11, 1.36), pad_core, mat=M_CONC)
        # Vertical louver/corrugation ribs for crisp visual recognition
        for rx in np.linspace(pk - 1.02, pk + 1.02, 9):
            mb.box((rx, 4.30, 1.25), (0.03, 0.03, 1.34), pad_rib, mat=M_CONC)
    # Supply water header pipe + circulation pump box at NW corner
    rod(mb, (-4.10, 4.32, 2.06), (4.10, 4.32, 2.06), 0.028, pipe_blue, M_STEEL, seg=6)
    mb.box((-4.05, 4.35, 0.30), (0.36, 0.32, 0.42), pipe_blue, mat=M_STEEL)

    # 5) 3 Negative-Pressure Exhaust Fans on South Wall (南侧端墙 3 台大型负压轴流风机，每跨 1 台)
    fan_housing = hexc("#b6c0ca")
    fan_dark = hexc("#263038")
    blade_c = hexc("#d8e0e8")
    for pk in span_peaks:
        # Square galvanized fan box mounted on south wall (y = -4.24, z = 1.22)
        mb.box((pk, -4.26, 1.22), (1.12, 0.24, 1.12), fan_housing, mat=M_STEEL)
        # Dark interior air tunnel recess
        mb.box((pk, -4.27, 1.22), (0.94, 0.26, 0.94), fan_dark, mat=M_STEEL)
        # Circular fan shroud ring + central hub
        mb.cyl((0, 0, 0), 0.14, 0.14, 0.18, blade_c, seg=10, caps=True, top_color=blade_c,
               mat=M_STEEL, mtx=Matrix.Translation((pk, -4.22, 1.22)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
        # 6 axial fan blades radiating from hub
        for b in range(6):
            ang = b * math.pi / 3 + 0.2
            m_blade = (
                Matrix.Translation((pk, -4.30, 1.22))
                @ Matrix.Rotation(ang, 4, "Y")
                @ Matrix.Translation((0.26, 0.0, 0.0))
                @ Matrix.Rotation(0.35, 4, "X")
            )
            mb.box((0, 0, 0), (0.38, 0.02, 0.14), blade_c, mat=M_STEEL, mtx=m_blade)
        # Protective shutter louver bars across outside face
        for lz in np.linspace(0.80, 1.64, 6):
            mb.box((pk, -4.40, lz), (0.98, 0.02, 0.03), fan_housing, mat=M_STEEL)

    mats_base = [
        L.material("GG_Soil", rough=0.96),
        L.material("GG_Ridge", rough=0.94),
        L.material("GG_Conc", rough=0.88),
        L.material("GG_Steel", rough=0.32, metal=0.72),
    ]
    base_obj = mb.build("GlassGH_Base", mats_base, COL)

    # Clear Glass Roof & Curtain Walls (named Greenhouse_Film so ModularPlot handles transparency!)
    fb = MeshBuilder()
    # 3-span roof glass panels
    for i, pk in enumerate(span_peaks):
        xL, xR = span_edges[i], span_edges[i + 1]
        # Left roof slope
        fb.add([(xL, -4.2, eave_z), (pk, -4.2, ridge_z), (pk, 4.2, ridge_z), (xL, 4.2, eave_z)],
               [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)
        # Right roof slope
        fb.add([(pk, -4.2, ridge_z), (xR, -4.2, eave_z), (xR, 4.2, eave_z), (pk, 4.2, ridge_z)],
               [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)
        # North & South gable triangles
        fb.add([(xL, -4.2, eave_z), (xR, -4.2, eave_z), (pk, -4.2, ridge_z)], [[0, 1, 2]], (1, 1, 1, 1), mat=0, smooth=False)
        fb.add([(xR, 4.2, eave_z), (xL, 4.2, eave_z), (pk, 4.2, ridge_z)], [[0, 1, 2]], (1, 1, 1, 1), mat=0, smooth=False)
    # 4 vertical curtain glass walls (from z=0.36 to eave_z=2.35)
    fb.add([(-4.2, -4.2, 0.36), (4.2, -4.2, 0.36), (4.2, -4.2, eave_z), (-4.2, -4.2, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)
    fb.add([(4.2, 4.2, 0.36), (-4.2, 4.2, 0.36), (-4.2, 4.2, eave_z), (4.2, 4.2, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)
    fb.add([(-4.2, 4.2, 0.36), (-4.2, -4.2, 0.36), (-4.2, -4.2, eave_z), (-4.2, 4.2, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)
    fb.add([(4.2, -4.2, 0.36), (4.2, 4.2, 0.36), (4.2, 4.2, eave_z), (4.2, -4.2, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)

    glass_mat = L.material("Plot_GlassGH_Glazing", base=(0.78, 0.92, 0.98, 1.0), rough=0.08, vcol=False, double_sided=True)
    film_obj = fb.build("Greenhouse_Film", [glass_mat], COL)

    root = bpy.data.objects.new("plot_glass_greenhouse", None)
    COL.objects.link(root)
    for ch in (base_obj, film_obj):
        ch.parent = root
    out_path = os.path.join(L.MODELS, "terrain", "plots", "plot_glass_greenhouse.glb")
    L.export_glb(root, out_path)
    print(f"[glass_greenhouse] base tris={mb.tris} film tris={fb.tris}")
    return root


build_solar_greenhouse()
build_glass_greenhouse()
print("[greenhouses] done: plot_solar_greenhouse.glb & plot_glass_greenhouse.glb")
