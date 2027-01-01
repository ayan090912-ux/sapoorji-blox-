"""Convert one or more GLBs in a separate background Blender process. No add-ons required."""
from pathlib import Path
import bpy,sys,math
from mathutils import Vector
if not bpy.app.background:
    raise RuntimeError('Run separately with blender -b --factory-startup --python blend.py -- path.glb ...')
for arg in sys.argv[sys.argv.index('--')+1:]:
    path=Path(arg).resolve()
    if path.suffix.lower()!='.glb': raise ValueError('Expected a GLB')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1
    scene.render.engine='CYCLES'
    scene.render.image_settings.file_format='PNG'
    models=[o for o in scene.objects if o.type=='MESH']
    assert models and all(o.get('source') and o.get('source_date') and o.get('confidence') for o in models)
    assert all(all(math.isfinite(x) for x in v.co) for o in models for v in o.data.vertices)
    points=[o.matrix_world@Vector(c) for o in models for c in o.bound_box]
    lo=Vector(map(min,zip(*points)));hi=Vector(map(max,zip(*points)))
    center=(lo+hi)*.5
    if path.stem=='Gate':
        apex=max((o.matrix_world@v.co).z for o in models for v in o.data.vertices)
        assert abs(apex-55)<.05,apex
        assert len([o for o in models if o.name.startswith('Catenary')])==2
        print('arch apex',apex,'m')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                s=area.spaces.active
                s.region_3d.view_distance=(hi-lo).length*.97
                s.region_3d.view_location=center
                s.shading.color_type='MATERIAL'
                s.overlay.show_floor=False
    bpy.ops.object.select_all(action='DESELECT')
    dest=path.with_suffix('.blend')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    assert len([o for o in bpy.context.scene.objects if o.type=='MESH'])==len(models)
    print('VERIFIED',dest.name,len(models),'meshes',flush=True)
