"""LOD0 GLB per occupied 250 m cell, local east/up/south axes. See export.mjs."""
import csv, hashlib, json, math, struct, sys, zipfile
from collections import defaultdict
from pathlib import Path
import shapely as S
from pyproj import Transformer

out=Path(sys.argv[1])
here=Path(__file__).resolve().parent
source=json.loads((here.parent/'src'/'reconciled.json').read_text())
owners=json.loads((out/'owners.json').read_text())
tiles=defaultdict(list)
to_grid=Transformer.from_crs(4326,32645,always_xy=True)
def utm(x,z):
    a,b,c,d=109185.17,-39264.13,-36506.13,-117419.33
    x-=634.86
    z-=556.03
    return to_grid.transform(88.51+(d*x-b*z)/(a*d-b*c),22.57+(a*z-c*x)/(a*d-b*c))
for idx,(floors,height,kind,site) in owners['rows'].items():
    x,z,_,_,_,uid,ring,lv,h,score=source['records'][idx]
    e,n=utm(x,z)
    col,row=int((e-655000)//250),int((n-2497000)//250)
    outline=[utm(x+i/10,z+j/10) for i,j in zip(ring[::2],ring[1::2])]
    tiles[col,row].append((idx,outline,kind,dict(source='Overture Buildings:'+uid,source_date=source['date'],
      confidence='real-mapped',heightConfidence='real-mapped' if h else 'filler',
      height_m=round(height,2),floors=floors,levelsMapped=bool(lv),finish='filler',site=site)))
assert len(owners['rows'])+len(owners['suppressed'])==len(source['records'])

def tile(cell,buildings):
    col,row=cell
    E,N=655000+250*col,2497000+250*row
    binary=bytearray()
    views=[];accessors=[];meshes=[];nodes=[]
    def emit(pts,idx):
        start=len(binary)
        if idx:
            data=struct.pack('<'+'H'*len(pts),*pts)
        else:
            data=b''.join(struct.pack('<3f',*p) for p in pts)
        views.append(dict(buffer=0,byteOffset=start,byteLength=len(data),target=34963 if idx else 34962))
        binary.extend(data)
        binary.extend(bytes(-len(data)%4))
        a=dict(bufferView=len(views)-1,componentType=5123 if idx else 5126,
               count=len(pts),type='SCALAR' if idx else 'VEC3')
        if not idx:
            unpacked=list(struct.iter_unpack('<3f',data))
            a.update(min=list(map(min,zip(*unpacked))),max=list(map(max,zip(*unpacked))))
        accessors.append(a)
        return len(accessors)-1
    for idx,outline,kind,meta in buildings:
        poly=S.orient_polygons(S.Polygon([(x-E,y-N) for x,y in outline]))
        assert poly.is_valid and poly.area>0
        loop=list(poly.exterior.coords)[:-1];size=len(loop)
        pts=[(u,y,-v) for y in (0,meta['height_m']) for u,v in loop]
        faces=[]
        for j in range(size):
            k=(j+1)%size
            faces.extend([j,k,k+size,j,k+size,j+size])
        tris=S.constrained_delaunay_triangles(poly)
        assert abs(sum(t.area for t in tris.geoms)-poly.area)<1e-5
        for t in tris.geoms:
            i,j,k=[loop.index(p) for p in list(S.orient_polygons(t).exterior.coords)[:3]]
            faces.extend([i+size,j+size,k+size,k,j,i])
        primitive=dict(attributes=dict(POSITION=emit(pts,False)),indices=emit(faces,True),
                       material=1 if kind==3 else 2 if kind in (1,2) else 0)
        nodes.append(dict(mesh=len(meshes),name='NT '+idx,extras=meta))
        meshes.append(dict(primitives=[primitive]))
    palette=[(.68,.57,.45),(.79,.68,.46),(.28,.44,.54)]
    colors=[{'pbrMetallicRoughness':dict(baseColorFactor=[*c,1],metallicFactor=0,roughnessFactor=.88)} for c in palette]
    model={'asset':{'version':'2.0','generator':'New Town 07'},'scene':0,
       'scenes':[dict(nodes=list(range(len(nodes))),extras=dict(crs='EPSG:32645',originE=E,originN=N))],
       'nodes':nodes,'meshes':meshes,'materials':colors,'buffers':[dict(byteLength=len(binary))],
       'bufferViews':views,'accessors':accessors}
    j=json.dumps(model,separators=(',',':')).encode()
    j+=b' '*(-len(j)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(binary),len(j),b'JSON')+j+struct.pack('<I4s',len(binary),b'BIN\0')+binary

manifest=[]
with zipfile.ZipFile(here/'NewTown-07.zip','w',zipfile.ZIP_DEFLATED,compresslevel=7) as pack:
    for key,items in sorted(tiles.items()):
        name='T_%d_%d.glb'%key
        data=tile(key,items)
        (out/name).write_bytes(data)
        pack.writestr(name,data)
        manifest.append([name,655000+250*key[0],2497000+250*key[1],len(items),hashlib.sha256(data).hexdigest()])
    with (here/'tiles.csv').open('w',newline='') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow(['name','east_m','north_m','active_footprints','sha256']);writer.writerows(manifest)
    for name in ['tiles.csv','gaps.csv','RIGHTS.md']:
        pack.write(here/name,name)
    pack.writestr('suppressed-indices.json',json.dumps(owners['suppressed']))
seen=set()
with zipfile.ZipFile(here/'NewTown-07.zip') as pack:
    assert not pack.testzip()
    for name,E,N,count,sha in manifest:
        data=pack.read(name)
        assert hashlib.sha256(data).hexdigest()==sha
        magic,version,length,n=struct.unpack_from('<4sIII',data)
        assert magic==b'glTF' and version==2 and length==len(data)
        scene=json.loads(data[20:20+n]); assert len(scene['nodes'])==count
        assert scene['scenes'][0]['extras']==dict(crs='EPSG:32645',originE=E,originN=N)
        for a in scene['nodes']:
            assert a['extras']['source'] not in seen
            seen.add(a['extras']['source'])
    assert len(seen)==len(owners['rows'])
print(len(manifest),'tiles;',len(seen),'unique IDs. ZIP, GLB container, origin, ID and digest checks passed.')
