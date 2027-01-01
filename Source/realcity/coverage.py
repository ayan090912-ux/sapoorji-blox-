"""Plot occupied export cells, north up, from tiles.csv. No map service required."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from pyproj import Transformer
import csv, json, math, os

base=Path(__file__).resolve().parent
nt=json.loads((base.parent/'src'/'newtownData.json').read_text())
district=json.loads((base.parent/'src'/'cityExpansion.json').read_text())
tiles=list(csv.DictReader((base/'tiles.csv').open()))
utm=Transformer.from_crs(4326,32645,always_xy=True)
# 45 by 35 cells, all in EPSG:32645
def grid(e,n):
    return (round(48+(e-646500)*.12),round(142+(2503500-n)*.12))

def legacy(x,z):
    a,b,c,d=109185.17,-39264.13,-36506.13,-117419.33
    x-=634.86
    z-=556.03
    return grid(*utm.transform(88.51+(d*x-b*z)/(a*d-b*c),22.57+(a*z-c*x)/(a*d-b*c)))

paper='#f9f9f5'
ink='#162d41'
im=Image.new('RGB',(1860,1300),paper)
g=ImageDraw.Draw(im)
def label(x,y,text,size=24,bold=False,colour=ink,anchor='la'):
    file=os.environ.get('BOLD' if bold else 'REGULAR','DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
    g.text((x,y),text,fill=colour,font=ImageFont.truetype(file,size),anchor=anchor)

label(48,27,'New Town, Kolkata   /   Building outline coverage',44,True)
label(49,90,'250 m cells   •   EPSG:32645   •   Only buildings corrected in batch 07 are counted',25)
label(1801,51,'N ↑',34,True,anchor='rm')
palette=['#bde6de','#73cbc2','#359d9a','#146c7c','#173e63']
plane=Image.new('RGB',(1350,1050),'#e7ecea')
d=ImageDraw.Draw(plane)
for r in tiles:
    x,y=grid(int(r['east_m']),int(r['north_m']))
    v=int(r['active_footprints'])
    ix=sum(v>=n for n in [6,16,41,81])
    d.rectangle((x-48,y-172,x-19,y-143),fill=palette[ix])
d=ImageDraw.Draw(plane,'RGBA')
for dataset in [nt,district]:
    for tier,path,*_ in dataset['roads']:
        if tier>3 or len(path)<4:continue
        pts=[(x-48,y-142) for x,y in (legacy(a,b) for a,b in zip(path[::2],path[1::2]))]
        d.line(pts,fill=(42,61,75,90 if tier<2 else 44),width=2 if tier<2 else 1)
for i in range(0,1350,30):d.line((i,0,i,1050),fill=(249,249,245,85))
for j in range(0,1050,30):d.line((0,j,1350,j),fill=(249,249,245,85))
im.paste(plane,(48,142))
def index(x,y,i):
    g.ellipse((x-18,y-18,x+18,y+18),fill='#f9b64f',outline=ink,width=3)
    label(x,y-1,str(i),21,True,anchor='mm')
def site(id):
    pts=next(s['path'] for s in district['sites'] if s['id']==id)
    return legacy(*(sum(p)/len(p) for p in [pts[::2],pts[1::2]]))
places={h[0]:legacy(*h[1:3]) for h in nt['heroes']}
ring=json.loads((base.parent/'src'/'gateRing.json').read_text())
keys=[('Biswa Bangla Gate',grid(ring['easting'],ring['northing'])),
      ('Amity University Kolkata',places['Amity University Kolkata']),
      ('Aliah University',site(511546893)),('DPS Megacity',site(514438512)),
      ('Tata Medical Centre',site(514421523)),("St. Xavier’s University",places["St. Xavier's University"]),
      ('Eco Park',places['Eco Park'])]
x=1442
label(x,142,f"{sum(int(t['active_footprints']) for t in tiles):,}",53,True)
label(x,208,f"outlines in {len(tiles)} tiles",28)
label(x,306,'Buildings per tile',26,True)
for j,(c,tx) in enumerate(zip(palette+['#e7ecea'],['1 – 5','6 – 15','16 – 40','41 – 80','81 – 188','No outline in this batch'])):
    y=370+j*47
    g.rectangle((x,y-13,x+39,y+13),c)
    label(x+57,y,tx,23,anchor='lm')
label(x,691,'Reference locations',26,True)
for i,(tx,(u,v)) in enumerate(keys,1):
    y=718+54*i
    index(u,v,i)
    index(x+17,y,i)
    label(x+54,y,tx,23,anchor='lm')
g.rectangle((x,1164,x+120,1172),ink)
label(x+137,1166,'1 km',22,anchor='lm')
label(48,1226,'Overture Maps Foundation, Buildings (2026-12-16.0)   •   © OpenStreetMap contributors   •   ODbL 1.0',22)
label(48,1260,'Roads and pins are game references, not surveyed control points. The game area extends beyond New Town.',20)
im.save(base/'coverage.png',optimize=True)
