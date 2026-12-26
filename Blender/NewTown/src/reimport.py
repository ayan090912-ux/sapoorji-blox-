from pathlib import Path
import bpy
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'results/T_-9_10.glb'))
m=list(bpy.context.scene.objects)
assert all(o.get('confidence') and o.get('source') and o.get('source_date') for o in m)
assert len([o for o in m if o.name.startswith('Footprint')])==3
print('GLB roundtrip OK:',len(m),'objects')
