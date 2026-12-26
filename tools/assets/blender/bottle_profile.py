# The shape of the square olive oil bottle as plain maths, so that it can be worked out and tested without
# Blender. Sizes are in millimetres; y is up, +z is the front and the base is at y = 0.
#
# Every part is a skin of rows, lofted from the bottom to the top. A row holds a point and its outward
# normal for each column, so the shading is that of the true surface, however coarse the faces are.
import math

# The whole bottle. bottle_oil_square.py checks the catalog's size against these.
WIDTH, DEPTH, HEIGHT = 58.0, 58.0, 275.0
HALF = WIDTH / 2

# The body, its heel and its base.
CORNER = 6.0  # radius of the upright corners
HEEL = 4.0  # radius of the bottom edge
PUSH_UP = 2.0  # how far the middle of the base goes up
PUSH_UP_RADIUS = 18.0

# The shoulder: a rounded dome from the square body to the round neck, with a hollow curve at its top.
SHOULDER_BOTTOM, SHOULDER_TOP = 188.0, 220.0
HOLLOW = 4.0  # radius of the hollow curve
TURN = math.radians(70)  # how far the dome has turned from upright where the hollow curve begins
RISE = 0.55  # how far up the dome stays near upright, as a share of its height
REACH = 11.0  # how far back from its top the dome keeps the slope of the hollow curve

# The neck and the ring on it. NECK_TOP is inside the cap.
NECK, NECK_TOP = 14.0, 253.0
BEAD, BEAD_BOTTOM, BEAD_TOP = 16.0, 244.0, 248.0
BEAD_BLEND = 0.6  # radius of the curve that runs the neck into the ring

# The cap, with upright grooves in its grip.
CAP = 15.75
CAP_BOTTOM, CAP_TOP, CAP_CUT = 251.0, HEIGHT, 1.2
GRIP_BOTTOM, GRIP_TOP = 255.0, 271.0
GROOVES, GROOVE = 72, 0.35  # how many, and how deep
# How far the floor of a groove takes to rise back to the ridges at each end. Short ends, as steep as they are
# deep, drew two rows of dark dots on the cap.
GROOVE_END = 3.0
# The angles in degrees of one pitch of the grip: ridge, side of the groove, floor, other side. The sides are
# wide, so that they lean 32 degrees and the grip is shaded smoothly: at this size sharp grooves drew as a
# barcode.
RIDGE, FLANK, FLOOR = 0.7, 2.0, 0.3

# The oil, inside the glass.
WALL = 3.0
OIL_BOTTOM, OIL_EDGE, OIL_TOP, OIL_CUT = 9.0, 5.0, 210.0, 1.0

LABEL_HALF, LABEL_BOTTOM, LABEL_TOP, LABEL_GAP = 22.0, 29.7, 148.5, 0.15

SIDE_POINTS, CORNER_POINTS = 16, 8  # on each side and on each corner of a ring
# How many steps each curve of the outline is cut into.
PUSH_UP_STEPS, HEEL_STEPS, DOME_STEPS, HOLLOW_STEPS = 6, 8, 16, 6
OIL_EDGE_STEPS, OIL_SHOULDER_STEPS = 8, 14
POINTS = 4 * (SIDE_POINTS + CORNER_POINTS)
SEAM = 80  # the ring point where a texture starts and ends, at the back

UP, DOWN = (0.0, 1.0, 0.0), (0.0, -1.0, 0.0)

# Where the dome meets the hollow curve, and the heights of the dome's curve.
MEET_RADIUS = NECK + HOLLOW * (1 - math.cos(TURN))
MEET_HEIGHT = SHOULDER_TOP - HOLLOW * math.sin(TURN)
DOME_HEIGHTS = (
    SHOULDER_BOTTOM,
    SHOULDER_BOTTOM + RISE * (MEET_HEIGHT - SHOULDER_BOTTOM),
    MEET_HEIGHT - REACH * math.cos(TURN),
    MEET_HEIGHT,
)


def _sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(a):
    size = math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
    return (a[0] / size, a[1] / size, a[2] / size)


def _solve(rising, target, low=0.0, high=1.0):
    """Where a rising function reaches the target, found by halving."""
    for _ in range(60):
        middle = (low + high) / 2
        if rising(middle) < target:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _bezier(controls, t):
    a, b, c, d = controls
    s = 1 - t
    return s**3 * a + 3 * s**2 * t * b + 3 * s * t**2 * c + t**3 * d


def _square(half, radius):
    """The points of a rounded square as (x, z, nx, nz), from the +x side towards +z, with the normals."""
    flat = half - radius
    side = [(half, -flat + 2 * flat * k / (SIDE_POINTS - 1), 1.0, 0.0) for k in range(SIDE_POINTS)]
    for k in range(1, CORNER_POINTS + 1):
        a = math.radians(90 * k / (CORNER_POINTS + 1))
        side.append((flat + radius * math.cos(a), flat + radius * math.sin(a), math.cos(a), math.sin(a)))
    points = []
    for _ in range(4):
        points += side
        side = [(-z, x, -nz, nx) for x, z, nx, nz in side]
    return points


def _square_radius(theta, half, radius):
    """How far from the axis the side of the rounded square is, in the direction theta."""
    a = abs((theta + math.pi / 4) % (math.pi / 2) - math.pi / 4)  # from the middle of the nearest side
    c, s = math.cos(a), math.sin(a)
    flat = half - radius
    if half * s <= flat * c:
        return half / c
    along = flat * (c + s)
    return along + math.sqrt(along * along - 2 * flat * flat + radius * radius)


def rounded_square_ring(half, radius):
    """The body's cross-section: 96 (x, z) points, the same pattern on each of the four sides."""
    return [(x, z) for x, z, _, _ in _square(half, radius)]


def _columns():
    """The directions from the axis of the body's ring points, which the shoulder and the neck follow."""
    return [math.atan2(z, x) for x, z in rounded_square_ring(HALF, CORNER)]


def _dome(theta, t):
    """A point of the shoulder's dome in the direction theta, from the body (t = 0) to the hollow curve (1)."""
    body = _square_radius(theta, HALF, CORNER)
    # The first two controls share the body's radius, so the dome starts upright, and every ring of it
    # is a blend of the rounded square and a circle.
    r = _bezier((body, body, MEET_RADIUS + REACH * math.sin(TURN), MEET_RADIUS), t)
    return (r * math.cos(theta), _bezier(DOME_HEIGHTS, t), r * math.sin(theta))


def _normal(surface, theta, t, step=1e-6):
    """The outward normal of surface(theta, t), measured from small steps along it and around it."""
    along = _sub(surface(theta, t + step), surface(theta, t - step))
    around = _sub(surface(theta + step, t), surface(theta - step, t))
    return _unit(_cross(along, around))


def shoulder_ring(height_mm):
    """The 96 (x, z) points of the cross-section at a height from 188 to 220."""
    if not SHOULDER_BOTTOM <= height_mm <= SHOULDER_TOP:
        raise ValueError(f'The shoulder runs from {SHOULDER_BOTTOM} to {SHOULDER_TOP}, not to {height_mm}')
    if height_mm <= MEET_HEIGHT:
        t = _solve(lambda t: _bezier(DOME_HEIGHTS, t), height_mm)
        return [(x, z) for x, _, z in (_dome(theta, t) for theta in _columns())]
    r = NECK + HOLLOW - math.sqrt(HOLLOW**2 - (SHOULDER_TOP - height_mm) ** 2)
    return [(r * math.cos(theta), r * math.sin(theta)) for theta in _columns()]


class Mesh:
    """A part as plain lists: points, faces as point numbers (counter-clockwise seen from outside), and for
    each corner of each face its normal and its texture coordinate (v = 0 at the bottom of the picture)."""

    def __init__(self):
        self.positions, self.faces, self.normals, self.uvs = [], [], [], []
        self._numbers = {}

    def _number(self, point):
        point = tuple(0.0 if abs(c) < 1e-9 else c for c in point)
        key = tuple(round(c, 6) for c in point)
        if key not in self._numbers:
            self._numbers[key] = len(self.positions)
            self.positions.append(point)
        return self._numbers[key]

    def face(self, corners):
        """Adds a face from (point, normal, uv) corners. Corners that fall on one point are merged."""
        numbered = [(self._number(point), normal, uv) for point, normal, uv in corners]
        kept = [c for i, c in enumerate(numbered) if c[0] != numbered[i - 1][0]]
        if len(kept) >= 3:
            self.faces.append(tuple(c[0] for c in kept))
            self.normals.append([c[1] for c in kept])
            self.uvs.append([c[2] for c in kept])

    def hard_edges(self):
        """The edges, as (low, high) point numbers, whose two faces do not share their normals."""
        sides = {}
        for face, normals in zip(self.faces, self.normals):
            at = dict(zip(face, normals))
            for a, b in zip(face, face[1:] + face[:1]):
                sides.setdefault((min(a, b), max(a, b)), []).append(at)
        return {
            edge
            for edge, faces in sides.items()
            if len(faces) == 2 and any(math.dist(faces[0][v], faces[1][v]) > 0.01 for v in edge)
        }


def _loft(mesh, rows, uv):
    """Adds the faces between rows. A row has a (point, normal) for each column; a row of one is a centre
    point. Rows run from the bottom centre outwards and up to the top centre, so every face looks outwards.
    uv(row, column) gives the texture coordinate; the last face ends at column n, not 0, so that the picture
    does not run backwards there."""
    count = max(len(row) for row in rows)
    for j, (low, high) in enumerate(zip(rows, rows[1:])):
        for i in range(count):
            corners = []
            for row, r, column in ((low, j, i), (high, j + 1, i), (high, j + 1, i + 1), (low, j, i + 1)):
                if len(row) == 1:
                    corners.append((*row[0], uv(r, i + 0.5)))
                else:
                    corners.append((*row[column % count], uv(r, column)))
            mesh.face(corners)


def _circle(angles, radius, y, out, up):
    """A row on a circle; its normals lean `out` from the axis and `up`."""
    return [
        ((radius * math.cos(a), y, radius * math.sin(a)), (out * math.cos(a), up, out * math.sin(a)))
        for a in angles
    ]


def _unwrap(mesh, patches):
    """Lofts patches of rows with the same columns as the body ring. u goes once round from the back and v
    runs along the outline from the bottom centre to the top centre."""
    patches = [[row if len(row) == 1 else row[SEAM:] + row[:SEAM] for row in rows] for rows in patches]
    outline = [row[0][0] for rows in patches for row in rows]
    travelled = [0.0]
    for a, b in zip(outline, outline[1:]):
        travelled.append(travelled[-1] + math.dist(a, b))
    start = 0
    for rows in patches:
        v = [d / travelled[-1] for d in travelled[start : start + len(rows)]]
        _loft(mesh, rows, lambda j, i, v=v: (1 - i / POINTS, v[j]))
        start += len(rows)


def _push_up(theta, r):
    """A point of the pushed-up middle of the base, r from the axis, with its downward normal."""
    s = r / PUSH_UP_RADIUS
    slope = -4 * PUSH_UP * s * (1 - s * s) / PUSH_UP_RADIUS
    c, n = math.cos(theta), math.sin(theta)
    return (r * c, PUSH_UP * (1 - s * s) ** 2, r * n), _unit((slope * c, -1.0, slope * n))


def _neck_rows(angles):
    """The neck and its ring, from the top of the shoulder to the top of the neck."""
    bulge = BEAD - NECK - BEAD_BLEND  # the two curves of the ring add up to half its height
    centre, middle = NECK + BEAD_BLEND, (BEAD_BOTTOM + BEAD_TOP) / 2
    rows = [_circle(angles, NECK, BEAD_BOTTOM, 1.0, 0.0)]
    # Each arc: centre height, radius, first and last angle, steps, and -1 where the curve is hollow.
    for height, radius, first, last, steps, side in (
        (BEAD_BOTTOM, BEAD_BLEND, 180, 90, 3, -1),
        (middle, bulge, -90, 0, 6, 1),
        (middle, bulge, 0, 90, 6, 1),
        (BEAD_TOP, BEAD_BLEND, -90, -180, 3, -1),
    ):
        for k in range(1, steps + 1):
            a = math.radians(first + (last - first) * k / steps)
            r, y = centre + radius * math.cos(a), height + radius * math.sin(a)
            rows.append(_circle(angles, r, y, side * math.cos(a), side * math.sin(a)))
    rows.append(_circle(angles, NECK, NECK_TOP, 1.0, 0.0))
    return rows


def glass_mesh():
    """The outer surface of the glass as one closed skin, from the pushed-up base to the top of the neck."""
    body = _square(HALF, CORNER)
    columns = _columns()
    foot = _square(HALF - HEEL, CORNER - HEEL)  # where the bottle stands
    rows = [[((0.0, PUSH_UP, 0.0), DOWN)]]
    for k in range(1, PUSH_UP_STEPS + 1):
        rows.append([_push_up(math.atan2(z, x), PUSH_UP_RADIUS * k / PUSH_UP_STEPS) for x, z, _, _ in foot])
    rows.append([((x, 0.0, z), DOWN) for x, z, _, _ in foot])
    # The heel: from flat (90 degrees) to upright (0).
    for k in range(1, HEEL_STEPS + 1):
        a = math.radians(90 * (1 - k / HEEL_STEPS))
        inset, y = HEEL * (1 - math.cos(a)), HEEL - HEEL * math.sin(a)
        ring = _square(HALF - inset, CORNER - inset)
        rows.append([((x, y, z), (nx * math.cos(a), -math.sin(a), nz * math.cos(a))) for x, z, nx, nz in ring])
    rows.append([((x, SHOULDER_BOTTOM, z), (nx, 0.0, nz)) for x, z, nx, nz in body])
    for k in range(1, DOME_STEPS + 1):
        t = k / DOME_STEPS
        rows.append([(_dome(theta, t), _normal(_dome, theta, t)) for theta in columns])
    for k in range(1, HOLLOW_STEPS + 1):
        a = TURN * (1 - k / HOLLOW_STEPS)
        r, y = NECK + HOLLOW * (1 - math.cos(a)), SHOULDER_TOP - HOLLOW * math.sin(a)
        rows.append(_circle(columns, r, y, math.cos(a), math.sin(a)))
    rows += _neck_rows(columns)
    # The top of the neck is flat, so its edge is hard. The cap hides it.
    top = [_circle(columns, NECK, NECK_TOP, 0.0, 1.0), [((0.0, NECK_TOP, 0.0), UP)]]

    mesh = Mesh()
    _unwrap(mesh, [rows, top])
    return mesh


def _oil_edge_ring(a):
    """The points of the oil's inner bottom edge at the angle a from upright, and the ring's direction at each."""
    inset = OIL_EDGE * (1 - math.cos(a))
    # The corners go from the wall's radius to 1 mm less at the floor: they cannot be rounder than that.
    ring = _square(HALF - WALL - inset, CORNER - WALL - inset / OIL_EDGE)
    y = OIL_BOTTOM + OIL_EDGE - OIL_EDGE * math.sin(a)
    return [(x, y, z) for x, z, _, _ in ring], [(-nz, 0.0, nx) for _, _, nx, nz in ring]


def _oil_edge_row(a, step=1e-6):
    points, tangents = _oil_edge_ring(a)
    below, above = _oil_edge_ring(a + step)[0], _oil_edge_ring(a - step)[0]
    return [(p, _unit(_cross(_sub(up, down), around))) for p, down, up, around in zip(points, below, above, tangents)]


def _oil_side(theta, t):
    """The oil's side in the shoulder: 3 inside the glass along the glass's normal, with that normal."""
    point, normal = _dome(theta, t), _normal(_dome, theta, t)
    return _sub(point, tuple(WALL * c for c in normal)), normal


def liquid_mesh():
    """The oil: 3 inside the glass, with a rounded bottom edge and a flat top with its edge cut."""
    columns = _columns()
    wall = _square(HALF - WALL, CORNER - WALL)
    rows = [[((0.0, OIL_BOTTOM, 0.0), DOWN)]]
    rows += [_oil_edge_row(math.radians(90 * (1 - k / OIL_EDGE_STEPS))) for k in range(OIL_EDGE_STEPS + 1)]
    rows.append([((x, SHOULDER_BOTTOM, z), (nx, 0.0, nz)) for x, z, nx, nz in wall])

    # In the shoulder each column has its own height: it reaches the flat top at its own t.
    tops = [_solve(lambda t: _oil_side(theta, t)[0][1], OIL_TOP) for theta in columns]
    cuts = []
    for theta, top in zip(columns, tops):
        edge = _oil_side(theta, top)[0]
        cuts.append(_solve(lambda t: -math.dist(_oil_side(theta, t)[0], edge), -OIL_CUT, 0.0, top))
    for k in range(1, OIL_SHOULDER_STEPS + 1):
        rows.append([_oil_side(theta, cut * k / OIL_SHOULDER_STEPS) for theta, cut in zip(columns, cuts)])

    # The cut: from the side up to the flat top, 1 mm in from where they would meet.
    low = [point for point, _ in rows[-1]]
    high = []
    for theta, top in zip(columns, tops):
        (x, _, z), normal = _oil_side(theta, top)
        out = _unit((normal[0], 0.0, normal[2]))
        high.append((x - OIL_CUT * out[0], OIL_TOP, z - OIL_CUT * out[2]))
    normals = []
    for i in range(POINTS):
        before, after = i - 1, (i + 1) % POINTS
        around = _sub(tuple(map(sum, zip(low[after], high[after]))), tuple(map(sum, zip(low[before], high[before]))))
        normals.append(_unit(_cross(_sub(high[i], low[i]), around)))
    cut = [list(zip(low, normals)), list(zip(high, normals))]
    top = [[(point, UP) for point in high], [((0.0, OIL_TOP, 0.0), UP)]]

    mesh = Mesh()
    _unwrap(mesh, [rows, cut, top])
    return mesh


def label_strip():
    """The label's cross-section from left to right as (x, z, u): flat, just in front of the front face."""
    z = DEPTH / 2 + LABEL_GAP
    return [(-LABEL_HALF, z, 0.0), (LABEL_HALF, z, 1.0)]


def label_mesh():
    mesh = Mesh()
    front = (0.0, 0.0, 1.0)
    strip = label_strip()
    for (x0, z0, u0), (x1, z1, u1) in zip(strip, strip[1:]):
        mesh.face(
            [
                ((x0, LABEL_BOTTOM, z0), front, (u0, 0.0)),
                ((x1, LABEL_BOTTOM, z1), front, (u1, 0.0)),
                ((x1, LABEL_TOP, z1), front, (u1, 1.0)),
                ((x0, LABEL_TOP, z0), front, (u0, 1.0)),
            ]
        )
    return mesh


def _grip_columns():
    """The (angle, radius) of each column of the cap, from the back, where its texture starts. Each pitch of
    the grip has a ridge, a groove side, a groove floor and a side; a ridge faces the front."""
    columns = []
    for k in range(GROOVES):
        ridge = 90 + 360 * k / GROOVES - RIDGE / 2
        for offset, radius in (
            (0.0, CAP),
            (RIDGE, CAP),
            (RIDGE + FLANK, CAP - GROOVE),
            (RIDGE + FLANK + FLOOR, CAP - GROOVE),
        ):
            columns.append((ridge + offset, radius))
    # Start just after the middle of the back ridge, at 270 degrees, and keep the angles rising.
    start = min(range(len(columns)), key=lambda i: (columns[i][0] - 270) % 360)
    turned = columns[start:] + [(a + 360, r) for a, r in columns[:start]]
    return [(math.radians(a), r) for a, r in turned]


def cap_mesh():
    """The cap: a flat underside, a smooth skirt, the grooved grip, and a flat top with its edge cut."""
    columns = _grip_columns()
    angles = [a for a, _ in columns]
    count = len(columns)
    mesh = Mesh()

    def around(i):
        """u at column i, once round from the back, rising to the right of someone who faces the front."""
        # The share of the turn first, then whole turns, so that the wrap lands on exactly 0.
        return 1 - ((angles[i % count] - angles[0]) / (2 * math.pi) + i // count)

    def height(y):
        return (y - CAP_BOTTOM) / (CAP_TOP - CAP_BOTTOM)

    def side(rows):
        _loft(mesh, rows, lambda j, i: (around(int(i)), height(rows[j][0][0][1])))

    def disc(rows, flip):
        """A flat end. Its picture is laid flat over it: flip is -1 to see it from above, 1 from below."""

        def seen(j, i):
            x, _, z = rows[j][int(i) % len(rows[j])][0]
            return (0.5 + x / (2 * CAP), 0.5 + flip * z / (2 * CAP))

        _loft(mesh, rows, seen)

    def smooth(radius, y, out=1.0, up=0.0):
        return _circle(angles, radius, y, out, up)

    # Half the lean of a groove's side, shaded a third softer than it is cut: at this size the full contrast rippled.
    lean_side = 0.65 * math.atan2(GROOVE, CAP * math.radians(FLANK)) / 2
    lean_end = math.atan2(GROOVE, GROOVE_END) / 2  # half the lean of the end of a floor

    def normal(a, side, up):
        """A normal at the angle a, leaning `side` around the cap and `up`."""
        out = math.cos(up)
        return (
            out * (math.cos(side) * math.cos(a) - math.sin(side) * math.sin(a)),
            math.sin(up),
            out * (math.cos(side) * math.sin(a) + math.sin(side) * math.cos(a)),
        )

    def grip(y, up=None):
        """A row of the grip. Without `up` it is where the grooves have faded out: a plain circle. With it,
        the grooves are at their depth, each corner's normal halfway between the faces that meet there, and the
        floors' normals leaning `up` towards the end of the groove."""
        if up is None:
            return smooth(CAP, y)
        row = []
        for i, (a, r) in enumerate(columns):
            # On the side that goes down into a groove the normal leans on around, on the other side back.
            deep, after, before = r < CAP, columns[(i + 1) % count][1], columns[i - 1][1]
            down = before == CAP if deep else after < CAP
            row.append(((r * math.cos(a), y, r * math.sin(a)), normal(a, lean_side if down else -lean_side, up if deep else 0.0)))
        return row

    def band(low, high, bottom, top):
        """One strip of the grip between two rows."""
        for i in range(count):
            k = (i + 1) % count
            corners = [
                (*low[i], (around(i), height(bottom))),
                (*high[i], (around(i), height(top))),
                (*high[k], (around(i + 1), height(top))),
                (*low[k], (around(i + 1), height(bottom))),
            ]
            radii = [round(math.hypot(c[0][0], c[0][2]), 6) for c in corners]
            if len(set(radii)) == 1:
                mesh.face(corners)
                continue
            # A bent face at the end of a groove, as two triangles. Their shared edge runs from the ridge at the
            # faded end to the floor, mirrored on the two sides, so that a groove's end comes to a point.
            faded_below = radii[0] == radii[3] == round(CAP, 6)
            ridge_first = (radii[1] if faded_below else radii[0]) == round(CAP, 6)
            if faded_below == ridge_first:
                mesh.face(corners[:3])
                mesh.face([corners[0], corners[2], corners[3]])
            else:
                mesh.face([corners[0], corners[1], corners[3]])
                mesh.face(corners[1:])

    disc([[((0.0, CAP_BOTTOM, 0.0), DOWN)], _circle(angles, CAP, CAP_BOTTOM, 0.0, -1.0)], 1)
    side([smooth(CAP, CAP_BOTTOM), smooth(CAP, GRIP_BOTTOM)])
    heights = (GRIP_BOTTOM, GRIP_BOTTOM + GROOVE_END, GRIP_TOP - GROOVE_END, GRIP_TOP)
    rows = [grip(heights[0]), grip(heights[1], lean_end), grip(heights[2], -lean_end), grip(heights[3])]
    for (low, high), (bottom, top) in zip(zip(rows, rows[1:]), zip(heights, heights[1:])):
        band(low, high, bottom, top)
    side([smooth(CAP, GRIP_TOP), smooth(CAP, CAP_TOP - CAP_CUT)])
    lean = math.sqrt(0.5)
    side([smooth(CAP, CAP_TOP - CAP_CUT, lean, lean), smooth(CAP - CAP_CUT, CAP_TOP, lean, lean)])
    disc([_circle(angles, CAP - CAP_CUT, CAP_TOP, 0.0, 1.0), [((0.0, CAP_TOP, 0.0), UP)]], -1)
    return mesh
