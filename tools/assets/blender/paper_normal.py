# Makes the paper grain: a small normal map that repeats over every label without seams.
# Blender is used only for its Python, NumPy and PNG writer.
#
#   blender -b --factory-startup --python-exit-code 1 -P paper_normal.py -- --out <png> --size 256 --seed 417
import argparse
import math
import os
import sys

import bpy
import numpy as np

BLENDER = (5, 3)
# The two sizes of grain: the width of the blur in pixels, and the share of the height.
GRAINS = ((0.8, 0.65), (3.0, 0.35))
# The strongest tilt of the surface, in degrees.
TILT = 6.0


def blur(picture, sigma):
    """A Gaussian blur that wraps around the edges, so that the picture still tiles."""
    reach = math.ceil(3 * sigma)
    offsets = range(-reach, reach + 1)
    weights = [math.exp(-(offset**2) / (2 * sigma**2)) for offset in offsets]
    for axis in (0, 1):
        picture = sum(w * np.roll(picture, o, axis) for o, w in zip(offsets, weights)) / sum(weights)
    return picture


def normal_map(size, seed):
    """RGBA values from 0 to 1. The first row is the bottom of the picture, as Blender stores it."""
    rng = np.random.default_rng(seed)
    height = np.zeros((size, size))
    for sigma, share in GRAINS:
        grain = blur(rng.standard_normal((size, size)), sigma)
        height += share * grain / grain.std()

    # The slopes, to the right and upwards, taken around the edges too.
    right = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) / 2
    up = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) / 2
    scale = math.tan(math.radians(TILT)) / np.hypot(right, up).max()

    # +Y is up in the picture, as three.js and glTF expect.
    normal = np.dstack((-right * scale, -up * scale, np.ones((size, size))))
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    return np.dstack((normal * 0.5 + 0.5, np.ones((size, size))))


def save_png(values, out):
    """Writes the numbers as they are: a data image has no colour management."""
    size = values.shape[0]
    image = bpy.data.images.new("paperNormal", size, size, alpha=True, is_data=True)
    image.pixels.foreach_set(values.astype(np.float32).ravel())
    image.filepath_raw = os.path.abspath(out)
    image.file_format = "PNG"
    image.save()


def main():
    if bpy.app.version[:2] != BLENDER:
        raise RuntimeError(f"This script needs Blender {BLENDER[0]}.{BLENDER[1]}, not {bpy.app.version_string}")
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    parser.add_argument("--size", type=int, required=True)
    parser.add_argument("--seed", type=int, required=True)
    # Blender's own arguments come before "--".
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    save_png(normal_map(args.size, args.seed), args.out)


main()
