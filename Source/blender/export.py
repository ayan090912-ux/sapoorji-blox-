"""Run in background with scenes/verge.blend open. The preview scene arranges
the three origins apart. Instanced meshes use the local geometry at each origin.
Apply rotation and scale in Blender before exporting. Use solid base colours."""
from pathlib import Path
import bpy
import struct, json, base64
from mathutils import Matrix

root = Path(__file__).resolve().parent
scene = bpy.context.scene
actors = ('VentBand', 'VergeLamp', 'VergeTree')
bpy.ops.object.select_all(action='DESELECT')
packed = {}
for name in actors:
    obj = scene.objects[name]
    assert obj.type == 'MESH' and not obj.modifiers
    assert obj.matrix_world.to_3x3() == Matrix.Identity(3)
    obj.select_set(True)
    mesh = obj.data
    mesh.calc_loop_triangles()
    buf = bytearray()
    colors = []
    for m in mesh.materials:
        bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        rgb = bs.inputs['Base Color'].default_value[:3]
        colors.append(bytes(round(max(0,min(1,c))**(1/2.2)*255) for c in rgb))
    for tri in mesh.loop_triangles:
        for i in tri.vertices:
            x, y, z = mesh.vertices[i].co
            buf += struct.pack('<hhh',round(x*2000),round(z*2000),round(-y*2000))
            buf += colors[tri.material_index]
    packed[name] = base64.b64encode(buf).decode()
    print(name, len(mesh.loop_triangles), 'triangles')
path = root/'models/verge.glb'
bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB',
                          export_cameras=False, export_lights=False)
(root.parent/'src/verge.json').write_text(json.dumps(packed))
# Import into a temporary clean scene for a non-destructive roundtrip check.
check = bpy.data.scenes.new('Export check')
bpy.context.window.scene = check
bpy.ops.import_scene.gltf(filepath=str(path))
assert len(check.objects)==3 and all(o.type=='MESH' and len(o.data.materials)>1 for o in check.objects)
for name in actors:
    a=scene.objects[name]
    b=next(o for o in check.objects if o.name.startswith(name))
    assert (a.location-b.location).length<.001
    assert (a.dimensions-b.dimensions).length<.001
bpy.context.window.scene = scene
bpy.data.scenes.remove(check)
print('Verified library transforms and bounds')
