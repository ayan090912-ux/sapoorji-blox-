"""Overture 2026-12-16.0: scoped release/shard check, NOT independent field evidence.
Only aggregate results and review anchors are saved. No business labels or source polygons included.
"""
import json,io,struct,ssl,certifi,urllib.request,sys,math,csv
from pathlib import Path
import pyarrow.parquet as pq
from shapely import from_wkb,from_wkt
from shapely.geometry import box,Polygon
from shapely.ops import transform
from pyproj import Transformer
root=Path(__file__).resolve().parents[1]
# One intersecting shard per theme confirmed against official release STAC.
links={'building':'theme=buildings/type=building/part-00313-5480ab3d-52e8-52f4-931e-2fd0a58dfd1d-c000.zstd.parquet','place':'theme=places/type=place/part-00014-eaca0026-27cc-5d1d-8b78-6c053ff70ca1-c000.zstd.parquet'}
def uri(t):return 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/release/2026-12-16.0/'+links[t]
ctx=ssl.create_default_context();ctx.load_verify_locations(cafile=certifi.where())
def fetch(url,a=0,n=10):
 req=urllib.request.Request(url,headers={'Range':('bytes=%s-%s'%(a,a+n-1)) if a>=0 else 'bytes=%s'%a,'User-Agent':'newtown/0.1'})
 with urllib.request.urlopen(req,context=ctx,timeout=30) as r:
  if r.status!=206:raise ValueError(str(r.status))
  return int(r.headers['Content-Range'].split('/')[-1]),r.read()
class Remote(io.RawIOBase):
 def __init__(self,t):
  self.url=uri(t)
  self.length,b=fetch(self.url,-8)
  self.end=struct.unpack('<I',b[:4])[0]+8
  self.pos=0
  self.tail=fetch(self.url,-max(self.end,65536))[1]
 def seek(self,n,w=0):self.pos=[0,self.pos,self.length][w]+n;return self.pos
 def tell(self):return self.pos
 def readable(self):return True
 def seekable(self):return True
 def read(self,n=-1):
  if n<0:n=self.length-self.pos
  if self.pos>=self.length-len(self.tail):d=self.tail[self.pos-self.length:][:n]
  else:
   if n>60000000:raise ValueError(n)
   d=fetch(self.url,self.pos,n)[1]
  self.pos+=len(d);return d
def reader(t):
 f=pq.ParquetFile(Remote(t));m=f.metadata;sel=[]
 for i in range(m.num_row_groups):
  g=m.row_group(i)
  bounds={g.column(j).path_in_schema:g.column(j).statistics for j in range(g.num_columns) if g.column(j).path_in_schema.startswith("bbox.")}
  if not bounds:raise ValueError('no bounds')
  if bounds['bbox.xmin'].min>88.490 or bounds['bbox.xmax'].max<88.485 or bounds['bbox.ymin'].min>22.599 or bounds['bbox.ymax'].max<22.593:continue
  sel.append(i)
 print(t,m.num_row_groups,sel,flush=True)
 for i in sel:
  g=m.row_group(i)
  print(g.num_rows,[(g.column(j).path_in_schema,g.column(j).total_compressed_size) for j in range(g.num_columns) if g.column(j).path_in_schema in ['geometry','names.primary','height','id','num_floors']])
 return f,sel
tr=Transformer.from_crs(4326,32645,always_xy=True)
def pos(lon,lat):
 x,y=tr.transform(lon,lat);return x-652750,y-2499500
def records(t):
 f,sel=reader(t)
 tab=f.read_row_groups(sel,columns=['geometry','height','num_floors'],use_threads=False)
 for r in tab.to_pylist():
  g=from_wkb(r.pop('geometry'))
  if not g.intersects(box(88.484,22.592,88.493,22.60)):continue
  g=transform(pos,g)
  if g.intersects(box(0,0,250,250)):yield g
def crosscheck():
 d=json.loads((root/'data/tile.json').read_text());foot={str(f['id']):Polygon(f['p']) for f in d['features'] if 'building' in f['tags']}
 matches={};other=[];points=[]
 for t in ['building','place']:
  for g in records(t):
   pt=g.centroid
   if t=='place':points.append([round(pt.x,1),round(pt.y,1)]);continue
   iou,k=max((g.intersection(p).area/g.union(p).area,k) for k,p in foot.items())
   if iou>.9:matches[k]=round(iou,5)
   else:other.append([round(pt.x),round(pt.y)])
 info={'release':'2026-12-16.0','matches_iou':matches,'unconfirmed_building_centres_approx_m':other,'place_count':len(points),'distinct_place_centres_0.1m':len(set(map(tuple,points)))}
 (root/'checks/overture.json').write_text(json.dumps(info,indent=2));print(info)
if __name__=='__main__':crosscheck()
