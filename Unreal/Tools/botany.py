"""Bake downloaded CC0 glTF models. Run with Blender in background mode."""
from pathlib import Path
import numpy as np, bpy as B, bmesh,json,os
base=Path(__file__).resolve().parents[1]
src=Path(os.environ.get('PH_MODELS',base/'Saved'/'Art'))
out=base/'SourceArt/Meshes'
B.ops.wm.read_factory_settings(use_empty=True)
rng=np.random.default_rng(125)
def read(k):
 a=d['accessors'][k];v=d['bufferViews'][a['bufferView']]
 fmt={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
 return np.frombuffer(raw,dtype=fmt,offset=v.get('byteOffset',0)+a.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']])
def thin(v,f,tex,ratio):
 # Keep complete islands so pruning the crown doesn't leave torn triangles.
 groups=np.arange(len(v))
 for _ in range(12):
  roots=groups[f].min(axis=1)
  for i in range(3):np.minimum.at(groups,f[:,i],roots)
  groups=groups[groups]
 mask=(rng.random(len(v))<ratio)[groups[f[:,0]]]
 f=f[mask];keep,seq=np.unique(f.flatten(),return_inverse=True)
 v=v[keep];tex=tex[keep]
 _,ids=np.unique(groups[keep],return_inverse=True)
 center=np.stack([np.bincount(ids,weights=t)/np.bincount(ids) for t in v.T],1)[ids]
 v=center+(v-center)*2.47
 return v,seq.reshape(-1,3),tex
for key,title in [('street_lamp_01','Lamp'),('tree_small_02','Grove'),('shrub_01','Hedge')]:
 d=json.loads((src/key/(key+'.gltf')).read_text())
 raw=(src/key/d['buffers'][0]['uri']).read_bytes()
 objs=[]
 for p in d['meshes'][0]['primitives']:
  n=d['materials'][p['material']]['name'];a=p['attributes']
  v=read(a['POSITION']).reshape(-1,3);v=np.column_stack([v[:,0],-v[:,2],v[:,1]])
  tex=read(a['TEXCOORD_0']).reshape(-1,2).copy();tex[:,1]=1-tex[:,1]
  f=read(p['indices']).reshape(-1,3)
  if 'leaves' in n:v,f,tex=thin(v,f,tex,.037)
  m=B.data.meshes.new(n);m.from_pydata(v.tolist(),[],f.tolist());m.update()
  m.uv_layers.new().data.foreach_set('uv',tex[f.flatten()].astype('f').ravel())
  o=B.data.objects.new(n,m);B.context.collection.objects.link(o)
  m.materials.append(B.data.materials.new(n))
  bm=bmesh.new();bm.from_mesh(m);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000009)
  bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.00001)
  bm.to_mesh(m);bm.free()
  B.context.view_layer.objects.active=o
  if 'leaves' not in n and len(m.polygons)>3000:
   mod=o.modifiers.new('Budget','DECIMATE');mod.ratio=.12 if key=='shrub_01' else .28;mod.use_collapse_triangulate=True
   B.ops.object.modifier_apply(modifier=mod.name)
  m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
  objs.append(o)
 B.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 B.context.view_layer.objects.active=objs[0];B.ops.object.join()
 o=objs[0];o.name='SM_'+title
 o.location.z=-min(v.co.z for v in o.data.vertices)
 B.ops.object.transform_apply(location=True,rotation=True,scale=True)
 print('KIT',o.name,len(o.data.polygons),tuple(o.dimensions))
 B.ops.export_scene.fbx(filepath=str(out/(o.name+'.fbx')),use_selection=True,axis_forward='-Y',axis_up='Z',use_space_transform=False,add_leaf_bones=False,mesh_smooth_type='FACE')
 o.hide_set(True)
