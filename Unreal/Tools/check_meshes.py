from pathlib import Path
import bpy
n=0
for file in sorted(Path('SourceArt/Meshes').glob('SM_*.fbx')):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 assert bpy.ops.import_scene.fbx(filepath=str(file.resolve()),use_image_search=False)=={'FINISHED'}
 assert any(obj.type=='MESH' and len(obj.data.polygons)>0 for obj in bpy.context.scene.objects),file
 n+=1
assert n==28
print('Checked',n,'FBX meshes')
