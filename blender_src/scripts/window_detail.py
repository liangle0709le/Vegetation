"""Build painted sash profiles and projecting stone sills around village windows."""
import numpy as np


def window_joinery(pane, outward):
    """Return coloured faces around a rectangular, vertical pane in Blender metres."""
    points = np.asarray(pane, dtype=float)
    normal = np.asarray(outward, dtype=float).copy()
    normal[2] = 0
    normal /= np.linalg.norm(normal)
    up = np.array([0., 0., 1.])
    right = np.cross(up, normal)
    center = points.mean(axis=0)
    width = np.ptp(points @ right)
    height = np.ptp(points[:, 2])
    x, z = width / 2, height / 2
    sash = (.115, .105, .088, 1.0)
    sill = (.37, .36, .32, 1.0)
    rim = .055
    crossbar = .035
    # Bounds in the pane plane, followed by projection in front of the glass.
    profiles = [
        (-x-rim, -x, -z, z+rim, .045, sash),
        (x, x+rim, -z, z+rim, .045, sash),
        (-x, x, z, z+rim, .045, sash),
        (-x, x, -z, -z+rim, .045, sash),
        (-crossbar/2, crossbar/2, -z+rim, z, .026, sash),
        (-x, x, height*.16, height*.16+crossbar, .031, sash),
        (-x-.11, x+.11, -z-.095, -z, .15, sill),
    ]
    vertices, faces, colours = [], [], []
    for left, right_edge, lower, upper, depth, colour in profiles:
        start = len(vertices)
        for offset in (.004, depth):
            for u, v in ((left, lower), (right_edge, lower), (right_edge, upper), (left, upper)):
                vertices.append((center + right*u + up*v + normal*offset).tolist())
                colours.append(colour)
        # Back is hidden by plaster or glass. Front and four returns are visible at oblique angles.
        for quad in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            faces.append(tuple(start + i for i in quad))
    return vertices, faces, colours
