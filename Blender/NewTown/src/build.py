"""Headless Blender 4.3.2. No add-ons, factory-startup, one tile in memory."""
import bpy,math,json,random,sys,os
from math import sin,cos,pi,ceil,floor,radians
from mathutils import Vector as V,geometry,Matrix
from pathlib import Path
from collections import defaultdict
R=Path(__file__).resolve().parents[1]; out=R/'results';out.mkdir(exist_ok=True)
cfg=json.loads((R/'grid.json').read_text());data=json.loads((R/'data/tile.json').read_text())
assert cfg['active']==[-9,10] and data['sw']==[652750,2499500]
tile='T_-9_10'; random.seed(cfg['seed']);rand=random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
sc['crs']=cfg['crs'];sc['SW_m']=data['sw'];sc['Z_offset_EGM2008']=2.25
sc['instructions']='Filler: hide collection 03. Confidence: Solid > Color > Object. X east, Y north, Z up.'
MAP='real-mapped';EST='photo-estimated';FILL='filler';PHOTO='KshitizBathwal, Amity University Kolkata, Wikimedia Commons'
collections={}
for key,title in [(MAP,'01   Mapped'),(EST,'02   Photo estimates'),(FILL,'03   FILLER'),('rig','04   Presentation')]:
 c=bpy.data.collections.new(title);sc.collection.children.link(c);collections[key]=c
colors={MAP:(.08,.58,.54,1),EST:(.89,.44,.13,1),FILL:(.48,.32,.58,1)}
def label(o,key,conf=FILL):
 if key in feats:
  a=feats[key];src='OSM '+a['type']+'/'+str(key);date=a['date'];lic='ODbL 1.0';o['osm_id']=str(key)
  if conf==EST:src+=' + '+PHOTO;date+=' / '+cfg['photo_date'];lic+='; CC BY-SA 4.0'
 elif key=='dsm':src='Copernicus GLO-30 N22E088 (resampled)';date='2011–2015 acquisition; pixel dates unknown';lic='Copernicus DEM GLO-30'
 elif conf==EST:src=PHOTO;date=cfg['photo_date'];lic='CC BY-SA 4.0'
 else:src='Procedural visual aid';date='2026-12-27';lic='Original'
 o['source']=src;o['source_date']=date;o['confidence']=conf;o['license']=lic;o['tile']=tile;o.color=colors[conf]
 o['origin_utm']='32645:652750,2499500,2.25'
 if key in feats and 'building' in feats[key]['tags'] and conf==EST:o['estimated_height_m']=cfg['heights_m'][str(key)]
 if key in feats and 'highway' in feats[key]['tags']:o['width_status']='assumed; only centreline mapped'
 if key in feats and 'barrier' in feats[key]['tags']:o['shape_status']='symbol only; only point mapped'
feats={a['id']:a for a in data['features']}
def mat(name,h='ffffff',rough=.7,metal=0,texture=None,bump=0):
 ma=bpy.data.materials.new(name);ma.use_nodes=True
 t=ma.node_tree;n=t.nodes;bs=n.get('Principled BSDF')
 co=tuple((i/255)**2.2 for i in bytes.fromhex(h))+(1.,);ma.diffuse_color=co
 for k,v in [('Base Color',co),('Roughness',rough),('Metallic',metal)]:bs.inputs[k].default_value=v
 if texture:
  im=n.new('ShaderNodeTexImage');im.image=bpy.data.images.load(str(R/'data'/(texture+'.jpg')),check_existing=True);im.location=(-660,320)
  t.links.new(im.outputs['Color'],bs.inputs['Base Color'])
  if bump:
   b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.32;b.inputs['Distance'].default_value=bump;b.location=(-310,-320)
   t.links.new(im.outputs['Color'],b.inputs['Height']);t.links.new(b.outputs['Normal'],bs.inputs['Normal'])
 return ma
lime=mat('Weathered limestone',texture='lime',bump=.05);ivory=mat('Chalk','f6eedc');sand=mat('Sandstone','cdad88')
cement=mat('Precast',texture='cement',bump=.06);pave=mat('Running bond',texture='paving',bump=.05)
tarmac=mat('Macadam',texture='bitumen',bump=.05);grass=mat('Lawn',texture='meadow',bump=.13)
screen=mat('Jali | adapted photograph CC BY-SA 4.0',texture='screen',bump=.23)
alloy=mat('Aluminium','b2c3c4',.31,.66);rail=mat('Graphite','25373b',.42,.4);black=mat('Recess','172228')
glass=[mat('Solar glass %d'%i,c,.18,.49) for i,c in enumerate(['38616b','38616f','4a7380','244353','34545f','648b91'])]
pv=mat('PV array',rough=.29,metal=.32,texture='pv');wood=mat('Teak','96613a');gold=mat('Brass','ca9c52',.45,.43)
soil=mat('Gravel','927963');bark=mat('Bark','66513b');fol=[mat('Foliage %d'%i,c) for i,c in enumerate(['385832','507435','769141','9bad55','3a663e','29472a','86a54c','5a843e'])]
up=V((0,0,1));X=V((1,0,0));Y=V((0,1,0))
def v(p,z=0):return V((p[0],p[1],z))
def coords(p,z=0):return [v(a,z) for a in p]
def loop(P):return zip(P,P[1:]+P[:1])
def poly(key):return coords(feats[key]['p'])
def inside(a,P):
 return sum((b.y>a.y)!=(c.y>a.y) and a.x<(c.x-b.x)*(a.y-b.y)/(c.y-b.y)+b.x for b,c in loop(P))%2==1
def tag(k,c,n):
 global group
 group=(k,c,n)
batches=defaultdict(lambda:[[],[],[],[],{}])
def face(pts,m,uv=None):
 vertices,faces,ids,uvs,mats=batches[group]
 if m not in mats:mats[m]=len(mats)
 faces.append(tuple(range(len(vertices),len(vertices)+len(pts))));vertices.extend([tuple(p) for p in pts]);ids.append(mats[m])
 if uv is None:
  a=(pts[1]-pts[0]);b=pts[-1]-pts[0]
  uv=[(0,0),(a.length/4,0),(a.length/4,b.length/4),(0,b.length/4)][:len(pts)]
 uvs.extend(uv)
def emit(g):
 k,c,n=g;verts,fs,ids,uvs,mats=batches.pop(g)
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],fs)
 for m in mats:mesh.materials.append(m)
 mesh.polygons.foreach_set('material_index',ids)
 uv=mesh.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',[a for pt in uvs for a in pt])
 mesh.update();o=bpy.data.objects.new(n,mesh);collections[c].objects.link(o);label(o,k,c)
 return o
def box(o,a,b,h,m,d=X):
 e=up.cross(d);u=d*(a/2);w=e*(b/2);z=up*(h/2)
 P=[o-u-w-z,o+u-w-z,o+u+w-z,o-u+w-z]
 face(P[::-1],m);face([p+z*2 for p in P],m)
 for p,q in loop(P):face([p,q,q+z*2,p+z*2],m)
def strip(a,b,width,base,h,m):
 if (b-a).length>.001:box((a+b)*.5+up*(base+h*.5),(b-a).length,width,h,m,(b-a).normalized())
def pipe(a,b,r,m,N=8,r2=None):
 axis=(b-a).normalized();u=axis.orthogonal().normalized();w=axis.cross(u)
 D=[u*cos(pi*2*i/N)+w*sin(pi*2*i/N) for i in range(N)]
 P=[a+d*r for d in D];Q=[b+d*(r if r2==None else r2) for d in D]
 for i in range(N):face([P[i-1],P[i],Q[i],Q[i-1]],m)
 if N<=4:return
 for i in range(1,N-1):face([Q[0],Q[i],Q[i+1]],m);face([P[0],P[i+1],P[i]],m)
def plate(P,z,m,thick=0):
 if sum(a.cross(b).z for a,b in loop(P))<0:P=P[::-1]
 for tri in geometry.tessellate_polygon([P]):
  q=[P[i]+up*z for i in tri]
  if (q[1]-q[0]).cross(q[2]-q[0]).z<0:q.reverse()
  face(q,m,[(p.x/5,p.y/5) for p in q])
  if thick:face([p-up*thick for p in reversed(q)],m)
 if thick:
  for a,b in loop(P):face([a+up*(z-thick),b+up*(z-thick),b+up*z,a+up*z],m)
def arc(o,r,a=0,b=360,n=64):
 return [o+r*V((cos(radians(a+(b-a)*i/n)),sin(radians(a+(b-a)*i/n)),0)) for i in range(n+1)]
def ring(o,r,w,z,h,m,a=0,b=360,n=64):
 l=arc(o,r-w/2,a,b,n);r=arc(o,r+w/2,a,b,n)
 for i in range(n):
  p=[l[i],r[i],r[i+1],l[i+1]];face([j+up*(z+h) for j in p],m)
  for a1,b1 in [(r[i],r[i+1]),(l[i+1],l[i])]:face([a1+up*z,b1+up*z,b1+up*(z+h),a1+up*(z+h)],m)
def path(P,w,z,m):
 L=[];H=[]
 for i,p in enumerate(P):
  a=(p-P[i-1]).normalized() if i else (P[1]-p).normalized()
  b=(P[i+1]-p).normalized() if i<len(P)-1 else a
  d=up.cross((a+b).normalized())*(w/2/max(.5,a.dot((a+b).normalized())))
  L.append(p-d+up*z);H.append(p+d+up*z)
 for i in range(len(P)-1):
  q=[L[i],L[i+1],H[i+1],H[i]];face(q,m,[(p.x/5,p.y/5) for p in q])
# Terrain and access. Campus hardscape deliberately level above coarse DSM.
tag('dsm',MAP,'Surface | GLO-30')
DEM=data['DSM25']
def point(i,j):return V((25*i,25*j,DEM[j][i]-2.25-.05))
for j in range(10):
 for i in range(10):
  q=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
  for p in [q[:3],[q[2],q[3],q[0]]]:face(p,grass,[(a.x/6,a.y/6) for a in p])
tag('plane',FILL,'Grade | verges')
plate(coords([(0,0),(250,0),(250,250),(0,250)]),-1.44,soil,1.63)
# Level verge at the road; let the coarse DSM show through beyond the developed area.
plate(coords([(42,0),(250,0),(250,177),(118,196),(116,250),(46,250),(45,154),(0,148),(0,132),(45,126),(45,70),(12,67),(12,13),(6,13),(5,0)]),.015,grass,1.5)
plate(coords([(0,229),(120,225),(125,250),(0,250)]),.018,grass,1.5)
plate(coords([(126,0),(220,0),(253,0),(253,94),(289,94),(289,-30),(207,-30),(187,-17),(146,-12)]),.027,pave,1.62)
# Neutral presentation surface outside the tile, kept out of GLB.
tag('stage',FILL,'Backdrop | presentation only')
box(v((125,125),-4.1),12000,12000,2,mat('Backdrop','d4d6ca'))
stage=emit(group);collections[FILL].objects.unlink(stage);collections['rig'].objects.link(stage)
tag('base',EST,'Courtyard | hardscape')
plate(coords([(93,0),(250,0),(250,165),(120,170),(106,133)]),.042,pave,.055)
tag(513994267,MAP,'Parcel | OSM 513994267')
for a,b in loop(poly(513994267)):
 if not any(a[i]==b[i] and a[i] in [0,250] for i in [0,1]):strip(a,b,.09,.044,.006,sand)
roads=[]
for f in data['features']:
 t=f['tags'];key=f['id'];p=coords(f['p'])
 if 'barrier' in t:
  tag(key,MAP,'Gate point | '+str(key));ring(p[0],.56,.1,.09,.01,gold,n=16)
 if 'highway' not in t:continue
 public=t['highway']=='residential';wide=key in [513994265,1026649507,1026646713,1026646714]
 width=7.5 if public else 4.5
 roads.append((p,width))
 tag(key,MAP,'Way | '+str(key))
 path(p,width+.44,.052,cement);path(p,width,.062+(key%13)*.0008,tarmac if public or key not in [1026646705,1026646707] else pave)
 tag('stripes',FILL,'Edges | dashed lines')
 if wide:
  for a,b in zip(p,p[1:]):
   d=(b-a).normalized();e=up.cross(d)
   for sign in [-1,1]:
    s=e*(sign*(width/2-.22));strip(a+s,b+s,.10,.078,.007,ivory)
   for i in range(1,int((b-a).length)-2,6):strip(a+d*i,a+d*(i+2.7),.13,.08,.006,ivory)
tag('access',FILL,'Paving | median and sidewalks')
for x,w in [(49.4,2.7),(62.45,6.3),(75.45,2.6)]:
 p=coords([(x,0),(x+26,223)])
 path(p,w,.025,cement);path(p,w-.28,.031,grass if w>4 else pave)
# Architectural layers. The mapped slab is separate from every inferred vertical dimension.
HALL,EAST,NORTH=636817189,636817190,999307541
for key in [HALL,EAST,NORTH]:
 tag(key,MAP,'Footprint | '+str(key));plate(poly(key),.145,cement,.12)
def curtain(a,b,bottom,top,rows,step,dist=.0):
 d=(b-a).normalized();n=d.cross(up);l=(b-a).length;nc=max(1,round(l/step));w=l/nc;h=(top-bottom)/rows
 for i in range(nc):
  A=a+d*(i*w)+n*dist;B=A+d*w
  box(A+n*.06+up*((bottom+top)/2),.074,.145,top-bottom,alloy,d)
  for j in range(rows):
   z=bottom+j*h
   m=glass[random.choices(range(6),weights=[4,5,4,2,4,1])[0]]
   face([A+up*z,B+up*z,B+up*(z+h),A+up*(z+h)],m)
 for i in range(rows+1):
  z=bottom+h*i
  strip(a+n*(dist+.04),b+n*(dist+.04),.135,z,.085,rail)
  if i>0 and i<rows:strip(a+n*(dist+.02),b+n*(dist+.02),.048,z-.4,.37,glass[3])
def lattice(a,b,z,h):
 d=(b-a).normalized();n=d.cross(up)
 # Photographic texture is rectified from the licensed 2018 west-facing elevation.
 A=a+n*.55;B=b+n*.55
 face([A+up*z,B+up*z,B+up*(z+h),A+up*(z+h)],screen,[(0,0),((b-a).length/145,0),((b-a).length/145,1),(0,1)])
 L=(b-a).length;N=max(1,round(L/3.7))
 for i in range(N+1):box(A+d*(L*i/N)+up*(z+h/2),.12 if i%4 else .23,.34,h,ivory,d)
 for i in range(5):strip(A,B,.28,z+i*h/4,.115,ivory)
 for y in [z-.37,z+h]:strip(A,B,1.62,y,.45,lime)
def plant(o,u,h):
 box(o+up*(h+.68),3.15,2.2,1.34,cement,u)
 for j in [-.73,.73]:
  a=o+u*j+up*(h+1.36);pipe(a,a+up*.07,.57,rail,12);pipe(a+up*.07,a+up*.12,.15,alloy)
def bank(o,u,n,m,h,step=2.3):
 for i in range(n):
  for j in range(m):
   a=o+u*(i*step)+up*(h+.56+j*.02)+up.cross(u)*(j*3.88)
   box(a,step-.06,3.75,.18,pv,u)
   box(a-up*.35,.21,1.7,.64,rail,u)
def text3(s,o,d,size,material):
 font=bpy.data.curves.new('Fascia','FONT');font.body=s;font.size=size;font.align_x='CENTER';font.align_y='CENTER';font.extrude=.09;font.bevel_depth=.012;font.space_character=1.08
 obj=bpy.data.objects.new('Fascia | '+s,font);collections[EST].objects.link(obj);label(obj,EAST,EST)
 obj.location=o;obj.rotation_euler=Matrix([d,up,d.cross(up)]).transposed().to_euler();obj.data.materials.append(material)
 bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.ops.object.convert(target='MESH');obj.select_set(False)
for key in [NORTH,EAST]:
 P=poly(key);h=cfg['heights_m'][str(key)]
 if sum(a.cross(b).z for a,b in loop(P))<0:P=P[::-1]
 tag(key,EST,'North | curtain wall' if key==NORTH else 'East | screens')
 plate(P,h,cement,.5)
 for a,b in loop(P):
  d=(b-a).normalized();n=d.cross(up);L=(a-b).length
  front=(key==NORTH and n.y<-.8) or (key==EAST and n.x<-.8)
  curtain(a,b,.145,7.5,2,1.7,-.05)
  for i in range(max(1,round(L/7.5))):
   o=a+d*(i+.42)*L/max(1,round(L/7.5))+n*.72
   pipe(o+up*.1,o+up*7.6,.38,lime,12)
  strip(a,b,2.6,7.32,.49,lime)
  if front:
   lattice(a,b,7.93,12.5 if key==NORTH else 13.05)
   if key==EAST:
    strip(a,b,1.68,21,2.8,lime)
    text3('AMITY UNIVERSITY',a+d*(L-29.8)+n*.878+up*22.38,d,2.83,rail)
  if key==NORTH:
   s=20.6 if front else 7.74
   curtain(a,b,s,h,5 if front else 8,1.47,.31)
   for fixed in [.058,.934]:
    if front or L<40:box(a+d*L*fixed+n*.56+up*10.4,3.13,1.2,20.5,lime,d)
   strip(a+n*.25,b+n*.25,1.5,20.6,.34,ivory)
   for y in [25.1,29.45,33.7,37.89]:strip(a+n*.54,b+n*.54,.63,y,.10,alloy)
  elif not front:
   curtain(a,b,7.7,h,4,1.7)
   for i in range(0,int(L),4):box(a+d*i+n*.34+up*15.74,.78,.84,16.1,lime,d)
   for y in [11.4,15.5,19.5,23.35]:strip(a,b,1.1,y,.47,lime)
  strip(a,b,.46,h,.87,rail if key==NORTH else lime)
  strip(a,b,.51,h+.87,.09,alloy)
 tag('roof',FILL,'Plant | screens and equipment')
 if key==NORTH:
  u=V((.992,-.127,0)).normalized()
  for i in range(6):
   for j in range(3):plant(v((148,135))+u*i*4+up.cross(u)*j*3.5,u,h)
  bank(v((184,130)),u,17,5,h)
  for i in [0,1]:box(v((169,148),h+1.6)+u*10*i,7,6,3.2,cement,u)
 else:
  u=V((.113,.994,0)).normalized()
  for i in range(15):plant(v((244,91))+u*3.4*i,u,h)
  for i in range(3):
   for j in range(4):plant(v((241,-8))+u*i*4-up.cross(u)*j*3.4,u,h)
  bank(v((259,16)),u,24,6,h)
  for i in range(3):box(v((265,5+27*i),h+1.85)+X*3*i,8,12,3.7,lime,u)
# The curved roof follows all 24 source edges, without axis-aligned substitution.
tag(HALL,EST,'Hall | folded eaves')
P=poly(HALL)[::-1];h=cfg['heights_m'][str(HALL)]
plate(P,h,cement,.64);plate(P,4.62,lime,.27)
for a,b in loop(P):
 d=(b-a).normalized();n=d.cross(up);L=(b-a).length
 curtain(a,b,.14,10.62,3,1.47)
 strip(a,b,2.25,4.4,.26,lime);strip(a,b,2.42,10.37,1.05,lime)
 strip(a+n*2.6,b+n*2.6,.32,10.94,.47,ivory)
 N=max(1,round(L/1.42))
 for i in range(N):
  q=a+d*(L*i/N)
  strip(q-n*.28,q+n*2.75,.19,10.98,.26,ivory)
  if i%4==0:
   pipe(q+n*.68+up*.09,q+n*.68+up*10.61,.24,ivory,10)
   pipe(q+n*.68+up*8.65,q+n*2.57+up*11,.115,ivory,6)
for y in [56,88]:
 box(v((139.4,y),2.58),2,1.04,5,lime)
box(v((137.8,57),4.55),6.6,10.5,.49,lime);box(v((134.49,57),4.54),.08,10.5,.17,gold)
for i in range(4):
 box(v((139.48,54.75+i*1.5),2.11),.12,1.37,3.84,glass[3])
 box(v((139.4,54.75+i*1.5),2.21),.08,.055,.96,alloy)
for i in range(3):box(v((137+i*.87,57),.16+i*.114),1,10,.22,sand)
# Ribs observed in the aerial. Positions, PV pattern and services not surveyed.
o=v((182,65))
for a,b in loop(arc(o,7,30,390,6)[:-1]):
 strip(a,b,.64,h,1.2,lime);strip(a,b,.88,h+1.2,.13,alloy)
plate(arc(o,7,30,390,6)[:-1],h+.6,glass[3])
def curve(a,b,c,d,n=28):
 a,b,c,d=coords([a,b,c,d])
 return [a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3 for t in [i/n for i in range(n+1)]]
ribs=[curve((148,95),(161,76),(201,76),(219,95)),curve((140,56),(171,61),(185,39),(176,-8)),curve((225,64),(191,59),(175,42),(176,-8))]
for S in ribs:
 path(S,1.9,h+.12,rail)
 for a,b in zip(S,S[1:]):
  strip(a,b,1.02,h+.11,1.32,lime)
  strip(a,b,1.28,h+1.43,.14,ivory)
tag('PV',FILL,'Roof | panel modules')
for i in range(10):
 for j in range(14):
  a=v((145+8.1*i,2+j*8.51));d=V((.99,-.135,0)).normalized()
  if any(not inside(a+X*k+Y*l,P) for k in (-4.4,4.4) for l in (-4.9,4.9)):continue
  if (a-o).length<12 or any((a-p).length<6.25 for S in ribs for p in S):continue
  if i in (1,6) and j in (8,10,11):plant(a,d,h)
  else:bank(a-2*d-up.cross(d)*1.92,d,3,2,h,1.97)
# Public realm. No claims about access rights or exact stair dimensions.
tag('square',EST,'Forecourt | fan steps')
o=v((137,31))
plate(arc(o,11,56,295,50)+[o],.37,sand,.32)
for i in range(7):
 r=12+i*1.93
 for a,b in [(68,116),(121,173),(178,232),(237,279)]:
  ring(o,r,1.93,.041,.19+i*.3,lime,a,b,18)
  ring(o,r,1.5,.24+i*.3,.06,grass,a,b,18)
 for ang in [116,173,232]:
  ring(o,r-.48,.97,.041,.19+i*.3,cement,ang,ang+5,3);ring(o,r+.48,.97,.32+i*.3,.06,cement,ang,ang+5,3)
ring(o,25.34,2.12,.05,.15,grass,68,279)
tag('beds',EST,'Garden | entry triangle')
A=coords([(110,65),(127,74),(132,81),(131,88),(116,110),(114,109)])
plate(A,.29,grass,.25)
for a,b in loop(A):strip(a,b,.44,.05,.32,lime)
ring(v((121,84)),4,.61,.28,.31,sand)
tag('public',FILL,'Plaza | inlays')
for i in range(9):
 a=v((112.6+i*2.3,117-i*2.5));strip(a,a+Y*(5+i*2.65),.39,.046,.009,rail if i%3 else cement)
for i in range(13):
 a=v((98+i*3.25,59.65-.126*i*3.25));strip(a-Y*2.4,a+Y*2.4,.25,.085,.01,cement)
# Simple linked assets. No inferred street light or signal inventory.
for i,f in enumerate(data['features']):
 if f['id'] not in [10870223984,10870223985]:continue
 q=v(f['p'][0]);d=V((.992,-.126,0));e=up.cross(d)
 for s in [-1,1]:
  box(q+e*5*s+up*2.15,2.1,1.12,4.28,lime,d);box(q+e*5*s+up*1.33,2.25,1.24,2.55,rail,d)
 box(q+up*4.4,3.8,12,.51,lime,d);box(q+up*4.22,4,12.04,.17,gold,d)
for i in range(12):
 q=v((111+3*i,66+i*3)) if i<4 else v((113+(i-4)*3.1,120))
 if 0<i<4:continue
 box(q+up*.58,2.3,.54,.1,wood)
 for s in [-.83,.83]:box(q+X*s+up*.315,.16,.41,.54,rail)
def tuft(o,r,id):
 phase=rand(0,3);P=[]
 for j in range(1,5):
  a=pi*j/5;P.append([o+V((sin(a)*cos(phase+pi*(i+j*.45)/4),sin(a)*sin(phase+pi*(i+j*.45)/4),cos(a)*.88))*r*rand(.81,1.18) for i in range(8)])
 for i in range(8):
  face([o+up*r*.88,P[0][i-1],P[0][i]],fol[id])
  for j in range(3):
   m=fol[id if random.random()<.64 else [2,1,0][j]]
   face([P[j][i-1],P[j+1][i-1],P[j][i]],m);face([P[j][i],P[j+1][i-1],P[j+1][i]],m)
  face([P[-1][i],P[-1][i-1],o-up*r*.73],fol[5])
 # Small facets break up the silhouettes of the crown and hedge masses.
 for i in range(30 if r>.9 else 14):
  a=rand(0,2*pi);z=rand(-.67,1);d=V((cos(a),sin(a),0));e=up.cross(d)
  b=o+r*(((1-z*z)**.5)*d*.97+up*z*.89)
  m=random.choice([fol[id],fol[2],fol[4],fol[6],fol[1]])
  u=(d+up*rand(-.62,.9))*rand(.07,.18);w=e*rand(.05,.12)
  face([b-w,b+u,b+w,b-u],m);face([b-u,b+w,b+u,b-w],m)
for j in range(5):
 tag('flora',FILL,'Canopy %d'%j)
 if j<3:
  pipe(V((0,0,0)),up*4.8,.21,bark,9,.115)
  for i in range(13):
   t=(i*2.4+j);a=V((cos(t),sin(t),0));s=rand(1.3,2.5)*(1 if i<9 else .65)
   p=a*s+up*(4.4+i*.247+rand(-.48,.48))
   pipe(up*(2.27+i*.145),p,.098,bark,5,.03)
   tuft(p,rand(1.1,1.86),[4,1,7,2,6,1][(i+j)%6])
   for k in range(3):tuft(p+V((rand(-1.24,1.24),rand(-1.24,1.24),rand(-.72,.91))),rand(.55,1.05),[2,4,7,1,6][(i+j)%5])
 else:
  pipe(V((0,0,0)),up*7,.21,bark,9,.13)
  for i in range(14):
   t=i*2.4;d=V((cos(t),sin(t),0));e=up.cross(d);h=rand(.4,2.2);L=rand(2.65,3.95)
   def frond(t):return up*(7+h*t*2-2.58*t*t)+d*(t*L)
   for k in range(14):
    l=k/14;r=(k+1)/14;s=.76*(sin(pi*r)**.56)
    for side in [-1,1]:
     a=frond(l);b=frond(r);c=(d*.53+e*side-up*.54)*s
     face([a,b,b+c,a+c*.88],fol[(i+3)%5])
 template=emit(group);template.use_fake_user=False
 if j==0:trees=[]
 trees.append(template)
def tree(a,s=1,palm=False):
 idx=random.randrange(3,5) if palm else random.randrange(3);o=trees[idx].copy();collections[FILL].objects.link(o)
 o.location=a.copy();
 if a.x<41 or (a.x>120 and a.y>195):o.location.z=max(-1.0,min(.0,DEM[round(a.y/25)][round(a.x/25)]-2.34))
 o.scale=(s,s,s*rand(.85,1.2));o.rotation_euler.z=rand(0,6.283)
for x,y,s in [(116,74,.68),(117,98,.65),(121,91,.61),(125,80,.55),(116,84,.64),(119,70,.51),(110,47,.78),(112,14,.82),(141,9,.71),(144,44,.64),(130,6,.58),(152,3,.55)]:
 tree(v((x,y),.22),s)
for y in range(8,225,9):
 tree(v((63+.115*y,y)),rand(.8,1.22),y%3!=0)
 if min(abs(y-n) for n in (60,125,188))>8:tree(v((82.4+.116*y,y)),rand(.81,1.16),True)
for i in range(7):tree(v((133,126+4*i)),.67,True)
def roadclear(a):
 for line,w in roads:
  for p,q in zip(line,line[1:]):
   t=max(0,min(1,(a-p).dot(q-p)/(q-p).length_squared))
   if (p+(q-p)*t-a).length<w/2+2.6:return False
 return True
for i in range(202):
 x,y=rand(4,245),rand(4,246)
 if x>44 and y<178 or (45<x<105):continue
 a=v((x,y))
 if roadclear(a):tree(a,rand(.69,1.37),i%9==2)
for o in trees:bpy.data.objects.remove(o,do_unlink=True)
tag('flora',FILL,'Border | shrubs')
for a,b in loop(A):
 for i in range(int((b-a).length/1.1)):tuft(a+(b-a).normalized()*i*1.1+up*.55,.65,random.choice([2,6,1]))
for i in range(64):
 a=radians(68+i*3.33)
 tuft(v((137+25.18*cos(a),31+25.18*sin(a),.48)),.69,random.choice([4,1,2,7]))
for g in list(batches):emit(g)
# Daylight rig. Saved for editing; not exported as mapped infrastructure.
world=bpy.data.worlds.new('Morning atmosphere');sc.world=world;world.use_nodes=True;nt=world.node_tree
sky=nt.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_elevation=radians(31);sky.sun_rotation=radians(143);sky.sun_disc=False;sky.air_density=1.25;sky.dust_density=1.8
bg=nt.nodes.get('Background');nt.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.195
sun=bpy.data.lights.new('Sun','SUN');sun.energy=4.15;sun.color=(1,.84,.65);sun.angle=.063
def rig(name,typ):
 obj=bpy.data.objects.new(name,typ);collections['rig'].objects.link(obj);label(obj,'rig');return obj
s=rig('Sun',sun);s.rotation_euler=V((.82,.52,-.79)).to_track_quat('-Z','Y').to_euler()
cam=rig('Aerial',bpy.data.cameras.new('Camera'));sc.camera=cam
def look(o,d,lens=37):
 cam.location=V(o);cam.rotation_euler=(V(d)-V(o)).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;cam.data.clip_end=2000
look((-111,27,179),(163,75,7),49)
sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.max_bounces=4;sc.cycles.use_denoising=False;sc.cycles.seed=148
sc.render.resolution_x=1440;sc.render.resolution_y=936;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.image_settings.file_format='PNG';sc.render.filepath='//Amity.png'
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  r=area.spaces.active.region_3d;r.view_location=(146,90,0);r.view_distance=230;r.view_rotation=cam.rotation_euler.to_quaternion()
  area.spaces.active.overlay.show_overlays=False;area.spaces.active.shading.color_type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(out/(tile+'.blend')),compress=True)
stage.hide_set(True)
# glTF has tangent-space normals, not Blender height nodes. Never encode albedo as normals.
for material in bpy.data.materials:
 if material.use_nodes:
  for node in list(material.node_tree.nodes):
   if node.type=='BUMP':material.node_tree.nodes.remove(node)
bpy.ops.export_scene.gltf(use_visible=True,filepath=str(out/(tile+'.glb')),export_format='GLB',export_extras=True,export_cameras=False,export_lights=False,export_animations=False,export_yup=True)
print('SUCCESS',len(sc.objects))
