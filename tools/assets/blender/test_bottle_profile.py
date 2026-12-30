# Checks the bottle's shape without Blender. Run from the repository root:
#   python3 -B -m unittest discover -s tools/assets/blender -p 'test_*.py'
# Sizes are in millimetres; y is up and +z is the front.
import math
import unittest

from bottle_profile import (
    cap_mesh,
    glass_mesh,
    label_mesh,
    label_strip,
    liquid_mesh,
    rounded_square_ring,
    shoulder_ring,
)


def sub(a, b):
    return tuple(p - q for p, q in zip(a, b))


def dot(a, b):
    return sum(p * q for p, q in zip(a, b))


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def unit(a):
    size = math.sqrt(dot(a, a))
    return tuple(p / size for p in a)


def angle(a, b):
    return math.degrees(math.acos(max(-1.0, min(1.0, dot(a, b)))))


def corners(mesh, face):
    return [mesh.positions[i] for i in mesh.faces[face]]


def face_normal(points):
    """The direction a flat or slightly twisted face points in (Newell's method)."""
    total = [0.0, 0.0, 0.0]
    for a, b in zip(points, points[1:] + points[:1]):
        total[0] += (a[1] - b[1]) * (a[2] + b[2])
        total[1] += (a[2] - b[2]) * (a[0] + b[0])
        total[2] += (a[0] - b[0]) * (a[1] + b[1])
    return unit(total)


def triangles(mesh):
    for face in mesh.faces:
        for i in range(1, len(face) - 1):
            yield mesh.positions[face[0]], mesh.positions[face[i]], mesh.positions[face[i + 1]]


def edges(mesh):
    """Every edge as {(low vertex, high vertex): [face, ...]}."""
    found = {}
    for f, face in enumerate(mesh.faces):
        for a, b in zip(face, face[1:] + face[:1]):
            found.setdefault((min(a, b), max(a, b)), []).append(f)
    return found


def normal_at(mesh, face, vertex):
    return mesh.normals[face][mesh.faces[face].index(vertex)]


def is_hard(mesh, edge, faces):
    first, second = faces
    return any(angle(normal_at(mesh, first, v), normal_at(mesh, second, v)) > 1.0 for v in edge)


def at_height(mesh, low, high):
    return [p for p in mesh.positions if low - 1e-6 <= p[1] <= high + 1e-6]


def radius(p):
    return math.hypot(p[0], p[2])


def distance_to_triangle(p, a, b, c):
    """The shortest distance from a point to a triangle (Ericson, Real-Time Collision Detection, 5.1.5)."""
    ab, ac, ap = sub(b, a), sub(c, a), sub(p, a)
    d1, d2 = dot(ab, ap), dot(ac, ap)
    if d1 <= 0 and d2 <= 0:
        return math.dist(p, a)
    bp = sub(p, b)
    d3, d4 = dot(ab, bp), dot(ac, bp)
    if d3 >= 0 and d4 <= d3:
        return math.dist(p, b)
    vc = d1 * d4 - d3 * d2
    if vc <= 0 and d1 >= 0 and d3 <= 0:
        v = d1 / (d1 - d3)
        return math.dist(p, tuple(q + v * e for q, e in zip(a, ab)))
    cp = sub(p, c)
    d5, d6 = dot(ab, cp), dot(ac, cp)
    if d6 >= 0 and d5 <= d6:
        return math.dist(p, c)
    vb = d5 * d2 - d1 * d6
    if vb <= 0 and d2 >= 0 and d6 <= 0:
        w = d2 / (d2 - d6)
        return math.dist(p, tuple(q + w * e for q, e in zip(a, ac)))
    va = d3 * d6 - d5 * d4
    if va <= 0 and d4 - d3 >= 0 and d5 - d6 >= 0:
        w = (d4 - d3) / ((d4 - d3) + (d5 - d6))
        return math.dist(p, tuple(q + w * e for q, e in zip(b, sub(c, b))))
    total = va + vb + vc
    v, w = vb / total, vc / total
    return math.dist(p, tuple(q + v * e1 + w * e2 for q, e1, e2 in zip(a, ab, ac)))


class RingTests(unittest.TestCase):
    def test_ring_has_96_points_inside_the_square(self):
        ring = rounded_square_ring(half=29.0, radius=6.0)
        self.assertEqual(len(ring), 96)
        self.assertAlmostEqual(max(x for x, z in ring), 29.0, places=6)
        self.assertTrue(all(abs(x) <= 29.0 + 1e-9 and abs(z) <= 29.0 + 1e-9 for x, z in ring))

    def test_ring_is_the_same_on_all_four_sides(self):
        ring = rounded_square_ring(half=29.0, radius=6.0)
        for i in range(24):
            x, z = ring[i]
            x2, z2 = ring[i + 24]
            self.assertAlmostEqual(x2, -z, places=9)
            self.assertAlmostEqual(z2, x, places=9)

    def test_ring_has_16_points_on_a_flat_side_and_8_on_a_corner(self):
        ring = rounded_square_ring(half=29.0, radius=6.0)
        side, corner = ring[:16], ring[16:24]
        for x, z in side:
            self.assertAlmostEqual(x, 29.0, places=9)
        self.assertAlmostEqual(side[0][1], -23.0, places=9)
        self.assertAlmostEqual(side[-1][1], 23.0, places=9)
        for x, z in corner:
            self.assertAlmostEqual(math.hypot(x - 23.0, z - 23.0), 6.0, places=9)


class ShoulderRingTests(unittest.TestCase):
    def test_shoulder_ends_as_a_circle(self):
        ring = shoulder_ring(height_mm=220.0)
        for x, z in ring:
            self.assertAlmostEqual(math.hypot(x, z), 14.0, places=6)

    def test_shoulder_only_gets_narrower(self):
        widths = [max(x for x, z in shoulder_ring(h)) for h in (188, 196, 204, 212, 220)]
        self.assertEqual(widths, sorted(widths, reverse=True))

    def test_shoulder_starts_as_the_body(self):
        for found, expected in zip(shoulder_ring(188.0), rounded_square_ring(29.0, 6.0), strict=True):
            self.assertAlmostEqual(found[0], expected[0], places=6)
            self.assertAlmostEqual(found[1], expected[1], places=6)

    def test_shoulder_is_the_same_on_all_four_sides(self):
        ring = shoulder_ring(204.0)
        for i in range(24):
            self.assertAlmostEqual(ring[i + 24][0], -ring[i][1], places=6)
            self.assertAlmostEqual(ring[i + 24][1], ring[i][0], places=6)

    def test_shoulder_is_a_rounded_dome(self):
        # Seen from the front, the side turns inwards faster and faster until the hollow curve begins.
        widths = [max(x for x, z in shoulder_ring(h)) for h in range(188, 216)]
        steps = [b - a for a, b in zip(widths, widths[1:])]
        self.assertTrue(all(b <= a + 1e-9 for a, b in zip(steps, steps[1:])), steps)

    def test_shoulder_meets_the_neck_in_a_hollow_curve_of_radius_4(self):
        for height in (217.0, 218.0, 219.0, 219.9):
            for x, z in shoulder_ring(height):
                self.assertAlmostEqual(math.hypot(math.hypot(x, z) - 18.0, height - 220.0), 4.0, places=6)


class GlassTests(unittest.TestCase):
    def setUp(self):
        self.mesh = glass_mesh()

    def test_it_is_58_wide_and_deep_and_stands_on_zero(self):
        for axis, low, high in ((0, -29.0, 29.0), (1, 0.0, 253.0), (2, -29.0, 29.0)):
            values = [p[axis] for p in self.mesh.positions]
            self.assertAlmostEqual(min(values), low, places=6)
            self.assertAlmostEqual(max(values), high, places=6)

    def test_the_heel_is_rounded_at_radius_4(self):
        # Only the outer wall: the pushed-up middle of the base has points at these heights too.
        heights = sorted({round(p[1], 6) for p in self.mesh.positions if p[1] < 4.0 - 1e-6 and radius(p) > 20.0})
        rounded = [h for h in heights if h > 1e-6]
        self.assertGreaterEqual(len(rounded), 4)
        for height in rounded:
            widest = max(p[0] for p in at_height(self.mesh, height, height))
            self.assertAlmostEqual(widest, 25.0 + math.sqrt(16.0 - (4.0 - height) ** 2), places=5)

    def test_the_middle_of_the_base_is_pushed_up_by_2(self):
        centre = [p[1] for p in self.mesh.positions if radius(p) < 1e-6 and p[1] < 100]
        self.assertEqual(len(centre), 1)
        self.assertAlmostEqual(centre[0], 2.0, places=6)
        # The widest ring at the very bottom is where the bottle stands.
        self.assertAlmostEqual(max(p[0] for p in at_height(self.mesh, 0.0, 0.0)), 25.0, places=6)

    def test_the_body_is_the_rounded_square_from_4_to_188(self):
        expected = sorted((round(x, 6), round(z, 6)) for x, z in rounded_square_ring(29.0, 6.0))
        for height in (4.0, 188.0):
            ring = sorted((round(p[0], 6), round(p[2], 6)) for p in at_height(self.mesh, height, height))
            self.assertEqual(ring, expected)

    def test_the_neck_is_28_wide_with_a_ring_of_32(self):
        for low, high in ((220.0, 244.0), (248.0, 253.0)):
            for p in at_height(self.mesh, low, high):
                if radius(p) > 1e-6:
                    self.assertAlmostEqual(radius(p), 14.0, places=6)
        bead = at_height(self.mesh, 244.0001, 247.9999)
        self.assertTrue(all(14.0 < radius(p) <= 16.0 + 1e-6 for p in bead))
        widest = max(bead, key=radius)
        self.assertAlmostEqual(radius(widest), 16.0, places=6)
        self.assertAlmostEqual(widest[1], 246.0, places=6)

    def test_the_only_hard_edge_is_the_top_of_the_neck(self):
        for edge, faces in edges(self.mesh).items():
            if is_hard(self.mesh, edge, faces):
                for vertex in edge:
                    self.assertAlmostEqual(self.mesh.positions[vertex][1], 253.0, places=6)

    def test_the_shoulder_has_no_crease(self):
        for edge, (first, second) in edges(self.mesh).items():
            heights = [self.mesh.positions[v][1] for v in edge]
            if min(heights) >= 188.0 and max(heights) <= 220.0:
                turn = angle(face_normal(corners(self.mesh, first)), face_normal(corners(self.mesh, second)))
                self.assertLess(turn, 12.0, f'at {heights}')


class OilTests(unittest.TestCase):
    def setUp(self):
        self.mesh = liquid_mesh()

    def test_the_bottom_is_at_9_with_an_inner_edge_of_radius_5(self):
        self.assertAlmostEqual(min(p[1] for p in self.mesh.positions), 9.0, places=6)
        heights = sorted({round(p[1], 6) for p in self.mesh.positions if 9.0 + 1e-6 < p[1] < 14.0})
        self.assertGreaterEqual(len(heights), 4)
        for height in heights:
            widest = max(p[0] for p in at_height(self.mesh, height, height))
            self.assertAlmostEqual(widest, 21.0 + math.sqrt(25.0 - (14.0 - height) ** 2), places=5)

    def test_it_stays_3_inside_the_glass(self):
        glass = []
        for a, b, c in triangles(glass_mesh()):
            low = [min(p[i] for p in (a, b, c)) - 4.0 for i in range(3)]
            high = [max(p[i] for p in (a, b, c)) + 4.0 for i in range(3)]
            glass.append((low, high, a, b, c))
        side = [p for p in self.mesh.positions if 14.0 <= p[1] <= 208.5]
        self.assertTrue(any(p[1] > 188.0 for p in side), 'the oil reaches into the shoulder')
        for p in side:
            near = [distance_to_triangle(p, a, b, c) for low, high, a, b, c in glass
                    if all(low[i] <= p[i] <= high[i] for i in range(3))]
            self.assertAlmostEqual(min(near), 3.0, delta=0.1, msg=f'at {p}')
        self.assertAlmostEqual(max(p[0] for p in self.mesh.positions), 26.0, places=6)

    def test_the_top_is_flat_at_210_with_its_edge_cut_at_1(self):
        self.assertAlmostEqual(max(p[1] for p in self.mesh.positions), 210.0, places=6)
        top = [f for f, face in enumerate(self.mesh.faces) if all(p[1] > 210.0 - 1e-6 for p in corners(self.mesh, f))]
        self.assertEqual(len(top), 96)
        for f in top:
            for n in self.mesh.normals[f]:
                self.assertAlmostEqual(n[1], 1.0, places=6)
        rim = {v for f in top for v in self.mesh.faces[f] if radius(self.mesh.positions[v]) > 1e-6}
        # One edge goes down from each point of the rim: across the cut to the side.
        cut = {}
        for a, b in edges(self.mesh):
            if (a in rim) != (b in rim):
                outer, inner = (a, b) if b in rim else (b, a)
                if radius(self.mesh.positions[outer]) > 1e-6:
                    cut[outer] = self.mesh.positions[inner]
        self.assertEqual(len(cut), 96)
        sides = [f for f, face in enumerate(self.mesh.faces) if all(p[1] < 209.999 for p in corners(self.mesh, f))]
        for low, above in cut.items():
            below = self.mesh.positions[low]
            normal = normal_at(self.mesh, next(f for f in sides if low in self.mesh.faces[f]), low)
            # The cut takes 1 mm off the side and 1 mm off the top. normal[1] is the sine of the side's lean.
            self.assertAlmostEqual(above[1] - below[1], math.sqrt(1 - normal[1] ** 2), delta=0.05)
            self.assertAlmostEqual(math.dist(above, below), math.sqrt(2 + 2 * normal[1]), delta=0.05)

    def test_the_only_hard_edges_are_at_the_cut_top(self):
        for edge, faces in edges(self.mesh).items():
            if is_hard(self.mesh, edge, faces):
                for vertex in edge:
                    self.assertGreaterEqual(self.mesh.positions[vertex][1], 208.5)


class CapTests(unittest.TestCase):
    def setUp(self):
        self.mesh = cap_mesh()

    def test_it_is_31_5_wide_from_251_to_275_with_its_top_edge_cut_at_1_2(self):
        heights = [p[1] for p in self.mesh.positions]
        self.assertAlmostEqual(min(heights), 251.0, places=6)
        self.assertAlmostEqual(max(heights), 275.0, places=6)
        self.assertAlmostEqual(max(radius(p) for p in self.mesh.positions), 15.75, places=6)
        self.assertAlmostEqual(max(radius(p) for p in at_height(self.mesh, 275.0, 275.0)), 14.55, places=6)
        self.assertAlmostEqual(max(radius(p) for p in at_height(self.mesh, 273.8, 273.8)), 15.75, places=6)

    def test_the_underside_is_a_flat_disc_at_251(self):
        under = [f for f in range(len(self.mesh.faces))
                 if all(abs(p[1] - 251.0) < 1e-6 for p in corners(self.mesh, f))]
        area = 0.0
        for f in under:
            a, b, c = corners(self.mesh, f)[:3]
            doubled = cross(sub(b, a), sub(c, a))
            area += math.sqrt(dot(doubled, doubled)) / 2
            for n in self.mesh.normals[f]:
                self.assertAlmostEqual(n[1], -1.0, places=6)
        self.assertAlmostEqual(area, math.pi * 15.75**2, delta=0.5)

    def test_it_has_72_upright_grooves_0_35_deep(self):
        # The grip runs from 255 to 271, and each groove slopes in and out over 3: gentle enough that its ends
        # show no row of dark dots.
        heights = sorted({round(p[1], 6) for p in self.mesh.positions})
        self.assertEqual(heights, [251.0, 255.0, 258.0, 268.0, 271.0, 273.8, 275.0])
        band = [258.0, 268.0]
        for height in band:
            ring = at_height(self.mesh, height, height)
            angles = {round(math.atan2(p[2], p[0]), 9): round(radius(p), 6) for p in ring}
            ordered = [angles[a] for a in sorted(angles)]
            self.assertEqual(sorted(set(ordered)), [15.4, 15.75])
            starts = sum(1 for before, r in zip(ordered[-1:] + ordered, ordered) if r == 15.4 and before == 15.75)
            self.assertEqual(starts, 72)
        low, high = [sorted((round(p[0], 6), round(p[2], 6)) for p in at_height(self.mesh, h, h)) for h in band]
        self.assertEqual(low, high)

    def test_its_texture_goes_once_around_from_bottom_to_top(self):
        front, right, left = [], [], []
        for f, face in enumerate(self.mesh.faces):
            for v, (u, value) in zip(face, self.mesh.uvs[f]):
                x, y, z = self.mesh.positions[v]
                if 251.0 + 1e-6 < y < 275.0 - 1e-6 or (radius((x, y, z)) > 15.7 and abs(y - 251.0) > 1e-6):
                    self.assertAlmostEqual(value, (y - 251.0) / 24.0, places=6)
                if abs(y - 255.0) < 1e-6:
                    if z > 0 and abs(x) < 0.5:
                        front.append(u)
                    if x > 0 and abs(z) < 0.5:
                        right.append(u)
                    if x < 0 and abs(z) < 0.5:
                        left.append(u)
        self.assertAlmostEqual(sum(front) / len(front), 0.5, delta=0.01)
        self.assertAlmostEqual(sum(right) / len(right), 0.75, delta=0.01)
        self.assertAlmostEqual(sum(left) / len(left), 0.25, delta=0.01)


class LabelTests(unittest.TestCase):
    def test_label_strip_is_44_wide_and_stays_on_the_flat_face(self):
        strip = label_strip()  # list of (x, z, u)
        self.assertAlmostEqual(strip[0][0], -22.0, places=6)
        self.assertAlmostEqual(strip[-1][0], 22.0, places=6)
        self.assertEqual((strip[0][2], strip[-1][2]), (0.0, 1.0))
        for x, z, u in strip:
            self.assertAlmostEqual(z, 29.15, places=6)  # flat, 0.15 in front of the face

    def test_the_label_faces_the_front_from_29_7_to_148_5_the_right_way_up(self):
        mesh = label_mesh()
        xs, ys, zs = zip(*mesh.positions)
        self.assertEqual((min(xs), max(xs)), (-22.0, 22.0))
        self.assertAlmostEqual(min(ys), 29.7, places=9)
        self.assertAlmostEqual(max(ys), 148.5, places=9)
        self.assertTrue(all(abs(z - 29.15) < 1e-9 for z in zs))
        for f, face in enumerate(mesh.faces):
            self.assertAlmostEqual(face_normal(corners(mesh, f))[2], 1.0, places=9)
            for v, normal, (u, value) in zip(face, mesh.normals[f], mesh.uvs[f]):
                self.assertEqual(normal, (0.0, 0.0, 1.0))
                x, y, _ = mesh.positions[v]
                self.assertAlmostEqual(u, (x + 22.0) / 44.0, places=9)
                # Blender's pictures start at the bottom, so the top of the label is 1.
                self.assertAlmostEqual(value, (y - 29.7) / 118.8, places=9)


class SkinTests(unittest.TestCase):
    """What holds for every closed part."""

    def setUp(self):
        self.parts = {'glass': glass_mesh(), 'liquid': liquid_mesh(), 'cap': cap_mesh()}

    def test_each_part_is_closed_and_faces_outwards(self):
        for name, mesh in self.parts.items():
            with self.subTest(name):
                directed = [(a, b) for face in mesh.faces for a, b in zip(face, face[1:] + face[:1])]
                self.assertEqual(len(directed), len(set(directed)), 'an edge is used twice in one direction')
                self.assertEqual({(b, a) for a, b in directed}, set(directed), 'the skin has a hole')
                volume = sum(dot(a, cross(b, c)) for a, b, c in triangles(mesh)) / 6
                self.assertGreater(volume, 0)

    def test_no_face_is_flat_to_nothing(self):
        for name, mesh in self.parts.items():
            with self.subTest(name):
                for a, b, c in triangles(mesh):
                    normal = cross(sub(b, a), sub(c, a))
                    self.assertGreater(dot(normal, normal), 1e-12, f'{a} {b} {c}')

    def test_every_normal_is_a_unit_vector_close_to_its_face(self):
        for name, mesh in {**self.parts, 'label': label_mesh()}.items():
            with self.subTest(name):
                for f, face in enumerate(mesh.faces):
                    self.assertEqual(len(mesh.normals[f]), len(face))
                    flat = face_normal(corners(mesh, f))
                    for normal in mesh.normals[f]:
                        self.assertAlmostEqual(dot(normal, normal), 1.0, places=6)
                        self.assertLess(angle(normal, flat), 35.0, f'{name} at {corners(mesh, f)}')

    def test_edges_sharper_than_40_degrees_are_hard(self):
        for name, mesh in self.parts.items():
            with self.subTest(name):
                for edge, (first, second) in edges(mesh).items():
                    turn = angle(face_normal(corners(mesh, first)), face_normal(corners(mesh, second)))
                    if turn > 40.0:
                        self.assertTrue(is_hard(mesh, edge, (first, second)), f'{name} at {turn:.1f}')

    def test_no_texture_coordinate_leaves_the_picture_even_by_rounding(self):
        # One value just below 0 and the build leaves that part's coordinates out of the compression.
        for name, mesh in {**self.parts, 'label': label_mesh()}.items():
            with self.subTest(name):
                values = [c for face in mesh.uvs for uv in face for c in uv]
                self.assertEqual((min(values) >= 0, max(values) <= 1), (True, True))

    def test_texture_coordinates_stay_inside_the_picture(self):
        for name, mesh in {**self.parts, 'label': label_mesh()}.items():
            with self.subTest(name):
                for f, face in enumerate(mesh.faces):
                    self.assertEqual(len(mesh.uvs[f]), len(face))
                    for u, v in mesh.uvs[f]:
                        self.assertTrue(-1e-9 <= u <= 1 + 1e-9 and -1e-9 <= v <= 1 + 1e-9, f'{name} {u} {v}')


if __name__ == '__main__':
    unittest.main()
