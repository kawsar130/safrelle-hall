# Builds the square olive oil bottle from the maths in bottle_profile.py and exports it as glTF: the parts
# glass, liquid, label and cap under one root, in metres, with y up and +z to the front.
# The materials only carry the names; the look is made in the page's code.
#
#   blender -b --factory-startup --python-exit-code 1 -P bottle_oil_square.py -- \
#     --out <glb> --height 275 --width 58 --depth 58
import argparse
import os
import sys

import bpy

# The profile sits beside this file. Python leaves no __pycache__ folder there.
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bottle_profile as profile  # noqa: E402

BLENDER = (5, 3)
NAME = 'bottle-oil-square'
MM = 0.001  # 1 Blender unit is 1 metre


def z_up(vector):
    """The profile has y up and +z at the front. Blender has z up, and the export turns it back to y up."""
    x, y, z = vector
    return (x, -z, y)


def add_part(name, part, root):
    """One object, mesh and material, all with the part's name, under the root at the world's origin."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([[c * MM for c in z_up(point)] for point in part.positions], [], part.faces)
    if mesh.validate():
        raise RuntimeError(f'{name}: Blender found the faces faulty')
    mesh.shade_smooth()
    mesh.uv_layers.new(name='UVMap').uv.foreach_set('vector', [c for uvs in part.uvs for uv in uvs for c in uv])
    hard = part.hard_edges()
    for edge in mesh.edges:
        edge.use_edge_sharp = edge.key in hard
    mesh.normals_split_custom_set([z_up(normal) for normals in part.normals for normal in normals])

    material = bpy.data.materials.new(name)
    material.use_backface_culling = True  # each part is closed, and the label is seen from the front only
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = root
    if not obj.name == mesh.name == material.name == name:
        raise RuntimeError(f'{name}: Blender gave it another name')


def main():
    if bpy.app.version[:2] != BLENDER:
        raise RuntimeError(f'This script needs Blender {BLENDER[0]}.{BLENDER[1]}, not {bpy.app.version_string}')
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', required=True)
    for side in ('height', 'width', 'depth'):
        parser.add_argument(f'--{side}', type=float, required=True)
    # Blender's own arguments come before "--".
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1 :])
    drawn = (profile.HEIGHT, profile.WIDTH, profile.DEPTH)
    wanted = (args.height, args.width, args.depth)
    if wanted != drawn:
        raise RuntimeError(f'The bottle is drawn {drawn} mm high, wide and deep, not {wanted}')

    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new(NAME, None)
    bpy.context.scene.collection.objects.link(root)
    add_part('glass', profile.glass_mesh(), root)
    add_part('liquid', profile.liquid_mesh(), root)
    add_part('label', profile.label_mesh(), root)
    add_part('cap', profile.cap_mesh(), root)

    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(args.out),
        export_format='GLB',
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials='EXPORT',
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_extras=False,
    )


main()
