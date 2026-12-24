"""Bind the browser avatar to the locally installed UE third person reference pose."""
import bpy as b,sys,base64,json,numpy as np,os
from mathutils import Vector
from pathlib import Path
R=Path(__file__).resolve().parents[1]
variant='Runner' if '--runner' in sys.argv else 'Neighbour' if '--neighbour' in sys.argv else 'Resident'
A=R/'SourceArt';out=A/variant;out.mkdir(exist_ok=True)
temp=R/'Saved'/'Art';temp.mkdir(exist_ok=True,parents=True)
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.fbx(filepath=str(Path(os.environ.get('TOWN_RIG',temp/'Rig.fbx')).resolve()),use_prepost_rot=True)
rig=next(o for o in b.context.scene.objects if o.type=='ARMATURE')
W=rig.matrix_world.copy()
bones={n.name:W@n.head_local for n in rig.data.bones}
for o in list(b.context.scene.objects):
 if o!=rig:b.data.objects.remove(o,do_unlink=True)
rig.parent=None;rig.matrix_world=W;rig.name='root'
P=json.loads((R.parent/'Source/src/people.json').read_text())['female' if variant=='Neighbour' else 'male']
T=json.loads((R.parent/'Source/src/materialMaps.json').read_text())
verts=[];faces=[];uv=[];weights=[];indices=[];slots={}
def link(rel,x,y,z):
 side='l' if x>0 else 'r';s=1 if x>0 else -1
 q=Vector((x,-z,y))
 if rel in (3,4,5,6):
  high=rel in (3,5)
  a=('upperarm_' if high else 'lowerarm_')+side
  end=('lowerarm_' if high else 'hand_')+side
  r=(q-Vector((.192*s,-.006,1.425 if high else 1.145)))
  p=bones[a]+(Vector((0,0,-1)).rotation_difference((bones[end]-bones[a]).normalized())@r)
  if y<.856:a='hand_'+side
 elif rel>6:
  a=('thigh_' if rel in (7,9) else 'calf_')+side;p=q.copy()
  if y<.135:a='foot_'+side
  p.x+=s*max(0,.034*(.88-y))
 elif rel==0:a='pelvis';p=q
 elif rel==1:
  a='spine_01' if y<1.1 else 'spine_03' if y<1.24 else 'spine_04' if y<1.36 else 'spine_05'
  p=q
 else:a='head' if y>1.572 else 'neck_01';p=q
 return a,p
outfit=[('skin','skinmale','d0a580'),('eyes','eyes','ffffff'),('brow','brow','35292a'),('short01','short01','241b19'),('shirt5','shirt5','4976ad'),('pants','shirt2','354155'),('shoes','shoes','c9b9a2')]
if variant=='Neighbour':
 outfit[0]=('skin','skinfemale','d6a67d')
 outfit[3]=('ponytail01','ponytail01','251712')
 outfit[4]=('shirt3','shirt3','a94339')
 outfit[5]=('pants','shirt2','334449')
if variant=='Runner':
 outfit[0]=('skin','skinmale','d2a587')
 outfit[3]=('short02','short02','50332b')
 outfit[4]=('shirt6','shirt6','ebe0cf')
 outfit[5]=('pants','shirt2','8b959e')
 outfit[6]=('shoes','shoes','f1e6d2')
 outfit.append(('arms','skinmale','d2a587'))
for i,(key,tex,tint) in enumerate(outfit):
 n,buf=P[key];d=base64.b64decode(buf)
 v=np.frombuffer(d,'<i2',3*n).reshape(-1,3)*.0001
 uv.extend(np.frombuffer(d,'<u2',2*n,n*6).reshape(-1,2)/65535)
 skin=np.frombuffer(d,'u1',4*n,n*10).reshape(-1,4)
 f=np.frombuffer(d,'<u2',offset=n*14).reshape(-1,3)
 faces.extend((f.astype(int)+len(verts)).tolist());indices.extend([i]*len(f))
 for pt,(one,two,factor,unused) in zip(v,skin):
  a,p=link(one,*pt);c,q=link(two,*pt)
  t=factor/255.;verts.append(tuple(100*p.lerp(q,t)))
  weights.append({a:1-t,c:t} if a!=c else {c:1.})
 slot='Town_'+key;slots[slot]=[tex,tint]
 raw=base64.b64decode(T[tex].split(',')[1])
 tmp=temp/(tex+'.webp');tmp.write_bytes(raw)
 im=b.data.images.load(str(tmp));assert im.size[0];im.filepath_raw=str(out/('T_'+tex+'.png'));im.file_format='PNG';im.save()
m=b.data.meshes.new('SK_'+variant);m.from_pydata(verts,[],faces);m.update();m.uv_layers.new().data.foreach_set('uv',np.array(uv,np.float32)[np.array(faces).ravel()].ravel())
for n in slots:m.materials.append(b.data.materials.new(n))
m.polygons.foreach_set('material_index',indices);m.polygons.foreach_set('use_smooth',[True]*len(indices))
o=b.data.objects.new('SK_'+variant,m);b.context.scene.collection.objects.link(o)
b.ops.object.select_all(action='DESELECT');rig.select_set(True);b.context.view_layer.objects.active=rig
rig.scale*=100;b.ops.object.transform_apply(location=True,scale=True,rotation=True)
b.context.scene.unit_settings.system='METRIC';b.context.scene.unit_settings.scale_length=.01
o.parent=rig;mod=o.modifiers.new('Animation','ARMATURE');mod.object=rig
groups={n:o.vertex_groups.new(name=n) for n in bones}
for i,g in enumerate(weights):
 for key,v in g.items():
  if v>0:groups[key].add([i],v,'REPLACE')
o.select_set(True)
b.context.view_layer.update()
print('RESIDENT',len(verts),len(faces),tuple(o.dimensions),len(bones))
b.ops.export_scene.fbx(filepath=str(out/('SK_'+variant+'.fbx')),use_selection=True,axis_forward='-Y',axis_up='Z',use_space_transform=False,add_leaf_bones=False,bake_anim=False,mesh_smooth_type='FACE',path_mode='STRIP')
(out/'tints.json').write_text(json.dumps(slots,indent=1))
