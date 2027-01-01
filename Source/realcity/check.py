"""Verify every GLB base/roof against its game record and the original Overture WKB.
Run with the same input directory as reconcile.py. No network requests."""
from pathlib import Path
from zipfile import ZipFile
import json, sys, struct
import numpy as np
import pyarrow.parquet as pq
import shapely as s
from pyproj import Transformer

folder = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
tx = Transformer.from_crs(4326,32645,always_xy=True)
data = json.loads((folder.parent/'src'/'reconciled.json').read_text())
original = {}
for chunk in (97,99,102,105,107,108,110):
    table=pq.read_table(cache/f'b{chunk}.parquet',columns=['id','geometry'])
    original.update(zip(table['id'].to_pylist(),table['geometry'].to_pylist()))
seen=set()
geometries=[]
raw=[]
with ZipFile(folder/'NewTown-07.zip') as pack:
    skipped=set(json.loads(pack.read('suppressed-indices.json')))
    for name in pack.namelist():
        if not name.endswith('.glb'): continue
        blob=pack.read(name)
        size=struct.unpack_from('<I',blob,12)[0]
        doc=json.loads(blob[20:20+size])
        frame=doc['scenes'][0]['extras']
        for node in doc['nodes']:
            key=node['name'].split()[1]
            assert key not in seen and key not in skipped
            seen.add(key)
            x,z,_,_,_,uid,ring,_,_,_=data['records'][key]
            meta=node['extras']
            assert meta['source']=='Overture Buildings:'+uid and meta['source_date']==data['date']
            assert meta['heightConfidence']=='filler' and meta['confidence']=='real-mapped'
            mesh=doc['meshes'][node['mesh']]['primitives'][0]
            acc=doc['accessors'][mesh['attributes']['POSITION']]
            view=doc['bufferViews'][acc['bufferView']]
            pos=np.frombuffer(blob,dtype='<f4',count=acc['count']*3,offset=28+size+view['byteOffset']).reshape(2,-1,3)
            floor,roof=pos
            assert np.array_equal(floor[:,::2],roof[:,::2])
            assert not floor[:,1].any() and np.all(np.abs(roof[:,1]-meta['height_m'])<.001)
            east=frame['originE']+floor[:,0].astype(float)
            north=frame['originN']-floor[:,2].astype(float)
            geometries.append(s.Polygon(zip(east,north)))
            raw.append(original[uid])
            lon,lat=tx.transform(east,north,direction='INVERSE')
            u=634.86+109185.17*(lon-88.51)-39264.13*(lat-22.57)-x
            v=556.03-36506.13*(lon-88.51)-117419.33*(lat-22.57)-z
            expected=np.array(ring).reshape(-1,2)/10
            delta=np.stack((u,v),axis=1)[:,None,:]-expected[None,:,:]
            assert len(u)==len(expected) and np.max(np.min(np.linalg.norm(delta,axis=2),axis=0))<.001
assert seen==set(data['records'])-skipped
src=s.transform(s.from_wkb(raw),tx.transform,interleaved=False)
assert s.is_valid(geometries).all()
distances=s.hausdorff_distance(geometries,src,densify=.25)
assert np.isfinite(distances).all() and distances.max()<2
print(f'{len(seen)} matched GLB bases and roofs. Densified Hausdorff vs mapped polygons, metres: '
      f'median {np.median(distances):.4f}, maximum {distances.max():.4f}. Not ground truth.')
