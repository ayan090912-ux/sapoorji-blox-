"""Fetch OSM context once, then draw a planning grid and a north-up overlay using the render."""
import json,sys,math,csv,os
from pathlib import Path
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from freeze import root,cfg,xy,tr,get
from shapely.geometry import Polygon,box
D=json.loads((root/'data/tile.json').read_text())
A,B,C,E=cfg['candidate_ij_inclusive'];x0,y0=cfg['origin']
def cell(x,y):return math.floor((x-x0)/250),math.floor((y-y0)/250)
def name(i,j):return f'T_{i}_{j}'
def read(cache):
 cache.mkdir(exist_ok=True);bbox='('+','.join(format(x,'.3f') for x in cfg['audit_bbox_s_w_n_e'])+');'
 counts=Counter();tiles=Counter();routes=Counter();shapes=[];dates={}
 for key,items,output in [('built','way[building];rel[building];','tags center qt'),('poi','nwr[shop];nwr[amenity];nwr[highway=traffic_signals];nwr[highway=street_lamp];nwr[highway=bus_stop];nwr[railway=station];nwr[man_made=bridge];nwr[leisure=park];nwr[natural=tree];nwr[traffic_sign];','tags center'),('context','way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"];way["natural"="water"];way["railway"];','geom')]:
  f=cache/(key+'.json')
  q='[out:json][timeout:160];('+items.replace(';',bbox)+');out '+output+';'
  get(f,'https://overpass-api.de/api/interpreter',q)
  raw=json.loads(f.read_text());assert not raw.get('remark');dates[key]=raw['osm3s']['timestamp_osm_base']
  for e in raw['elements']:
   t=e['tags']
   if key=='built':
    p=e['center'];tiles[cell(*tr.transform(p['lon'],p['lat']))]+=1
    counts['building records']+=1;counts['height tag']+='height' in t;counts['level tag']+='building:levels' in t
   if key=='poi':
    for k in ['shop','traffic_sign']:counts[k]+=int(k in t)
    for k in ['highway','amenity','leisure','natural','man_made','railway']:
     if t.get(k) in ['traffic_signals','street_lamp','bus_stop','hospital','school','cafe','police','tree','park','bridge','station','university']:counts[t[k]]+=1
   if key=='context':
    k='water' if t.get('natural')=='water' else 'rail' if 'railway' in t else 'road'
    pts=[tr.transform(g['lon'],g['lat']) for g in e['geometry']]
    cells={cell(*p) for p in pts};counts[k+' ways']+=1
    if k!='water':routes.update(cells)
    shapes.append((k,pts))
 (root/'checks/inventory.json').write_text(json.dumps(dict(scope='Rectangular search, NOT New Town totals. Tags overlap; ways are not individual streets, rivers or stations.',bbox=cfg['audit_bbox_s_w_n_e'],dates=dates,counts=dict(counts)),indent=2))
 return tiles,routes,shapes
def generate(cache):
 tiles,routes,shapes=read(cache)
 with open(root/'tiles.csv','w') as f:
  w=csv.writer(f);w.writerow(['tile','SW_east_m','SW_north_m','OSM_building_bbox_centres','major_road_or_rail_way_vertex_hits','status'])
  for j in range(E,B-1,-1):
   for i in range(A,C+1):
    st='review' if [i,j]==cfg['active'] else 'campus-edge' if [i,j] in cfg['next_context'] else 'unbuilt'
    w.writerow([name(i,j),x0+i*250,y0+j*250,tiles[i,j],routes[i,j],st])
 # Cartographic diagram: each grid cell is 15 px wide.
 w,h=1660,1280
 ink='#163837';muted='#4e6966';green='#006858';accent='#e76338'
 im=Image.new('RGB',(w,h),'#f6f6ee');d=ImageDraw.Draw(im)
 def font(size,bold=False):
  for path in [os.getenv('ATLAS_BOLD' if bold else 'ATLAS_FONT',''),'/usr/share/fonts/truetype/artifacts/inter/Inter_'+('700Bold' if bold else '400Regular')+'.ttf','/System/Library/Fonts/Supplemental/Arial'+(' Bold' if bold else '')+'.ttf','DejaVuSans'+('-Bold' if bold else '')+'.ttf']:
   if path:
    try:return ImageFont.truetype(path,size)
    except OSError:pass
  return ImageFont.load_default(size=size)
 def text(x,y,s,size=21,color=ink,bold=False):d.text((x,y),s,fill=color,font=font(size,bold))
 def tl(i,j):return 60+15*(i-A),175+15*(E-j)
 def m(x,y):
  return (60+15*((x-x0)/250-A),175+15*(E+1-(y-y0)/250))
 def line(x,y,X,Y,co='#c2cabc',width=1):d.line((x,y,X,Y),fill=co,width=width)
 mx,my=tl(C,E);x2=mx+15;y2=tl(C,B)[1]+15
 for (i,j),n in tiles.items():
  if A<=i<=C and B<=j<=E:
   x,y=tl(i,j);d.rectangle((x,y,x+14,y+14),fill=['#e2eadf','#c7d9ca','#a3c0ac','#85a993'][int(n>10)+int(n>45)+int(n>120)])
 for typ,pts in sorted(shapes,key=lambda t:0 if t[0]=='water' else 1):
  pts=[m(*p) for p in pts]
  if len(pts)<2:continue
  if typ=='water' and pts[0]==pts[-1]:d.polygon(pts,fill='#83b7c2')
  else:d.line(pts,fill={'water':'#83b7c2','rail':'#865442','road':'#57756a'}[typ],width=2)
 for a in [(0,149,59,y2),(x2,150,w,y2),(0,0,w,174),(0,y2,w,h)]:d.rectangle(a,fill='#f6f6ee')
 text(60,33,'NEW TOWN   /   KOLKATA                                     BATCH 01     •     PLANNING EXTENT',17,green,True)
 text(58,67,'Tile coverage',54,ink,True)
 text(905,80,'250 m cells    /    EPSG:32645    /    North up',24,muted)
 for i in range(A,C+2):
  x,y=tl(i,E);line(x,175,x,y2,'#8fa69a' if i%4==0 else '#bccdc0')
 for j in range(B-1,E+1):
  x,y=tl(A,j);line(60,y,x2,y,'#8fa69a' if j%4==0 else '#bccdc0')
 x,y=tl(*cfg['active']);d.rectangle((x,y,x+15,y+15),fill=accent)
 d.ellipse((x-12,y-12,x+27,y+27),outline=ink,width=3)
 d.rectangle((x+33,y-16,x+158,y+25),fill=ink);text(x+42,y-8,'T_-9_10',20,'white',True)
 line(60,1188,180,1188,ink,5);text(194,1174,'2 km',19)
 text(294,1174,'Darker green = more mapped building centres',19,muted)
 X0=915
 text(X0,171,'Amity University',36,ink,True)
 text(X0,226,'T_-9_10    /    One tile built for review',23,green,True)
 x,y=X0,288;size=516
 im.paste(Image.open(root/'results/Ortho.png').convert('RGB').resize((size,size),Image.Resampling.LANCZOS),(x,y))
 def uv(p):return x+size*p[0]/250,y+size*(1-p[1]/250)
 for f in D['features']:
  if f['tags'].get('building'):
   p=Polygon(f['p']).intersection(box(0,0,250,250))
   d.line([uv(q) for q in p.exterior.coords],width=3,fill='#ff8d57')
  if f['tags'].get('highway'):d.line([uv(q) for q in f['p']],width=2,fill='#3a9179')
 for i,j in [(1,0),(0,1),(1,1)]:
  a=x+i*size;b=y+j*size;d.rectangle((a,b,x+size+140 if i else x+size,y+size+72 if j else y+size),fill='#e3e8de',outline='#859e90')
  text(a+12,b+12,name(-9+i,10-j),17,muted,True);text(a+12,b+38,'Not built',15,muted)
 line(X0,918,X0+40,918,'#ff8d57',5);text(X0+52,904,'OSM footprints',20)
 line(X0+253,918,X0+293,918,'#3a9179',5);text(X0+304,904,'OSM road centrelines',20)
 text(X0,969,'3 mapped footprints    /    0 surveyed heights',23,ink,True)
 text(X0,1020,'The outer grid is an audit window, not the city limit.',22,muted)
 text(X0,1055,'AA I, II, III and CBD boundaries need official checks.',22,muted)
 text(X0,1090,'No area outside the orange cell is counted as built.',22,muted)
 text(X0,1174,'Grid origin    655000 E   /   2497000 N',19,muted)
 line(60,1216,w-60,1216)
 text(60,1230,'© OpenStreetMap contributors · ODbL 1.0     /     Copernicus DEM GLO-30     /     Screen: KshitizBathwal, CC BY-SA 4.0     /     27 Dec 2026',16,muted)
 im.save(root/'Coverage.png')
if __name__=='__main__':generate(Path(sys.argv[1]) if len(sys.argv)>1 else root/'cache')
