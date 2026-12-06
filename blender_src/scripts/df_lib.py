"""Shared helpers for the procedural Blender asset scripts (SPEC.md §3).

Blender is Z-up; glTF export with export_yup converts to the Three.js Y-up
frame (+Y Blender = north = -Z Three.js).  1 Blender unit = 1 metre.
"""
import math
import os
import random

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MODELS = os.path.join(REPO, "public", "models")


# ----------------------------------------------------------------- colours
def srgb_to_lin(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def hexc(h, a=1.0):
    h = h.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return (*srgb_to_lin(rgb).tolist(), a)


def mix(a, b, t):
    t = float(np.clip(t, 0.0, 1.0))
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(4))


def scale_col(c, k):
    return (c[0] * k, c[1] * k, c[2] * k, c[3])


# ----------------------------------------------------------------- noise
def fbm(x, y, octaves=4, z=0.0, lac=2.0, gain=0.5):
    amp, freq, s, norm = 1.0, 1.0, 0.0, 0.0
    for _ in range(octaves):
        s += amp * noise.noise(Vector((x * freq, y * freq, z + freq * 7.31)))
        norm += amp
        amp *= gain
        freq *= lac
    return s / norm


def ridged(x, y, octaves=4, z=0.0):
    amp, freq, s, norm = 1.0, 1.0, 0.0, 0.0
    for _ in range(octaves):
        n = 1.0 - abs(noise.noise(Vector((x * freq, y * freq, z + 3.7 * freq))))
        s += amp * n * n
        norm += amp
        amp *= 0.5
        freq *= 2.03
    return s / norm


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


# ----------------------------------------------------------------- scene utils
def collection(name, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(col)
    return col


def remove_object_tree(name):
    obj = bpy.data.objects.get(name)
    if obj is None:
        return
    for child in list(obj.children_recursive):
        bpy.data.objects.remove(child, do_unlink=True)
    bpy.data.objects.remove(obj, do_unlink=True)


def purge_orphans():
    for _ in range(3):
        bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)


def empty(name, col, parent=None, loc=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = loc
    return obj


def material(name, rough=0.85, metal=0.0, emission=None, emission_strength=0.0,
             alpha=None, vcol=True, base=(1, 1, 1, 1), double_sided=False):
    """Principled material; vertex colour wired straight into Base Color so the
    glTF exporter writes COLOR_0 and baseColorFactor stays white."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if vcol:
        ca = nt.nodes.new("ShaderNodeVertexColor")
        ca.layer_name = "Col"
        nt.links.new(ca.outputs["Color"], bsdf.inputs["Base Color"])
        if alpha is not None:
            nt.links.new(ca.outputs["Alpha"], bsdf.inputs["Alpha"])
    else:
        bsdf.inputs["Base Color"].default_value = base
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha is not None:
        if not vcol:
            bsdf.inputs["Alpha"].default_value = alpha
        mat.surface_render_method = "BLENDED"
    mat.use_backface_culling = not double_sided
    mat.diffuse_color = base
    return mat


# ----------------------------------------------------------------- mesh builder
_ICO_CACHE = {}


def ico(subdiv):
    if subdiv not in _ICO_CACHE:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
        v = np.array([x.co[:] for x in bm.verts])
        f = [[x.index for x in face.verts] for face in bm.faces]
        bm.free()
        _ICO_CACHE[subdiv] = (v, f)
    return _ICO_CACHE[subdiv]


def xform(v, m):
    v = np.asarray(v, dtype=np.float64)
    M = np.array(m)
    return v @ M[:3, :3].T + M[:3, 3]


class MeshBuilder:
    """Accumulates primitives (own vertices each) with per-vertex RGBA colour,
    per-face material slot and per-face smooth flag."""

    def __init__(self):
        self.v, self.c, self.f, self.m, self.s = [], [], [], [], []
        self.uv = []
        self.n = 0

    def add(self, verts, faces, color, mat=0, smooth=False, uvs=None):
        verts = np.asarray(verts, dtype=np.float64)
        k = len(verts)
        if uvs is not None:
            self.uv.extend([tuple(x) for x in uvs])
        else:
            self.uv.extend([(0.5, 0.5)] * k)
        if callable(color):
            cols = [color(p) for p in verts]
        elif isinstance(color, np.ndarray) and color.ndim == 2:
            cols = color.tolist()
        elif isinstance(color, list) and color and isinstance(color[0], (tuple, list)):
            cols = color
        else:
            cols = [color] * k
        self.v.extend(verts.tolist())
        self.c.extend(cols)
        for face in faces:
            self.f.append([self.n + i for i in face])
            self.m.append(mat)
            self.s.append(smooth)
        self.n += k
        return self.n - k

    def merge(self, other, mtx=None, mat_map=None, recolor=None):
        v = np.asarray(other.v)
        if mtx is not None:
            v = xform(v, mtx)
        base = self.n
        self.v.extend(v.tolist())
        self.uv.extend(other.uv)
        self.c.extend(other.c if recolor is None else [recolor(c) for c in other.c])
        for face, m, s in zip(other.f, other.m, other.s):
            self.f.append([base + i for i in face])
            self.m.append(mat_map.get(m, m) if mat_map else m)
            self.s.append(s)
        self.n += len(v)

    # --- primitives -------------------------------------------------------
    def box(self, center, size, color, mat=0, rot=0.0, smooth=False, mtx=None):
        sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
        v = np.array([[-sx, -sy, -sz], [sx, -sy, -sz], [sx, sy, -sz], [-sx, sy, -sz],
                      [-sx, -sy, sz], [sx, -sy, sz], [sx, sy, sz], [-sx, sy, sz]])
        f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        m = Matrix.Translation(center) @ Matrix.Rotation(rot, 4, "Z")
        if mtx is not None:
            m = mtx @ m
        return self.add(xform(v, m), f, color, mat, smooth)

    def cyl(self, base, r0, r1, h, color, seg=8, mat=0, caps=True, smooth=True, mtx=None,
            top_color=None, bottom_cap=True):
        v, f = [], []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            v.append((r0 * math.cos(a), r0 * math.sin(a), 0))
        for i in range(seg):
            a = 2 * math.pi * i / seg
            v.append((r1 * math.cos(a), r1 * math.sin(a), h))
        for i in range(seg):
            j = (i + 1) % seg
            f.append([i, j, seg + j, seg + i])
        if caps:
            if bottom_cap:
                f.append(list(range(seg - 1, -1, -1)))
            if r1 > 1e-4:
                f.append([seg + i for i in range(seg)])
        m = Matrix.Translation(base) if mtx is None else mtx @ Matrix.Translation(base)
        cols = color
        if top_color is not None:
            cols = [color] * seg + [top_color] * seg
        uv = [(i / seg, 0.0) for i in range(seg)] + [(i / seg, 1.0) for i in range(seg)]
        return self.add(xform(np.array(v), m), f, cols, mat, smooth, uvs=uv)

    def blob(self, center, radius, color_fn, subdiv=1, mat=0, squash=(1, 1, 1), jitter=0.12,
             seed=0, smooth=True, rot=0.0):
        v, f = ico(subdiv)
        v = v.copy()
        rnd = random.Random(seed)
        off = Vector((rnd.random() * 100, rnd.random() * 100, rnd.random() * 100))
        for i, p in enumerate(v):
            d = noise.noise(Vector(p) * 1.7 + off)
            v[i] = p * (1 + jitter * d)
        v_local = v.copy()
        v = v * np.array(squash) * radius
        m = Matrix.Translation(center) @ Matrix.Rotation(rot, 4, "Z")
        vw = xform(v, m)
        cols = [color_fn(Vector(pl), Vector(pw)) for pl, pw in zip(v_local, vw)]
        uv = []
        for p in v_local:
            p = Vector(p)
            ln = max(1e-6, p.length)
            u = (math.atan2(p.y, p.x) / (2 * math.pi) + 0.5) % 1.0
            vv = 0.5 - math.asin(max(-1, min(1, p.z / ln))) / math.pi
            uv.append((u, vv))
        return self.add(vw, f, cols, mat, smooth, uvs=uv)

    def ribbon(self, pts, widths, zs, color, mat=0, smooth=True):
        """Flat strip along a 2D polyline. pts: Nx2, widths: N, zs: N or N x (zl, zr)."""
        pts = np.asarray(pts, dtype=np.float64)
        n = len(pts)
        v, f = [], []
        for i in range(n):
            a = pts[max(i - 1, 0)]
            b = pts[min(i + 1, n - 1)]
            t = b - a
            t /= (np.linalg.norm(t) + 1e-9)
            nx, ny = -t[1], t[0]
            w = widths[i] / 2
            z = zs[i]
            zl, zr = (z if isinstance(z, (tuple, list)) else (z, z))
            v.append((pts[i][0] + nx * w, pts[i][1] + ny * w, zl))
            v.append((pts[i][0] - nx * w, pts[i][1] - ny * w, zr))
        for i in range(n - 1):
            a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2
            f.append([a, b, c, d])
        cols = color(np.array(v)) if callable(color) else color
        uv = []
        for i in range(n):
            t = i / max(1, n - 1)
            uv.extend([(0.0, t), (1.0, t)])
        return self.add(np.array(v), f, cols, mat, smooth, uvs=uv)

    # --- output -----------------------------------------------------------
    def build(self, name, materials, col, parent=None):
        me = bpy.data.meshes.new(name + "_mesh")
        verts = np.asarray(self.v, dtype=np.float32)
        me.vertices.add(len(verts))
        me.vertices.foreach_set("co", verts.ravel())
        sizes = np.array([len(f) for f in self.f], dtype=np.int32)
        starts = np.concatenate([[0], np.cumsum(sizes)[:-1]]).astype(np.int32)
        loops = np.fromiter((i for f in self.f for i in f), dtype=np.int32, count=int(sizes.sum()))
        me.loops.add(len(loops))
        me.loops.foreach_set("vertex_index", loops)
        me.polygons.add(len(self.f))
        me.polygons.foreach_set("loop_start", starts)
        me.polygons.foreach_set("material_index", np.asarray(self.m, dtype=np.int32))
        me.polygons.foreach_set("use_smooth", np.asarray(self.s, dtype=bool))
        me.update(calc_edges=True)
        me.validate(clean_customdata=False)
        cols = np.asarray(self.c, dtype=np.float32)
        attr = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        attr.data.foreach_set("color", cols[loops].ravel())
        if self.uv and len(self.uv) == len(self.v):
            uvl = me.uv_layers.new(name="UVMap")
            uva = np.asarray(self.uv, dtype=np.float32)
            uvl.data.foreach_set("uv", uva[loops].ravel())
        me.color_attributes.active_color = attr
        me.color_attributes.render_color_index = 0
        for m in materials:
            me.materials.append(m)
        obj = bpy.data.objects.new(name, me)
        col.objects.link(obj)
        obj.parent = parent
        return obj

    @property
    def tris(self):
        return sum(len(f) - 2 for f in self.f)


def catmull(points, step=1.5, closed=False):
    """Resample a Catmull-Rom spline through 2D control points at ~step metres."""
    p = [np.array(x, dtype=np.float64) for x in points]
    if closed:
        p = [p[-1]] + p + [p[0], p[1]]
    else:
        p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        n = max(2, int(np.linalg.norm(p2 - p1) / step))
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
                              (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(p[-2])
    return np.array(out)


def export_glb(root, path, gpu_instances=False, pos_q=14):
    bpy.ops.object.select_all(action="DESELECT")
    objs = [root] + list(root.children_recursive)
    for o in objs:
        o.hide_set(False)
        o.hide_viewport = False
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True,
        export_apply=True, export_cameras=False, export_lights=False,
        export_vertex_color="MATERIAL", export_normals=True, export_texcoords=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
        export_draco_position_quantization=pos_q, export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12, export_draco_color_quantization=10,
        export_gpu_instances=gpu_instances, export_animations=False, export_extras=False,
    )
    print(f"[export] {os.path.relpath(path, REPO)}  {os.path.getsize(path) / 1024:.0f} KB")


def tri_count(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)
