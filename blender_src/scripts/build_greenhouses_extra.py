"""Build 6 modular 8.8m x 8.8m greenhouse plot GLBs matching the newly created teardowns:
  1. plot_greenhouse.glb                 (塑料大棚/拱棚 — 替换升级原小拱棚，对齐 plastic-arch-greenhouse-teardown)
  2. plot_multispan_film_greenhouse.glb  (连栋薄膜温室 — 三连跨圆拱膜 + 天沟 + 卷膜侧窗)
  3. plot_pc_sheet_greenhouse.glb        (PC阳光板温室 — 双跨人字中空阳光板 + 铝合金框)
  4. plot_sawtooth_greenhouse.glb        (锯齿形温室 — 三连跨不对称锯齿屋面 + 顶部防虫网通风口)
  5. plot_photovoltaic_greenhouse.glb    (光伏农光互补温室 — 南坡深蓝光伏组件阵列 + 采光带 + 逆变箱)
  6. plot_geodesic_dome_greenhouse.glb   (测地线球形穹顶温室 — 三角网格球壳 + 南侧弧形入口)

Run:
  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_greenhouses_extra.py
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

COL = L.collection("greenhouses_extra_build")
COL_COLS = np.linspace(-3.6667, 3.6667, 6)


def add_soil_and_ridges(mb, mat_soil=0, mat_ridge=1, circular=False):
    humus = hexc("#4a3d2d")
    loam_top = hexc("#8a704c")
    mb.box((0, 0, -0.115), (8.8, 8.8, 0.21), hexc("#3f3427"), mat=mat_soil)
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
    for xc in COL_COLS:
        if circular:
            max_y = math.sqrt(max(0.0, 3.55 * 3.55 - xc * xc))
            if max_y < 0.8:
                continue
            mb.box((xc, 0.0, 0.015), (0.44, max_y * 1.85, 0.045), loam_top, mat=mat_ridge)
        else:
            mb.box((xc, 0.0, 0.015), (0.46, 7.6, 0.045), loam_top, mat=mat_ridge)
            mb.box((xc, 0.0, 0.039), (0.025, 7.55, 0.008), hexc("#1d1f20"), mat=mat_soil)


def rod(mb, p0, p1, r, col, mat, seg=5):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    if d.length < 1e-5:
        return
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r, r, d.length, col, seg=seg, caps=True, top_color=col,
           mtx=Matrix.Translation(p0) @ rot)


def export_gh(root_name, objs, filename):
    old = bpy.data.objects.get(root_name)
    if old:
        for ch in list(old.children):
            bpy.data.objects.remove(ch, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
    root = bpy.data.objects.new(root_name, None)
    COL.objects.link(root)
    for o in objs:
        o.parent = root
    L.export_glb(root, os.path.join(L.MODELS, "terrain", "plots", filename))


# ================================================================ 1. PLASTIC ARCH GREENHOUSE (塑料大棚 - 覆盖升级 plot_greenhouse.glb)
def build_plastic_arch():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_STEEL, M_SKIRT = 0, 1, 2, 3
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)
    steel_c = hexc("#cbd5e1")
    skirt_c = hexc("#64748b")
    roller_c = hexc("#2563eb")

    # 7 full-height galvanized arch hoops (span x in [-4.15, 4.15], height 2.85m)
    def arch_xz(t):
        ang = math.pi * t
        return 4.15 * math.cos(ang), 0.72 + 2.13 * math.sin(ang)

    ys_hoop = np.linspace(-4.15, 4.15, 7)
    ts = np.linspace(0.0, 1.0, 17)
    for yh in ys_hoop:
        rod(mb, (-4.15, yh, 0.0), (-4.15, yh, 0.72), 0.03, steel_c, M_STEEL)
        rod(mb, (4.15, yh, 0.0), (4.15, yh, 0.72), 0.03, steel_c, M_STEEL)
        pts = [(arch_xz(t)[0], yh, arch_xz(t)[1]) for t in ts]
        for p0, p1 in zip(pts[:-1], pts[1:]):
            rod(mb, p0, p1, 0.028, steel_c, M_STEEL)

    # Longitudinal purlins + side roll-up ventilation shafts (卷膜通风轴)
    for t in (0.0, 0.25, 0.5, 0.75, 1.0):
        x, z = arch_xz(t)
        rod(mb, (x, -4.15, z), (x, 4.15, z), 0.022, steel_c, M_STEEL)
    for sx in (-4.18, 4.18):
        mb.box((sx, 0.0, 0.34), (0.05, 8.35, 0.68), skirt_c, mat=M_SKIRT)
        rod(mb, (sx, -4.20, 0.92), (sx, 4.20, 0.92), 0.028, roller_c, M_STEEL)

    # South entry frame door
    for dx in (-0.65, 0.65):
        rod(mb, (dx, -4.15, 0.0), (dx, -4.15, 1.95), 0.032, steel_c, M_STEEL)
    rod(mb, (-0.65, -4.15, 1.95), (0.65, -4.15, 1.95), 0.032, steel_c, M_STEEL)

    base_obj = mb.build("PlasticArch_Base", [
        L.material("PA_Soil", rough=0.96), L.material("PA_Ridge", rough=0.94),
        L.material("PA_Steel", rough=0.35, metal=0.7), L.material("PA_Skirt", rough=0.78),
    ], COL)

    fb = MeshBuilder()
    fv = []
    ys_f = np.linspace(-4.16, 4.16, 9)
    prof = [(4.16, 0.72)] + [arch_xz(t) for t in ts] + [(-4.16, 0.72)]
    for y in ys_f:
        for x, z in prof:
            fv.append((x, y, z + 0.02))
    ff = []
    k = len(prof)
    for j in range(len(ys_f) - 1):
        for i in range(k - 1):
            a = j * k + i
            ff.append([a, a + 1, a + k + 1, a + k])
    film_mat = L.material("PA_ClearFilm", base=(0.90, 0.96, 1.0, 1.0), rough=0.18, vcol=False, double_sided=True)
    fb.add(np.array(fv), ff, (1, 1, 1, 1), mat=0, smooth=True)
    film_obj = fb.build("Greenhouse_Film", [film_mat], COL)
    export_gh("plot_greenhouse_new", [base_obj, film_obj], "plot_greenhouse.glb")
    print(f"[plastic_arch] base tris={mb.tris} film tris={fb.tris}")


# ================================================================ 2. MULTISPAN FILM GREENHOUSE (连栋薄膜温室)
def build_multispan_film():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_STEEL, M_GUTTER = 0, 1, 2, 3
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)
    steel_c = hexc("#cbd5e1")
    gutter_c = hexc("#94a3b8")
    eave_z = 2.25
    span_edges = [-4.2, -1.4, 1.4, 4.2]
    ys_bay = [-4.2, -2.1, 0.0, 2.1, 4.2]

    for x in span_edges:
        for y in ys_bay:
            if abs(x) < 4.1 and abs(y) > 0.5 and abs(y) < 4.1:
                continue
            rod(mb, (x, y, 0.0), (x, y, eave_z), 0.042, steel_c, M_STEEL)
        mb.box((x, 0.0, eave_z), (0.13, 8.48, 0.09), gutter_c, mat=M_GUTTER)

    ts = np.linspace(0.0, 1.0, 11)
    for i in range(3):
        xL, xR = span_edges[i], span_edges[i + 1]
        xc, rx = (xL + xR) / 2, (xR - xL) / 2
        for y in ys_bay:
            pts = [(xc + rx * math.cos(math.pi * t), y, eave_z + 0.92 * math.sin(math.pi * t)) for t in ts]
            for p0, p1 in zip(pts[:-1], pts[1:]):
                rod(mb, p0, p1, 0.025, steel_c, M_STEEL)
            rod(mb, (xL, y, eave_z), (xR, y, eave_z), 0.02, steel_c, M_STEEL)
        # Ridge purlin
        rod(mb, (xc, -4.2, eave_z + 0.92), (xc, 4.2, eave_z + 0.92), 0.024, steel_c, M_STEEL)

    base_obj = mb.build("MultiFilm_Base", [
        L.material("MF_Soil", rough=0.96), L.material("MF_Ridge", rough=0.94),
        L.material("MF_Steel", rough=0.35, metal=0.72), L.material("MF_Gutter", rough=0.42, metal=0.65),
    ], COL)

    fb = MeshBuilder()
    ys_f = [-4.2, 0.0, 4.2]
    for i in range(3):
        xL, xR = span_edges[i], span_edges[i + 1]
        xc, rx = (xL + xR) / 2, (xR - xL) / 2
        fv = []
        for y in ys_f:
            for t in ts:
                fv.append((xc + rx * math.cos(math.pi * t), y, eave_z + 0.94 * math.sin(math.pi * t)))
        ff = []
        k = len(ts)
        for j in range(len(ys_f) - 1):
            for m in range(k - 1):
                a = j * k + m
                ff.append([a, a + 1, a + k + 1, a + k])
        fb.add(np.array(fv), ff, (1, 1, 1, 1), mat=0, smooth=True)
    # 4 translucent film walls
    for p in [
        [(-4.2, -4.2, 0.25), (4.2, -4.2, 0.25), (4.2, -4.2, eave_z), (-4.2, -4.2, eave_z)],
        [(4.2, 4.2, 0.25), (-4.2, 4.2, 0.25), (-4.2, 4.2, eave_z), (4.2, 4.2, eave_z)],
        [(-4.2, 4.2, 0.25), (-4.2, -4.2, 0.25), (-4.2, -4.2, eave_z), (-4.2, 4.2, eave_z)],
        [(4.2, -4.2, 0.25), (4.2, 4.2, 0.25), (4.2, 4.2, eave_z), (4.2, -4.2, eave_z)],
    ]:
        fb.add(p, [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0, smooth=False)

    film_mat = L.material("MF_Film", base=(0.90, 0.97, 0.98, 1.0), rough=0.22, vcol=False, double_sided=True)
    film_obj = fb.build("Greenhouse_Film", [film_mat], COL)
    export_gh("plot_multispan_film_greenhouse", [base_obj, film_obj], "plot_multispan_film_greenhouse.glb")
    print(f"[multispan_film] base tris={mb.tris} film tris={fb.tris}")


# ================================================================ 3. PC SHEET GREENHOUSE (PC阳光板温室)
def build_pc_sheet():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_CONC, M_ALU = 0, 1, 2, 3
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)
    conc_c = hexc("#aeb6bf")
    alu_c = hexc("#d8e0e8")
    eave_z, ridge_z = 2.35, 3.35
    span_edges = [-4.2, 0.0, 4.2]
    span_peaks = [-2.1, 2.1]
    ys_bay = [-4.2, -2.1, 0.0, 2.1, 4.2]

    # Dwarf concrete wall
    for pos, sz in [((0, 4.2, 0.18), (8.5, 0.16, 0.36)), ((0, -4.2, 0.18), (8.5, 0.16, 0.36)),
                    ((-4.2, 0, 0.18), (0.16, 8.5, 0.36)), ((4.2, 0, 0.18), (0.16, 8.5, 0.36))]:
        mb.box(pos, sz, conc_c, mat=M_CONC)

    for x in span_edges:
        for y in ys_bay:
            if abs(x) < 0.1 and abs(y) > 0.5 and abs(y) < 4.1:
                continue
            rod(mb, (x, y, 0.0), (x, y, eave_z), 0.048, alu_c, M_ALU)
        mb.box((x, 0.0, eave_z), (0.14, 8.48, 0.10), alu_c, mat=M_ALU)

    for i, pk in enumerate(span_peaks):
        xL, xR = span_edges[i], span_edges[i + 1]
        rod(mb, (pk, -4.2, ridge_z), (pk, 4.2, ridge_z), 0.036, alu_c, M_ALU)
        for y in ys_bay:
            rod(mb, (xL, y, eave_z), (pk, y, ridge_z), 0.032, alu_c, M_ALU)
            rod(mb, (xR, y, eave_z), (pk, y, ridge_z), 0.032, alu_c, M_ALU)
            rod(mb, (xL, y, eave_z), (xR, y, eave_z), 0.026, alu_c, M_ALU)
        # Signature horizontal PC-sheet mullion ribs
        for fz in (0.95, 1.65):
            rod(mb, (xL, -4.2, fz), (xR, -4.2, fz), 0.022, alu_c, M_ALU)
            rod(mb, (xL, 4.2, fz), (xR, 4.2, fz), 0.022, alu_c, M_ALU)

    base_obj = mb.build("PCSheet_Base", [
        L.material("PC_Soil", rough=0.96), L.material("PC_Ridge", rough=0.94),
        L.material("PC_Conc", rough=0.88), L.material("PC_Alu", rough=0.30, metal=0.78),
    ], COL)

    fb = MeshBuilder()
    for i, pk in enumerate(span_peaks):
        xL, xR = span_edges[i], span_edges[i + 1]
        fb.add([(xL, -4.2, eave_z), (pk, -4.2, ridge_z), (pk, 4.2, ridge_z), (xL, 4.2, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)
        fb.add([(pk, -4.2, ridge_z), (xR, -4.2, eave_z), (xR, 4.2, eave_z), (pk, 4.2, ridge_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)
        fb.add([(xL, -4.2, eave_z), (xR, -4.2, eave_z), (pk, -4.2, ridge_z)], [[0, 1, 2]], (1, 1, 1, 1), mat=0)
        fb.add([(xR, 4.2, eave_z), (xL, 4.2, eave_z), (pk, 4.2, ridge_z)], [[0, 1, 2]], (1, 1, 1, 1), mat=0)
    for p in [
        [(-4.2, -4.2, 0.36), (4.2, -4.2, 0.36), (4.2, -4.2, eave_z), (-4.2, -4.2, eave_z)],
        [(4.2, 4.2, 0.36), (-4.2, 4.2, 0.36), (-4.2, 4.2, eave_z), (4.2, 4.2, eave_z)],
        [(-4.2, 4.2, 0.36), (-4.2, -4.2, 0.36), (-4.2, -4.2, eave_z), (-4.2, 4.2, eave_z)],
        [(4.2, -4.2, 0.36), (4.2, 4.2, 0.36), (4.2, 4.2, eave_z), (4.2, -4.2, eave_z)],
    ]:
        fb.add(p, [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)

    # Frosted milky-cyan polycarbonate sheet appearance
    pc_mat = L.material("PC_Glazing", base=(0.86, 0.95, 0.96, 1.0), rough=0.35, vcol=False, double_sided=True)
    film_obj = fb.build("Greenhouse_Film", [pc_mat], COL)
    export_gh("plot_pc_sheet_greenhouse", [base_obj, film_obj], "plot_pc_sheet_greenhouse.glb")
    print(f"[pc_sheet] base tris={mb.tris} film tris={fb.tris}")


# ================================================================ 4. SAWTOOTH GREENHOUSE (锯齿形温室)
def build_sawtooth():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_STEEL, M_MESH = 0, 1, 2, 3
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)
    steel_c = hexc("#cbd5e1")
    vent_c = hexc("#38bdf8")
    eave_z, top_z = 2.25, 3.35
    span_edges = [-4.2, -1.4, 1.4, 4.2]
    ys_bay = [-4.2, -2.1, 0.0, 2.1, 4.2]

    for x in span_edges:
        for y in ys_bay:
            if abs(x) < 4.1 and abs(y) > 0.5 and abs(y) < 4.1:
                continue
            rod(mb, (x, y, 0.0), (x, y, eave_z), 0.042, steel_c, M_STEEL)
        mb.box((x, 0.0, eave_z), (0.12, 8.48, 0.09), steel_c, mat=M_STEEL)

    # Asymmetric sawtooth roof: slopes smoothly up from xL (eave_z) to xR (top_z), vertical insect-net vent at xR!
    for i in range(3):
        xL, xR = span_edges[i], span_edges[i + 1]
        rod(mb, (xR, -4.2, top_z), (xR, 4.2, top_z), 0.032, steel_c, M_STEEL)
        for y in ys_bay:
            # Curved sawtooth rafter
            pts = [(xL + (xR - xL) * t, y, eave_z + (top_z - eave_z) * math.pow(t, 0.72)) for t in np.linspace(0, 1, 7)]
            for p0, p1 in zip(pts[:-1], pts[1:]):
                rod(mb, p0, p1, 0.026, steel_c, M_STEEL)
            # Vertical vent post at high side
            rod(mb, (xR, y, eave_z), (xR, y, top_z), 0.028, vent_c, M_MESH)
            rod(mb, (xL, y, eave_z), (xR, y, eave_z), 0.022, steel_c, M_STEEL)
        # Vent louver strip along vertical sawtooth opening
        mb.box((xR, 0.0, (eave_z + top_z) / 2), (0.04, 8.35, 0.14), vent_c, mat=M_MESH)

    base_obj = mb.build("Sawtooth_Base", [
        L.material("ST_Soil", rough=0.96), L.material("ST_Ridge", rough=0.94),
        L.material("ST_Steel", rough=0.35, metal=0.72), L.material("ST_Vent", rough=0.55),
    ], COL)

    fb = MeshBuilder()
    for i in range(3):
        xL, xR = span_edges[i], span_edges[i + 1]
        fb.add([(xL, -4.2, eave_z), (xR, -4.2, top_z), (xR, 4.2, top_z), (xL, 4.2, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)
    for p in [
        [(-4.2, -4.2, 0.25), (4.2, -4.2, 0.25), (4.2, -4.2, eave_z), (-4.2, -4.2, eave_z)],
        [(4.2, 4.2, 0.25), (-4.2, 4.2, 0.25), (-4.2, 4.2, eave_z), (4.2, 4.2, eave_z)],
        [(-4.2, 4.2, 0.25), (-4.2, -4.2, 0.25), (-4.2, -4.2, eave_z), (-4.2, 4.2, eave_z)],
        [(4.2, -4.2, 0.25), (4.2, 4.2, 0.25), (4.2, 4.2, eave_z), (4.2, -4.2, eave_z)],
    ]:
        fb.add(p, [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)

    st_mat = L.material("ST_Film", base=(0.88, 0.96, 0.95, 1.0), rough=0.22, vcol=False, double_sided=True)
    film_obj = fb.build("Greenhouse_Film", [st_mat], COL)
    export_gh("plot_sawtooth_greenhouse", [base_obj, film_obj], "plot_sawtooth_greenhouse.glb")
    print(f"[sawtooth] base tris={mb.tris} film tris={fb.tris}")


# ================================================================ 5. PHOTOVOLTAIC GREENHOUSE (光伏农光互补温室)
def build_photovoltaic():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_STEEL, M_PV, M_INV = 0, 1, 2, 3, 4
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE)
    steel_c = hexc("#cbd5e1")
    pv_blue = hexc("#132b5e")
    pv_frame = hexc("#94a3b8")
    inv_c = hexc("#e2e8f0")
    eave_z, ridge_z = 2.35, 3.40
    ys_bay = [-4.2, -2.1, 0.0, 2.1, 4.2]

    # Columns & perimeter beams
    for x in (-4.2, 4.2):
        for y in ys_bay:
            rod(mb, (x, y, 0.0), (x, y, eave_z), 0.048, steel_c, M_STEEL)
        rod(mb, (x, -4.2, eave_z), (x, 4.2, eave_z), 0.042, steel_c, M_STEEL)
    # Two-span east-west pitched roof (south-facing slopes carry PV solar arrays!)
    for y0, y1 in ((-4.2, 0.0), (0.0, 4.2)):
        ym = (y0 + y1) / 2
        rod(mb, (-4.2, ym, ridge_z), (4.2, ym, ridge_z), 0.036, steel_c, M_STEEL)
        for x in (-4.2, -1.4, 1.4, 4.2):
            rod(mb, (x, y0, eave_z), (x, ym, ridge_z), 0.032, steel_c, M_STEEL)
            rod(mb, (x, y1, eave_z), (x, ym, ridge_z), 0.032, steel_c, M_STEEL)
        # Checkerboard / striped monocrystalline PV panels on south-facing slope (y0 -> ym)
        slope_ang = math.atan2(ridge_z - eave_z, ym - y0)
        slope_len = math.hypot(ridge_z - eave_z, ym - y0)
        for px in (-3.1, -1.05, 1.05, 3.1):
            m_pv = (
                Matrix.Translation((px, (y0 + ym) / 2, (eave_z + ridge_z) / 2 + 0.06))
                @ Matrix.Rotation(slope_ang, 4, "X")
            )
            mb.box((0, 0, 0), (1.72, slope_len * 0.84, 0.045), pv_frame, mat=M_STEEL, mtx=m_pv)
            mb.box((0, 0, 0.015), (1.62, slope_len * 0.78, 0.035), pv_blue, mat=M_PV, mtx=m_pv)

    # Solar inverter cabinet on east exterior wall
    mb.box((4.30, 0.0, 1.15), (0.22, 0.75, 0.95), inv_c, mat=M_INV)
    mb.box((4.42, 0.0, 1.32), (0.02, 0.32, 0.22), hexc("#0ea5e9"), mat=M_PV)

    base_obj = mb.build("PVGH_Base", [
        L.material("PV_Soil", rough=0.96), L.material("PV_Ridge", rough=0.94),
        L.material("PV_Steel", rough=0.35, metal=0.72),
        L.material("PV_Cells", rough=0.14, metal=0.55),
        L.material("PV_Inv", rough=0.45),
    ], COL)

    fb = MeshBuilder()
    for y0, y1 in ((-4.2, 0.0), (0.0, 4.2)):
        ym = (y0 + y1) / 2
        fb.add([(-4.2, y0, eave_z), (4.2, y0, eave_z), (4.2, ym, ridge_z), (-4.2, ym, ridge_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)
        fb.add([(-4.2, ym, ridge_z), (4.2, ym, ridge_z), (4.2, y1, eave_z), (-4.2, y1, eave_z)], [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)
    for p in [
        [(-4.2, -4.2, 0.25), (4.2, -4.2, 0.25), (4.2, -4.2, eave_z), (-4.2, -4.2, eave_z)],
        [(4.2, 4.2, 0.25), (-4.2, 4.2, 0.25), (-4.2, 4.2, eave_z), (4.2, 4.2, eave_z)],
        [(-4.2, 4.2, 0.25), (-4.2, -4.2, 0.25), (-4.2, -4.2, eave_z), (-4.2, 4.2, eave_z)],
        [(4.2, -4.2, 0.25), (4.2, 4.2, 0.25), (4.2, 4.2, eave_z), (4.2, -4.2, eave_z)],
    ]:
        fb.add(p, [[0, 1, 2, 3]], (1, 1, 1, 1), mat=0)

    pv_glass = L.material("PV_Glazing", base=(0.82, 0.92, 0.98, 1.0), rough=0.10, vcol=False, double_sided=True)
    film_obj = fb.build("Greenhouse_Film", [pv_glass], COL)
    export_gh("plot_photovoltaic_greenhouse", [base_obj, film_obj], "plot_photovoltaic_greenhouse.glb")
    print(f"[photovoltaic] base tris={mb.tris} film tris={fb.tris}")


# ================================================================ 6. GEODESIC DOME GREENHOUSE (测地线球形穹顶温室)
def build_geodesic_dome():
    mb = MeshBuilder()
    M_SOIL, M_RIDGE, M_CONC, M_STRUT = 0, 1, 2, 3
    add_soil_and_ridges(mb, M_SOIL, M_RIDGE, circular=True)
    conc_c = hexc("#9aa4ae")
    strut_c = hexc("#e2e8f0")

    R = 4.05
    rings = [
        (0.0, 12),
        (math.radians(24), 12),
        (math.radians(48), 10),
        (math.radians(70), 6),
        (math.radians(90), 1),
    ]
    ring_pts = []
    for ri, (el, cnt) in enumerate(rings):
        pts = []
        if cnt == 1:
            pts.append((0.0, 0.0, R))
        else:
            phase = (math.pi / cnt) if ri % 2 == 1 else 0.0
            for k in range(cnt):
                az = (k / cnt) * math.tau + phase
                r_xy = R * math.cos(el)
                pts.append((r_xy * math.cos(az), r_xy * math.sin(az), max(0.22, R * math.sin(el))))
        ring_pts.append(pts)

    # Circular concrete foundation ring
    base_ring = ring_pts[0]
    for k in range(len(base_ring)):
        p0, p1 = base_ring[k], base_ring[(k + 1) % len(base_ring)]
        mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0.14)
        ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
        ln = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        mb.box((0, 0, 0), (ln + 0.12, 0.24, 0.28), conc_c, mat=M_CONC,
               mtx=Matrix.Translation(mid) @ Matrix.Rotation(ang, 4, "Z"))

    # Geodesic strut triangulation + matching glass triangular panels
    fb = MeshBuilder()
    for ri in range(len(ring_pts) - 1):
        rA, rB = ring_pts[ri], ring_pts[ri + 1]
        nA, nB = len(rA), len(rB)
        # Horizontal ring struts
        for k in range(nA):
            rod(mb, rA[k], rA[(k + 1) % nA], 0.032, strut_c, M_STRUT, seg=5)
        if nB == 1:
            apex = rB[0]
            for k in range(nA):
                p0, p1 = rA[k], rA[(k + 1) % nA]
                rod(mb, p0, apex, 0.030, strut_c, M_STRUT, seg=5)
                fb.add([p0, p1, apex], [[0, 1, 2]], (1, 1, 1, 1), mat=0)
        else:
            # Connect vertices between adjacent rings
            for k in range(nA):
                p0, p1 = rA[k], rA[(k + 1) % nA]
                j0 = int(round(k * nB / nA)) % nB
                j1 = int(round((k + 1) * nB / nA)) % nB
                q0, q1 = rB[j0], rB[j1]
                rod(mb, p0, q0, 0.030, strut_c, M_STRUT, seg=5)
                rod(mb, p1, q0, 0.028, strut_c, M_STRUT, seg=5)
                fb.add([p0, p1, q0], [[0, 1, 2]], (1, 1, 1, 1), mat=0)
                if j1 != j0:
                    fb.add([p1, q1, q0], [[0, 1, 2]], (1, 1, 1, 1), mat=0)

    # South entry porch arch
    mb.box((0.0, -3.95, 1.05), (1.28, 0.55, 1.95), hexc("#475569"), mat=M_CONC)
    mb.box((0.0, -4.24, 0.96), (0.94, 0.06, 1.78), hexc("#38bdf8"), mat=M_STRUT)

    base_obj = mb.build("GeoDome_Base", [
        L.material("GD_Soil", rough=0.96), L.material("GD_Ridge", rough=0.94),
        L.material("GD_Conc", rough=0.88), L.material("GD_Strut", rough=0.30, metal=0.75),
    ], COL)

    gd_glass = L.material("GD_Glazing", base=(0.82, 0.96, 0.98, 1.0), rough=0.08, vcol=False, double_sided=True)
    film_obj = fb.build("Greenhouse_Film", [gd_glass], COL)
    export_gh("plot_geodesic_dome_greenhouse", [base_obj, film_obj], "plot_geodesic_dome_greenhouse.glb")
    print(f"[geodesic_dome] base tris={mb.tris} film tris={fb.tris}")


build_plastic_arch()
build_multispan_film()
build_pc_sheet()
build_sawtooth()
build_photovoltaic()
build_geodesic_dome()
print("[greenhouses_extra] done: 6 GLBs generated")
