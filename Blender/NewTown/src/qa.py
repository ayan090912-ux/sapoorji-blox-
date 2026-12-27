"""Run after loading the saved blend into a NEW Blender process. Checks the GLB independently."""
import bpy,json,struct,math,collections
from pathlib import Path
root=Path(__file__).resolve().parents[1]
D=json.loads((root/'data/tile.json').read_text());dest=root/'results'
fp={str(a['id']):a['p'] for a in D['features'] if 'building' in a['tags']}
def check(items,blend):
 seen=set();deviations={};counts=collections.Counter()
 for o in items:
  props=o if blend else o['extras'];c=props['confidence']
  assert c in ['real-surveyed','real-mapped','photo-estimated','filler']
  assert all(props[k] for k in ['source','source_date','license','tile'])
  counts[c]+=1
  n=o.name if blend else o['name']
  if c=='filler':
   assert 'amity' not in n.lower() and not props.get('osm_id')
   if blend:assert o.users_collection[0].name.startswith(('03','04'))
  k=props.get('osm_id')
  if k:seen.add(k)
  if n.startswith('Footprint'):
   if blend:pts=[(v.co.x,v.co.y) for v in o.data.vertices]
   else:
    assert not any(x in o for x in ('matrix','translation','rotation','scale'))
    pts=[]
    for part in gl['meshes'][o['mesh']]['primitives']:
     acc=gl['accessors'][part['attributes']['POSITION']];v=gl['bufferViews'][acc['bufferView']]
     assert acc['componentType']==5126
     for i in range(acc['count']):
      x,z,y=struct.unpack_from('<fff',buf,v.get('byteOffset',0)+acc.get('byteOffset',0)+v.get('byteStride',12)*i)
      pts.append((x,-y))
   ref=fp[k]
   deviations[k]=max(max(min(math.dist(p,q) for q in B) for p in A) for A,B in [(ref,pts),(pts,ref)])
   assert deviations[k]<.002
 assert set(fp)==set(deviations)
 assert all(str(f['id']) in seen for f in D['features'])
 return {'objects':len(items),'tags':dict(counts),'max_vertex_residual_m':deviations,'OSM_source_features_accounted_for':len(seen)}
report={'blender_version':bpy.app.version_string,'blend':check(list(bpy.context.scene.objects),True)}
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users)
b=(dest/'T_-9_10.glb').read_bytes();assert b[:4]==b'glTF' and len(b)==struct.unpack_from('<I',b,8)[0]
size=struct.unpack_from('<I',b,12)[0];gl=json.loads(b[20:20+size]);buf=b[28+size:]
assert all('bufferView' in im for im in gl['images'])
report['glb']=check(gl['nodes'],False)
report['glb']['embedded_images']=len(gl['images']);report['glb']['unique_meshes']=len(gl['meshes'])
report['glb']['bytes']=len(b)
report['note']='Vertex residuals against the frozen source only; not ground accuracy. Heights and sign placement not measured.'
print(report)
(root/'checks').mkdir(exist_ok=True);(root/'checks/qa.json').write_text(json.dumps(report,indent=2))
