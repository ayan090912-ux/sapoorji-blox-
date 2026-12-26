"""Create the small, reproducible, projected source subset. No third-party imagery services."""
import sys,json,math,urllib.request,urllib.parse,ssl,pathlib,certifi
from shapely.geometry import Point,Polygon,LineString,box
from pyproj import Transformer
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1]
cfg=json.loads((root/'grid.json').read_text())
x0,y0=[a+cfg['tile_m']*i for a,i in zip(cfg['origin'],cfg['active'])]
tr=Transformer.from_crs(4326,cfg['crs'],always_xy=True)
def xy(p):
 x,y=tr.transform(p['lon'],p['lat']);return [round(x-x0,4),round(y-y0,4)]
def get(file,url,query=None):
 if file.exists():return
 ctx=ssl.create_default_context();ctx.load_verify_locations(cafile=certifi.where())
 u=urllib.request.Request(url,headers={'User-Agent':'NewTownTile/0.2 (github.com/ayan090912-ux/sapoorji-blox-)'},data=urllib.parse.urlencode({'data':query}).encode() if query else None)
 with urllib.request.urlopen(u,timeout=200,context=ctx) as r:buf=r.read()
 file.write_bytes(buf)
def freeze(cache):
 assert cfg['active']==[-9,10], 'This capture extent and architecture are site specific'
 cache.mkdir(exist_ok=True)
 get(cache/'amity.json','https://overpass-api.de/api/interpreter',(root/'data/amity.ql').read_text())
 name='Copernicus_DSM_COG_10_N22_00_E088_00_DEM'
 get(cache/'glo.tif',f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif')
 raw=json.loads((cache/'amity.json').read_text());assert not raw.get('remark')
 d=dict(base=raw['osm3s']['timestamp_osm_base'],sw=[x0,y0],source='© OpenStreetMap contributors, ODbL 1.0',features=[])
 tile=box(0,0,250,250)
 for e in raw['elements']:
  t=e.get('tags',{});typ=e['type']
  if typ=='node':g=Point(xy(e))
  elif typ=='way':
   p=[xy(q) for q in e['geometry']]
   g=Polygon(p) if p[0]==p[-1] else LineString(p)
  else:
   if 'building' in t:raise ValueError('Inspect multipolygon '+str(e['id']))
   continue
  if not g.intersects(tile):continue
  clip=g if 'building' in t else g.intersection(tile)
  for seg in getattr(clip,'geoms',[clip]):
   coords=list(seg.exterior.coords)[:-1] if seg.geom_type=='Polygon' else list(seg.coords)
   d['features'].append(dict(id=e['id'],type=typ,date=e['timestamp'][:10],tags=t,p=[[round(v,4) for v in row] for row in coords]))
 raster=Image.open(cache/'glo.tif');assert raster.tag_v2[33922][3:5]==(88.,23.)
 samples=[]
 for j in range(11):
  row=[]
  for i in range(11):
   lon,lat=tr.transform(x0+i*25,y0+j*25,direction='INVERSE')
   u=(lon-88)*3600;v=(23-lat)*3600;a=int(u);b=int(v)
   row.append(round(sum(raster.getpixel((a+k,b+h))*(1-abs(u-a-k))*(1-abs(v-b-h)) for k in (0,1) for h in (0,1)),4))
  samples.append(row)
 d['DSM25']=samples; (root/'data/tile.json').write_text(json.dumps(d,separators=(',',':')))
if __name__=='__main__':freeze(pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'cache')
