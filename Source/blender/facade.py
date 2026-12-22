"""Author facade details in a new background Blender session. Dimensions
are artistic. Pivot at the slab, outward is Blender -Y (Three +Z)."""
import bpy,bmesh,struct,math,base64,json
from pathlib import Path
from mathutils import Vector,Matrix
base=Path(__file__).resolve().parent
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0
pal={'Ivory':('e7e5da',.76),'Sand':('dbc18e',.81),'Zinc':('41423d',.56),'Aluminium':('a8aaa4',.38),'Limewash':('efebe2',.83),'Recess':('343832',.88),'Louvre':('818480',.5),'Grille':('5a605e',.46)}
mats=[]
for name,(hexcode,rough) in pal.items():
 m=bpy.data.materials.new('M_'+name)
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 rgb=tuple((a/255.)**2.2 for a in bytes.fromhex(hexcode))+(1.,)
 bs.inputs['Base Color'].default_value=rgb;m.diffuse_color=rgb
 bs.inputs['Roughness'].default_value=rough
 if name=='Aluminium':bs.inputs['Metallic'].default_value=1
 mats.append(m)
payload={};report={};objects=[]
def start():
 global bm
 bm=bmesh.new()
def box(x,y,z,w,h,d,m):
 verts=bmesh.ops.create_cube(bm,size=1)['verts']
 for v in verts:v.co=Vector((x+w*v.co.x,-z+d*v.co.y,y+h*v.co.z))
 for f in {f for v in verts for f in v.link_faces}:f.material_index=m
def finish(name,offset):
 bmesh.ops.triangulate(bm,faces=list(bm.faces))
 assert all(e.is_manifold and e.is_contiguous and e.calc_length()>1e-6 for e in bm.edges)
 assert all(f.calc_area()>1e-7 for f in bm.faces) and bm.calc_volume(signed=True)>0
 mesh=bpy.data.meshes.new(name)
 slots=sorted(set(f.material_index for f in bm.faces))
 for f in bm.faces:f.material_index=slots.index(f.material_index)
 bm.to_mesh(mesh);bm.free();mesh.update()
 for i in slots:mesh.materials.append(mats[i])
 ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob);ob.location.x=offset
 objects.append(ob);ob.select_set(True)
 bpy.context.view_layer.update()
 assert ob.scale==Vector((1,1,1)) and abs(min(v.co.z for v in mesh.vertices))<1e-5
 buf=bytearray()
 for tri in mesh.polygons:
  col,rough=list(pal.values())[slots[tri.material_index]]
  for v in tri.vertices:
   x,y,z=mesh.vertices[v].co
   buf+=struct.pack('<hhh',round(x*2000),round(z*2000),round(-y*2000))+bytes.fromhex(col)+bytes([round(rough*255)])
 payload[name]=base64.b64encode(buf).decode()
 report[name]=dict(triangles=len(mesh.polygons),materials=len(slots),xyz=[round(a,3) for a in ob.dimensions])
# A sheltered balcony, continuous fascia, inset soffit, metal rails and side returns.
start()
box(0,.082,.73,2.5,.164,1.46,0)
box(0,.102,1.466,2.51,.14,.026,4)
for k in [-1,1]:
 box(k*1.174,1.445,.122,.143,2.57,.244,1)
 box(k*1.151,.636,.802,.038,.974,.048,2)
 for y in [.35,1.067]:
  box(k*1.151,y,.773,.039,.04,1.19,2)
for i in range(13):
 box((i-6)*.192,.623,1.36,.026 if i%3 else .04,.951,.032,2)
for y in [.345,1.088]:box(0,y,1.366,2.368,.049,.066,2)
box(0,2.677,.136,2.32,.108,.276,0)
finish('SM_Loggia',-3.45)
# Stacked sliding-window reveal with sill courses and rain hood
start()
box(0,.065,.12,1.79,.13,.24,0)
for j in [-1,1]:
 box(j*.822,.827,.081,.109,1.4,.162,4)
box(0,1.564,.189,1.895,.122,.446,4)
box(0,1.489,.081,1.63,.039,.169,3)
box(0,.818,.056,.039,1.392,.066,3)
box(0,.161,.085,1.6,.049,.148,3)
finish('SM_SlidingReveal',-.8)
# Screen and weathered base of collective stair enclosure
start()
box(0,.17,0,2.84,.34,3.08,7)
box(0,1.59,0,2.729,2.535,2.969,4)
box(0,2.895,0,2.97,.158,3.24,0)
box(0,1.2,1.495,1.26,2.4,.074,5)
box(0,1.128,1.54,1.14,2.25,.078,7)
for k in [-1,1]:box(k*.601,1.149,1.573,.073,2.298,.152,3)
box(.401,1.15,1.603,.054,.33,.069,3)
box(0,2.397,1.801,1.614,.11,.719,0)
for i in range(7):box(0,.338+i*.079,1.589,.863,.036,.049,6)
for k in [-1,1]:
 box(k*1.37,1.99,0,.04,.53,1.85,5)
 for i in range(5):box(k*1.409,1.796+i*.093,0,.064,.039,1.853,6)
finish('SM_StairHead',2.34)
assert bpy.ops.wm.save_as_mainfile(filepath=str(base/'scenes/facade.blend'))=={'FINISHED'}
out=base/'models/facade.glb'
assert bpy.ops.export_scene.gltf(filepath=str(out),use_selection=True,export_format='GLB')=={'FINISHED'}
(base.parent/'src/facade.json').write_text(json.dumps(payload))
# Detached review scene, no camera or lighting in the export.
scene.world=bpy.data.worlds.new('Daylight')
next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.57,.69,.83,1)
bpy.ops.object.light_add(type='SUN',location=(-4,-5,9))
sun=bpy.context.object;sun.data.energy=3.4;sun.rotation_euler=(.62,-.47,-.15)
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=11.6
scene.render.engine='CYCLES';scene.cycles.samples=3;scene.cycles.use_denoising=True
scene.render.resolution_x=740;scene.render.resolution_y=366;scene.render.resolution_percentage=100
for k,loc in enumerate([(0,-14,3),(6,-14,7),(-7,14,5)]):
 cam.location=loc;cam.rotation_euler=(Vector((-.36,0,1.42))-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(base/('facade-%d.png'%k))
 bpy.ops.render.render(write_still=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out))
for obj in bpy.context.scene.objects:
 spec=report[obj.name];assert len(obj.data.polygons)==spec['triangles']
 assert all(abs(a-b)<.002 for a,b in zip(obj.dimensions,spec['xyz']))
assert len(bpy.context.scene.objects)==3
bpy.ops.wm.open_mainfile(filepath=str(base/'scenes/facade.blend'))
o=bpy.data.objects['SM_Loggia'];o.location.x+=.1;bpy.context.view_layer.update();assert abs(o.matrix_world.translation.x+3.35)<.001
report['GLB bytes']=out.stat().st_size
(base/'QA.json').write_text(json.dumps(report,indent=2))
print('Verified',report)
