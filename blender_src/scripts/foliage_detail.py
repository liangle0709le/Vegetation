"""Leafy boughs for the near-tree library. Far forest instances keep their original LOD."""
from pathlib import Path
import zlib
import numpy as np


def forest_crowns(dark, light, seed, distant):
    """Overlapping rounded crowns, using 115 triangles on the near ridge or 65 on the far ridge."""
    rng = np.random.default_rng(seed)
    dark, light = np.array(dark[:3]), np.array(light[:3])
    sides = (5, 4, 4) if distant else (7, 6, 5, 5)
    phase = rng.uniform(0, 2*np.pi)
    vertices, colors, triangles = [], [], []
    for lobe, count in enumerate(sides):
        theta = phase + (lobe-1)*2*np.pi/(len(sides)-1) + rng.uniform(-.22, .22)
        spread = 0 if lobe == 0 else rng.uniform(.55, .74)
        x, y = spread*np.cos(theta), spread*np.sin(theta)
        radius = .86 if lobe == 0 else rng.uniform(.52, .72)
        height = rng.uniform(.92, 1.15) if lobe == 0 else rng.uniform(.53, .92)
        twist, warmth = rng.uniform(0, 2*np.pi), rng.uniform(-.10, .12)
        start = len(vertices)
        for ring, (radius_factor, level, tint_level) in enumerate(((.63,-.40,.08), (1.,.20,.33), (.63,.76,.67))):
            for side in range(count):
                angle = twist + (side + .19*(ring % 2))*2*np.pi/count
                r = radius * radius_factor * rng.uniform(.90, 1.10)
                z = height * (level + rng.uniform(-.08, .08))
                vertices.append((x+r*np.cos(angle), y+r*np.sin(angle), z))
                tint = np.clip(tint_level + warmth + rng.uniform(-.11,.11), 0, 1)
                colors.append((*((1-tint)*dark + tint*light), 1.0))
        vertices.append((x + radius*rng.uniform(-.21,.21), y + radius*rng.uniform(-.21,.21), height))
        colors.append((*((.10-warmth)*dark + (.90+warmth)*light), 1.0))
        peak = start + 3*count
        for side in range(count):
            a, b = start+side, start+(side+1)%count
            for _ in range(2):
                triangles.extend(((a, b, b+count), (a, b+count, a+count)))
                a, b = a+count, b+count
            triangles.append((a, b, peak))
    return vertices, colors, triangles


def leaf_sprays(vertices, colors, faces, name):
    """Return a deterministic set of bent, alpha-cut boughs in Blender's Z-up space."""
    points = np.asarray(vertices)
    colors = np.asarray(colors)[:, :3]
    triangles = np.asarray([(f[0], f[i], f[i + 1]) for f in faces for i in range(1, len(f) - 1)])
    corners = points[triangles]
    vectors = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
    area = np.linalg.norm(vectors, axis=1) * .5
    normals = vectors / np.maximum(2 * area[:, None], 1e-10)
    pigment = colors[triangles].mean(axis=1)
    shrub = name.startswith("Shrub_")
    leafy = ((pigment[:, 1] > pigment[:, 0] * 1.02) & (pigment[:, 1] > pigment[:, 2] * 1.16) &
             (corners.mean(axis=1)[:, 2] > (.09 if shrub else 1.22)) & (normals[:, 2] > -.48))
    weights = np.where(leafy, area, 0)
    if not weights.sum():
        return [], [], [], []
    rng = np.random.default_rng(zlib.crc32(name.encode()))
    count = np.clip(round(weights.sum() * (4.5 if shrub else 1.50)), 14, 90)
    sites = rng.choice(len(corners), size=count, p=weights / weights.sum())
    out, cols, indices, coords = [], [], [], []
    for face in sites:
        normal = normals[face]
        u, v = rng.random(2)
        if u + v > 1:
            u, v = 1 - u, 1 - v
        a, b, c = corners[face]
        center = a + (b - a) * u + (c - a) * v
        side = np.cross((0, 0, 1), normal)
        side = side / np.linalg.norm(side) if np.linalg.norm(side) > .001 else np.array([1., 0., 0.])
        up = np.cross(normal, side)
        turn = rng.uniform(-.58, .58)
        side, up = side*np.cos(turn)+up*np.sin(turn), up*np.cos(turn)-side*np.sin(turn)
        radius = rng.uniform(.20, .37) if shrub else rng.uniform(.37, .63)
        if "Bamboo" in name:
            radius *= .72
        center += normal * radius * .28
        side *= radius; up *= radius * rng.uniform(.72, 1.10)
        tile = rng.integers(4)
        # Leave a gutter for mipmapping and the opaque swatch used by the original faces.
        left, top = (tile % 2) * .5 + .037, (tile // 2) * .5 + .037
        idx = len(out)
        for xx, yy, bend, bright in [(-1,-1,-.12,.91),(1,-1,.03,.87),(1,1,-.09,1.12),(-1,1,.06,1.06)]:
            out.append((center+side*xx+up*yy+normal*bend*radius).tolist())
            cols.append((*np.clip(pigment[face]*[1.84,1.63,2.01]*bright, 0, 1), 1.0))
            coords.append((left + (xx+1)*.213, top + (1-yy)*.213))
        indices.extend([(idx,idx+1,idx+2),(idx,idx+2,idx+3)])
    return out, cols, indices, coords


def make_material(base):
    import bpy
    material = bpy.data.materials.get("VF_LeafBoughs") or base.copy()
    material.name = "VF_LeafBoughs"
    material.use_backface_culling = False
    nodes, links = material.node_tree.nodes, material.node_tree.links
    image = bpy.data.images.load(str(Path(__file__).resolve().parents[1] / "textures" / "canopy_boughs.png"), check_existing=True)
    tex = nodes.get("Bough Atlas") or nodes.new("ShaderNodeTexImage")
    tex.name, tex.image = "Bough Atlas", image
    paint = next(n for n in nodes if n.type == "VERTEX_COLOR")
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    multiply = nodes.get("Leaf Pigment") or nodes.new("ShaderNodeMixRGB")
    multiply.name, multiply.blend_type = "Leaf Pigment", "MULTIPLY"
    multiply.inputs[0].default_value = 1
    links.new(paint.outputs["Color"], multiply.inputs[1])
    links.new(tex.outputs["Color"], multiply.inputs[2])
    links.new(multiply.outputs[0], surface.inputs["Base Color"])
    cutoff = nodes.get("Leaf Cutout") or nodes.new("ShaderNodeMath")
    cutoff.name, cutoff.operation = "Leaf Cutout", "GREATER_THAN"
    cutoff.inputs[1].default_value = .44
    links.new(tex.outputs["Alpha"], cutoff.inputs[0])
    links.new(cutoff.outputs[0], surface.inputs["Alpha"])
    return material


def build_near_template(builder, name, material, collection):
    vertices, colors, faces, uvs = leaf_sprays(builder.v, builder.c, builder.f, name)
    white = [(8/512, 8/512)] * len(builder.v)
    if vertices:
        builder.add(vertices, faces, colors)
    obj = builder.build(name, [material], collection)
    layer = obj.data.uv_layers.new(name="BoughUV")
    points = np.asarray(white + uvs, dtype=np.float32)
    points[:, 1] = 1 - points[:, 1]
    loops = np.empty(len(obj.data.loops), np.int32)
    obj.data.loops.foreach_get("vertex_index", loops)
    layer.data.foreach_set("uv", points[loops].ravel())
    return obj
