"""Procedural insect archetype models (15 species archetypes).

  blender -b blender_src/digital_farmland.blend --python blender_src/scripts/build_insects.py -- [--save]

Real body sizes (a locust really is 45mm), so the macro-zoom camera can dive
from the 200m village down to centimetre scale. Wings of flying species are
separate nodes (WingL/WingR) so the scene can articulate flapping.
Single vertex-colour material per insect, root at origin, face -Y (north = forward).
"""
import math
import os
import sys

sys.path.append(os.path.dirname(__file__))
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import df_lib as L  # noqa: E402
from df_lib import hexc, mix, MeshBuilder  # noqa: E402

SAVE = "--save" in sys.argv
OUT = os.path.join(L.MODELS, "insects")


# ------------------------------------------------------------------ helpers
def tube(mb, a, b, r0, r1, color, seg=5):
    """Tapered cylinder from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    length = d.length
    if length < 1e-9:
        return
    q = d.normalized().to_track_quat('Z', 'Y')
    mtx = Matrix.Translation(a) @ q.to_matrix().to_4x4()
    mb.cyl((0, 0, 0), r0, r1, length, color, seg=seg, mtx=mtx)


def ell(mb, center, radii, color, subdiv=1, seed=0, jitter=0.04):
    def cf(pl, pw):
        return color
    return mb.blob(center, 1.0, cf, subdiv=subdiv, squash=radii, jitter=jitter, seed=seed)


def plate(mb, verts, color):
    """Flat polygon from vertex list (single face)."""
    mb.add(verts, [list(range(len(verts)))], color, mat=0, smooth=False)


def jagged_leg(mb, hip, knee, foot, r, color):
    tube(mb, hip, knee, r * 1.2, r, color)
    tube(mb, knee, foot, r, r * 0.5, color)


# ------------------------------------------------------------------ archetypes
def build_locust(mb):
    """东亚飞蝗 45mm - green-brown, big hind femurs, folded tegmina wings."""
    body = hexc('#7A8C3E'); belly = hexc('#A89A6E'); dark = hexc('#5A6E2E')
    wing = hexc('#8A7A5A'); leg = hexc('#9AA86A')
    # abdomen: segmented tapering tube pointing backwards (+Y in blender = -Z forward... use -Y forward)
    ell(mb, (0, 0.012, -0.005), (0.006, 0.005, 0.009), body, seed=1)          # thorax
    ell(mb, (0, 0.013, -0.001), (0.005, 0.0045, 0.005), dark, seed=2)        # head base
    for i in range(5):  # abdomen segments
        t = i / 5
        ell(mb, (0, 0.011 - t * 0.002, 0.006 + i * 0.0052), (0.0048 - t * 0.002, 0.004 - t * 0.0015, 0.004), mix(body, belly, t * 0.5), seed=10 + i)
    # big eyes
    for sx in (-1, 1):
        ell(mb, (sx * 0.0038, 0.015, -0.002), (0.0018, 0.002, 0.0018), hexc('#2E2A1E'), seed=20)
    # folded tegmina (leathery forewings) along back
    for sx in (-1, 1):
        plate(mb, [(sx * 0.001, 0.016, -0.008), (sx * 0.005, 0.014, -0.004), (sx * 0.0045, 0.012, 0.016),
                   (sx * 0.0008, 0.0135, 0.014)], wing)
    # legs: front/mid small, hind femur hugely muscular
    for sx in (-1, 1):
        jagged_leg(mb, (sx * 0.004, 0.01, -0.004), (sx * 0.009, 0.005, -0.006), (sx * 0.012, 0.0, -0.005), 0.0009, leg)
        jagged_leg(mb, (sx * 0.005, 0.01, 0.0), (sx * 0.01, 0.005, 0.001), (sx * 0.013, 0.0, 0.002), 0.0009, leg)
        # hind: femur thick up-back, tibia thin down-forward
        tube(mb, (sx * 0.005, 0.011, 0.004), (sx * 0.011, 0.016, 0.012), 0.0028, 0.002, dark)   # femur
        tube(mb, (sx * 0.011, 0.016, 0.012), (sx * 0.012, 0.0, 0.016), 0.0009, 0.0005, leg)     # tibia
    # short antennae
    for sx in (-1, 1):
        tube(mb, (sx * 0.002, 0.016, -0.004), (sx * 0.004, 0.02, -0.008), 0.0004, 0.0002, dark)


def build_butterfly(mb, wing_color='#F0EDE0', tip_color='#3E3E3E', spot=True):
    """菜粉蝶型 - separate wing nodes. Body along -Z forward... use blender -Y forward."""
    body = hexc('#3E3E38')
    ell(mb, (0, 0.01, 0.002), (0.0018, 0.0018, 0.007), body, seed=1)   # abdomen+thorax slim
    ell(mb, (0, 0.011, -0.007), (0.002, 0.002, 0.002), hexc('#2A2A24'), seed=2)  # head
    for sx in (-1, 1):
        tube(mb, (sx * 0.0008, 0.012, -0.008), (sx * 0.0035, 0.016, -0.012), 0.0003, 0.0004, body)  # clubbed antennae
    wc, tc = hexc(wing_color), hexc(tip_color)
    # wings: separate MeshBuilders returned for separate nodes — done by caller
    return wc, tc


def wing_mesh(fw_span, fw_len, hw_span, hw_len, wc, tc, spot):
    """One side wing as its own mesh builder, pivot at wing root."""
    mb = MeshBuilder()
    def wingcol(arr):
        cols = []
        for x, y, z in arr:
            t = min(1, abs(x) / (fw_span * 0.8))
            cols.append(mix(wc, tc, max(0, t - 0.55) * 2.2))
        return cols
    # forewing: triangle-ish fan
    v = [(0, 0, 0.002), (fw_span * 0.45, 0, -fw_len * 0.6), (fw_span, 0, -fw_len * 0.3),
         (fw_span * 0.95, 0, fw_len * 0.5), (fw_span * 0.4, 0, fw_len * 0.55), (0, 0, 0.004)]
    mb.add(v, [[0, 1, 2, 3, 4, 5]], wingcol(v), mat=0, smooth=False)
    # hindwing
    v2 = [(0, 0, 0.006), (hw_span * 0.5, 0, hw_len * 0.7), (hw_span, 0, hw_len * 0.55),
          (hw_span * 0.85, 0, hw_len * 1.4), (hw_span * 0.3, 0, hw_len * 1.5), (0, 0, 0.008)]
    mb.add(v2, [[0, 1, 2, 3, 4, 5]], wingcol(v2), mat=0, smooth=False)
    return mb


def build_ladybug(mb):
    """七星瓢虫 7mm - red dome, black dots & center split."""
    red = hexc('#E8402A'); black = hexc('#1E1A16')
    def cf(pl, pw):
        # dome color logic: black center stripe + dots, black underside/head
        lx, ly, lz = pl
        if ly < -0.2:
            return black
        # head end (z local negative is forward?)
        if lz < -0.55:
            return black
        if abs(lx) < 0.1 and ly > 0.2:
            return black  # elytra split line
        # seven spots: 3 per side + 1 at base center
        spots = [(0.42, 0.3, -0.15), (0.5, 0.35, 0.25), (0.28, 0.5, 0.45), (-0.42, 0.3, -0.15), (-0.5, 0.35, 0.25), (-0.28, 0.5, 0.45), (0.0, 0.6, -0.3)]
        for cx, cy, cz in spots:
            if (lx - cx) ** 2 + (ly - cy) ** 2 + (lz - cz) ** 2 < 0.055:
                return black
        return red
    mb.blob((0, 0.0035, 0), 1.0, cf, subdiv=2, squash=(0.0035, 0.0025, 0.0038), jitter=0.02, seed=5)
    # tiny legs
    for sx in (-1, 1):
        for zi in (-0.002, 0.0, 0.002):
            tube(mb, (sx * 0.002, 0.002, zi), (sx * 0.0038, 0.0, zi * 1.2), 0.0004, 0.0002, black)


def build_longhorn(mb):
    """星天牛 30mm - black with white star spots, banded very long antennae."""
    black = hexc('#1E1E1E'); white = hexc('#E8E8E0')
    ell(mb, (0, 0.006, 0.004), (0.005, 0.0045, 0.011), black, seed=1)   # body elytra
    ell(mb, (0, 0.007, -0.008), (0.0035, 0.003, 0.003), black, seed=2)  # thorax
    ell(mb, (0, 0.0075, -0.012), (0.003, 0.0028, 0.0025), black, seed=3)  # head
    # white star spots on elytra
    for i, (sx, zz) in enumerate([(0.3, -0.2), (-0.35, 0.05), (0.4, 0.3), (-0.3, 0.5), (0.15, 0.65)]):
        ell(mb, (sx * 0.006, 0.0095, zz * 0.014), (0.0009, 0.0005, 0.0009), white, seed=10 + i)
    # antennae: LONG (longer than body) with white bands — segmented tubes arcing up-back
    for sx in (-1, 1):
        px, py, pz = sx * 0.0015, 0.009, -0.012
        for seg_i in range(7):
            ang = -0.5 - seg_i * 0.18
            nx = px + sx * 0.0032
            ny = py + math.sin(ang) * 0.004
            nz = pz - math.cos(ang) * 0.004
            col = white if seg_i % 2 else black
            tube(mb, (px, py, pz), (nx, ny, nz), 0.0005, 0.0004, col)
            px, py, pz = nx, ny, nz
    # legs
    for sx in (-1, 1):
        for zi in (-0.008, -0.001, 0.006):
            jagged_leg(mb, (sx * 0.004, 0.005, zi), (sx * 0.009, 0.002, zi), (sx * 0.011, 0.0, zi + 0.001), 0.0007, black)


def build_stagbeetle(mb):
    """中华扁锹甲 45mm male - glossy dark, huge curved mandibles."""
    shell = hexc('#2A1E16'); gloss = hexc('#4A3020'); mand = hexc('#3A2A1E')
    ell(mb, (0, 0.009, 0.006), (0.009, 0.006, 0.012), shell, seed=1, jitter=0.02)  # big body
    ell(mb, (0, 0.009, -0.008), (0.007, 0.005, 0.005), gloss, seed=2)  # thorax
    ell(mb, (0, 0.0095, -0.014), (0.0055, 0.004, 0.004), shell, seed=3)  # wide head
    # antler mandibles: forward curving inward-up with a fork
    for sx in (-1, 1):
        tube(mb, (sx * 0.003, 0.009, -0.016), (sx * 0.006, 0.011, -0.024), 0.0016, 0.0012, mand)
        tube(mb, (sx * 0.006, 0.011, -0.024), (sx * 0.0035, 0.014, -0.031), 0.0012, 0.0005, mand)
        tube(mb, (sx * 0.006, 0.011, -0.024), (sx * 0.0085, 0.0125, -0.028), 0.001, 0.0004, mand)  # inner tooth
    for sx in (-1, 1):
        ell(mb, (sx * 0.004, 0.011, -0.012), (0.0015, 0.0015, 0.0015), hexc('#1A1410'), seed=20)  # eyes
    for sx in (-1, 1):
        for zi in (-0.01, -0.002, 0.007):
            jagged_leg(mb, (sx * 0.007, 0.007, zi), (sx * 0.014, 0.003, zi), (sx * 0.017, 0.0, zi + 0.002), 0.001, shell)


def build_rhinobeetle(mb):
    """双叉犀金龟(独角仙) 55mm - stout shiny, forked head horn + thorax horn."""
    shell = hexc('#4A2E1E'); dark = hexc('#2E1C12')
    ell(mb, (0, 0.011, 0.008), (0.011, 0.009, 0.014), shell, seed=1, jitter=0.02)  # massive body
    ell(mb, (0, 0.012, -0.008), (0.008, 0.007, 0.006), dark, seed=2)   # thorax
    ell(mb, (0, 0.012, -0.014), (0.005, 0.004, 0.004), dark, seed=3)   # head
    # cephalic horn: long, forward-up, forked at tip (the iconic Y)
    tube(mb, (0, 0.013, -0.015), (0, 0.02, -0.026), 0.002, 0.0014, dark)
    tube(mb, (0, 0.02, -0.026), (-0.0035, 0.026, -0.032), 0.0014, 0.0005, dark)
    tube(mb, (0, 0.02, -0.026), (0.0035, 0.026, -0.032), 0.0014, 0.0005, dark)
    # thoracic small horn
    tube(mb, (0, 0.015, -0.009), (0, 0.021, -0.013), 0.0014, 0.0006, dark)
    for sx in (-1, 1):
        for zi in (-0.01, -0.001, 0.009):
            jagged_leg(mb, (sx * 0.008, 0.008, zi), (sx * 0.016, 0.003, zi), (sx * 0.02, 0.0, zi + 0.002), 0.0012, shell)


def build_dragonfly(mb):
    """赤褐灰蜻型 - huge eyes, long abdomen, 4 spread wings (separate nodes)."""
    body = hexc('#B85A5A'); eye = hexc('#3A2E4E')
    # long thin abdomen segments
    for i in range(7):
        ell(mb, (0, 0.012, 0.008 + i * 0.006), (0.0018 - i * 0.0001, 0.0018 - i * 0.0001, 0.0032), mix(body, hexc('#7A3A3A'), i / 7), seed=10 + i)
    ell(mb, (0, 0.012, 0.002), (0.0032, 0.003, 0.004), hexc('#8A4A4A'), seed=2)  # thorax
    # huge compound eyes wrapping head
    for sx in (-1, 1):
        ell(mb, (sx * 0.002, 0.014, -0.004), (0.0024, 0.0024, 0.0022), eye, seed=20)
    # legs tucked
    for sx in (-1, 1):
        for zi in (-0.003, 0.0, 0.003):
            tube(mb, (sx * 0.002, 0.01, zi), (sx * 0.004, 0.006, zi), 0.0004, 0.0002, hexc('#2A2226'))
    return hexc('#C8D8E8')


def build_bee(mb):
    """中华蜜蜂 12mm - fuzzy yellow/black bands, folded wings."""
    fuzz = hexc('#B8883A'); black = hexc('#2E2418')
    def cf(pl, pw):
        lz = pl[2]
        if lz > 0.1:  # abdomen bands
            band = int((lz + 1) * 5) % 2
            return black if band else fuzz
        return fuzz
    mb.blob((0, 0.006, 0.002), 1.0, cf, subdiv=1, squash=(0.004, 0.004, 0.006), jitter=0.15, seed=5)
    ell(mb, (0, 0.006, -0.005), (0.0028, 0.0028, 0.0025), black, seed=6)  # head
    # folded wings flat on back
    for sx in (-1, 1):
        plate(mb, [(sx * 0.0005, 0.009, -0.002), (sx * 0.004, 0.0095, 0.0), (sx * 0.0035, 0.0085, 0.006), (sx * 0.0005, 0.0085, 0.005)], hexc('#D8E0E8'))
    for sx in (-1, 1):
        for zi in (-0.004, 0.0, 0.003):
            jagged_leg(mb, (sx * 0.003, 0.005, zi), (sx * 0.006, 0.002, zi), (sx * 0.007, 0.0, zi), 0.0005, black)


def build_mantis(mb):
    """中华大刀螳 75mm - triangular head, raptorial forelegs, long prothorax."""
    green = hexc('#6A9E4E'); dark = hexc('#4A7A34')
    ell(mb, (0, 0.02, 0.02), (0.005, 0.004, 0.016), green, seed=1)     # abdomen with wings flat
    tube(mb, (0, 0.02, 0.006), (0, 0.026, -0.012), 0.0028, 0.002, dark)  # long prothorax raised
    # triangular head
    ell(mb, (0, 0.028, -0.016), (0.0045, 0.003, 0.003), green, seed=2)
    for sx in (-1, 1):
        ell(mb, (sx * 0.0032, 0.03, -0.016), (0.0018, 0.002, 0.0016), hexc('#B8C87A'), seed=20)  # big eyes
        tube(mb, (sx * 0.001, 0.029, -0.018), (sx * 0.003, 0.036, -0.024), 0.0003, 0.00015, dark)  # antennae
    # raptorial forelegs: thick femur with spines + folded tibia — the prayer pose
    for sx in (-1, 1):
        tube(mb, (sx * 0.002, 0.025, -0.01), (sx * 0.008, 0.018, -0.02), 0.0018, 0.0012, green)   # femur down-forward
        tube(mb, (sx * 0.008, 0.018, -0.02), (sx * 0.004, 0.024, -0.012), 0.001, 0.0005, dark)    # tibia folded back
    # mid/hind walking legs
    for sx in (-1, 1):
        jagged_leg(mb, (sx * 0.004, 0.02, 0.006), (sx * 0.01, 0.01, 0.004), (sx * 0.013, 0.0, 0.004), 0.0008, green)
        jagged_leg(mb, (sx * 0.004, 0.02, 0.016), (sx * 0.011, 0.01, 0.02), (sx * 0.014, 0.0, 0.024), 0.0008, green)
    # wings flat over abdomen
    for sx in (-1, 1):
        plate(mb, [(sx * 0.0005, 0.024, 0.008), (sx * 0.004, 0.022, 0.01), (sx * 0.0035, 0.02, 0.034), (sx * 0.0005, 0.021, 0.032)], mix(green, hexc('#8AB86A'), 0.5))


def build_firefly(mb):
    """黄缘萤 10mm - dark beetle, pale pronotum with dark center, glowing tip segments."""
    dark = hexc('#3A3226'); pale = hexc('#C8B87A'); glow = hexc('#E8F08A')
    ell(mb, (0, 0.004, 0.002), (0.0025, 0.002, 0.0045), dark, seed=1)   # elytra body
    ell(mb, (0, 0.0045, -0.003), (0.002, 0.0015, 0.0018), pale, seed=2)  # pale pronotum shield
    ell(mb, (0, 0.004, -0.004), (0.0008, 0.0007, 0.0006), dark, seed=3)  # head tucked under
    # glowing abdominal tip (last 2 segments)
    ell(mb, (0, 0.004, 0.0048), (0.002, 0.0016, 0.0012), glow, seed=4)
    ell(mb, (0, 0.004, 0.006), (0.0016, 0.0013, 0.001), glow, seed=5)
    for sx in (-1, 1):
        for zi in (-0.002, 0.0, 0.002):
            tube(mb, (sx * 0.0018, 0.003, zi), (sx * 0.0035, 0.0, zi), 0.0004, 0.0002, dark)


def build_cicada(mb):
    """黑蚱蝉 40mm - broad dark body, big transparent roof-folded wings."""
    body = hexc('#1E1E1E'); wing = hexc('#C8D4DC')
    ell(mb, (0, 0.008, 0.004), (0.007, 0.006, 0.009), body, seed=1)
    ell(mb, (0, 0.009, -0.007), (0.0075, 0.005, 0.004), hexc('#2A2A24'), seed=2)  # wide head-thorax
    for sx in (-1, 1):
        ell(mb, (sx * 0.005, 0.0105, -0.008), (0.002, 0.0018, 0.0018), hexc('#4A3A2A'), seed=20)  # protruding eyes
    # big transparent wings folded rooflike extending well past body
    for sx in (-1, 1):
        plate(mb, [(sx * 0.001, 0.012, -0.004), (sx * 0.007, 0.011, 0.0), (sx * 0.006, 0.009, 0.016),
                   (sx * 0.0035, 0.008, 0.022), (sx * 0.0008, 0.0095, 0.018)], wing)


def build_caterpillar(mb):
    """菜青虫型 40mm - segmented curved green tube with faint stripes."""
    green = hexc('#7AB648'); stripe = hexc('#B8D888')
    n = 8
    for i in range(n):
        t = i / (n - 1)
        x = math.sin(t * math.pi * 0.9) * 0.004
        z = t * 0.032 - 0.016
        y = 0.004 + math.sin(t * math.pi) * 0.001
        r = 0.0032 * (1 - abs(t - 0.5) * 0.7)
        col = mix(green, stripe, 0.3 if i % 2 else 0.0)
        ell(mb, (x, y, z), (r, r * 0.9, r * 1.1), col, seed=10 + i)
    # tiny black head
    ell(mb, (math.sin(0) * 0.004, 0.004, -0.017), (0.0018, 0.0016, 0.0016), hexc('#3E3226'), seed=30)


def build_aphid(mb):
    """蚜虫群 2mm×5 - cluster of pear-shaped green bodies with cornicles."""
    green = hexc('#9CB86B'); dark = hexc('#6B8A4E')
    positions = [(0, 0, 0), (0.003, 0, 0.002), (-0.0025, 0, 0.0025), (0.001, 0, -0.0028), (-0.002, 0, -0.001)]
    for i, (x, y, z) in enumerate(positions):
        ell(mb, (x, 0.0016, z), (0.0013, 0.0012, 0.0018), mix(green, dark, (i % 3) * 0.3), seed=10 + i)
        tube(mb, (x, 0.0016, z + 0.001), (x, 0.0028, z + 0.0022), 0.0002, 0.00015, dark)  # cornicle tailpipe


def build_moth(mb):
    """夜蛾型 18mm - stout furry brown, tent-folded patterned wings."""
    brown = hexc('#7A6A52'); dark = hexc('#5A4E3E')
    ell(mb, (0, 0.006, 0.002), (0.0035, 0.003, 0.007), brown, seed=1, jitter=0.18)  # furry stout body
    ell(mb, (0, 0.0065, -0.006), (0.0025, 0.0022, 0.0022), dark, seed=2)
    # tent wings with wavy pattern
    for sx in (-1, 1):
        plate(mb, [(sx * 0.0005, 0.009, -0.004), (sx * 0.006, 0.007, -0.002), (sx * 0.0065, 0.005, 0.008),
                   (sx * 0.005, 0.004, 0.012), (sx * 0.0005, 0.0075, 0.01)], mix(brown, dark, 0.3))
    for sx in (-1, 1):
        tube(mb, (sx * 0.001, 0.007, -0.007), (sx * 0.004, 0.01, -0.012), 0.0003, 0.00015, dark)


def build_spider(mb):
    """园蛛型 20mm legs - orb abdomen patterned, 8 bent legs."""
    ceph = hexc('#6E5E4A'); abd = hexc('#8A6E4E'); dark = hexc('#4A3E32')
    ell(mb, (0, 0.006, -0.004), (0.003, 0.0028, 0.003), ceph, seed=1)   # cephalothorax
    ell(mb, (0, 0.008, 0.006), (0.0045, 0.0045, 0.0055), abd, seed=2)   # big orb abdomen
    # yellow cross spots on abdomen
    for i, zz in enumerate([0.003, 0.006, 0.009]):
        ell(mb, (0, 0.012, zz), (0.0008, 0.0004, 0.0008), hexc('#E8D88A'), seed=10 + i)
    # 8 legs: bent high then down
    for sx in (-1, 1):
        for li, zoff in enumerate([-0.006, -0.003, 0.0, 0.003]):
            hip = (sx * 0.002, 0.006, zoff)
            knee = (sx * (0.008 + li * 0.001), 0.012, zoff - 0.002)
            foot = (sx * (0.014 + li * 0.0015), 0.0, zoff - 0.005 - li * 0.001)
            tube(mb, hip, knee, 0.0006, 0.0004, dark)
            tube(mb, knee, foot, 0.0004, 0.0002, dark)


# ------------------------------------------------------------------ registry
SINGLE = {
    'locust': build_locust,
    'ladybug': build_ladybug,
    'longhorn': build_longhorn,
    'stagbeetle': build_stagbeetle,
    'rhinobeetle': build_rhinobeetle,
    'bee': build_bee,
    'mantis': build_mantis,
    'firefly': build_firefly,
    'cicada': build_cicada,
    'caterpillar': build_caterpillar,
    'aphid': build_aphid,
    'moth': build_moth,
    'spider': build_spider,
}


def export_one(name, builders, materials):
    """builders: list of (node_name, MeshBuilder). Single root empty parenting them."""
    L.remove_object_tree('IRoot')
    col = L.collection('insect_build')
    root = L.empty('IRoot', col)
    for node_name, mb in builders:
        obj = mb.build(node_name, materials, col, parent=root)
        obj.name = node_name
    path = os.path.join(OUT, f"{name}.glb")
    L.export_glb(root, path)
    print(f"  [{name}] tris={sum(b.tris for _, b in builders)}")


def main():
    mat = L.material('InsectVCol', rough=0.55, metal=0.05, double_sided=True)
    wing_mat = mat  # same material, transparency handled in three.js per-node if needed

    os.makedirs(OUT, exist_ok=True)
    for name, fn in SINGLE.items():
        mb = MeshBuilder()
        extra = fn(mb)
        export_one(name, [('Body', mb)], [mat])

    # butterfly: body + articulated wings (菜粉蝶 white)
    mb = MeshBuilder()
    wc, tc = build_butterfly(mb)
    wingL = wing_mesh(0.024, 0.02, 0.02, 0.016, wc, tc, True)
    # mirror wing mesh for right side: negate x
    wingR = MeshBuilder()
    wingR.merge(wingL, mtx=Matrix.Scale(-1, 4, (1, 0, 0)))
    export_one('butterfly', [('Body', mb), ('WingL', wingL), ('WingR', wingR)], [mat, wing_mat])

    # dragonfly: body + 4 wings as 2 articulated side nodes
    mb = MeshBuilder()
    wcol = build_dragonfly(mb)
    wl = MeshBuilder()
    # fore+hind wing on left, spread horizontally
    plate(wl, [(0.002, 0.012, 0.0), (0.038, 0.012, -0.006), (0.042, 0.012, 0.002), (0.004, 0.012, 0.004)], wcol)
    plate(wl, [(0.002, 0.012, 0.004), (0.034, 0.012, 0.008), (0.038, 0.012, 0.016), (0.004, 0.012, 0.008)], wcol)
    wr = MeshBuilder()
    wr.merge(wl, mtx=Matrix.Scale(-1, 4, (1, 0, 0)))
    export_one('dragonfly', [('Body', mb), ('WingL', wl), ('WingR', wr)], [mat, wing_mat])

    print("[insects] done")


main()
if SAVE:
    bpy.ops.wm.save_mainfile()
