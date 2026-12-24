"""Author the original modular neighbourhood kit in metres. Blender 5.3."""
import bpy as b, json, math, random, os, base64, struct, numpy as np, bmesh
from pathlib import Path
from math import sin,cos,pi,atan2,hypot
from mathutils import Vector
R=Path(__file__).resolve().parents[1]; A=R/'SourceArt'; OUT=A/'Meshes'
P=json.loads((A/'plan.json').read_text());rng=random.Random(5619)
b.ops.wm.read_factory_settings(use_empty=True)
palette={
'Concrete':['beb5a1',.8,0,'grey_plaster'],'Ivory':['fff8e5',.72,0,'grey_plaster'],'Saffron':['e3b471',.79,0,'grey_plaster'],'Clay':['b8714b',.71,0,'grey_plaster'],
'Paving':['e0caac',.69,0,'anti_skid_tiles'],'Timber':['ab714a',.42,0,'wood_table_001'],'Stone':['f1e8d4',.29,0,'marble_01'],
'Road':['4d4c4c',.57,0,'asphalt_02'],'Grass':['7a9043',.87,0,'grass_ground'],'White':['e8e6d9',.54],'Deep':['1a272a',.43,.31],'Rail':['405054',.33,.64],'Chrome':['aeb4b7',.22,.82],
'Glass':['426075',.084,.59],'Blind':['627675',.24,.37],'Window':['ffb96c',.29,.14,'',.72],'Brass':['e3ac59',.32,.64],'Ice':['e7fbff',.2,.02,'',3.6],
'Light':['ffb85e',.19,.06,'',6.5],'LampRed':['ec382c',.19,.17,'',1.2],'Teal':['145256',.38],'Red':['ac3123',.35],'Citrus':['eca62e',.41],'Leaf':['4f742c',.71],'Berry':['c44857',.69],'Blue':['296881',.39],
'Ochre':['dd932b',.61],'Roof':['636665',.57],'Rubber':['19191b',.75],'Water':['1b625f',.13,.42],'Burgundy':['971f2f',.165,.62],'Linen':['e1cba3',.94],'Ink':['1e303e',.9]}
for t,p in [('tree_small_02_trunk','tree_small_02'),('tree_small_02_branches','tree_small_02_branch'),('tree_small_02_leaves','tree_small_02_leaves'),('shrub_01','shrub_01'),('street_lamp_01','street_lamp_01')]:
 palette[t]=['ffffff',.73,.01,p]
palette['street_lamp_01_glass']=palette['Glass'];palette['street_lamp_01_bulb']=palette['Light']
def mat(n):
 m=b.data.materials.get(n)
 if m:return m
 m=b.data.materials.new(n);m.use_nodes=True
 c,r,z,*etc=palette[n]+[0] if len(palette[n])==2 else palette[n]
 bs=m.node_tree.nodes.get('Principled BSDF');col=[(v/255)**2.2 for v in bytes.fromhex(c)]+[1]
 bs.inputs['Base Color'].default_value=col;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=z;m.diffuse_color=col
 if len(etc)>1:bs.inputs['Emission Color'].default_value=col;bs.inputs['Emission Strength'].default_value=etc[1]
 if etc and etc[0]:
  p=A/'Textures'/(etc[0]+'_diff.jpg')
  if p.exists():
   im=m.node_tree.nodes.new('ShaderNodeTexImage');im.image=b.data.images.load(str(p),check_existing=True)
   m.node_tree.links.new(im.outputs[0],bs.inputs['Base Color'])
 return m
V=[];F=[];M=[];stats={};objs={}
def add(v,f,m):
 i=len(V);V.extend(v);F.extend([tuple(i+j for j in q) for q in f]);M.extend([m]*len(f))
def box(m,x,y,z,w,d,h,a=0):
 # Avoid coincident faces on abutting structural layers.
 jitter=(len(F)*.61803398875%1)*.0039
 h+=jitter;w+=jitter;d+=jitter
 c,s=cos(a),sin(a)
 add([(x+c*u-s*v,-y-s*u-c*v,z+k*h*.5) for k in (-1,1) for u,v in [(-w/2,d/2),(w/2,d/2),(w/2,-d/2),(-w/2,-d/2)]],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
def rod(m,p,q,r,N=10,r2=None):
 p=Vector((p[0],-p[1],p[2]));q=Vector((q[0],-q[1],q[2]));v=(q-p).normalized()
 a=v.orthogonal().normalized();h=v.cross(a)
 add([tuple(c+rad*(cos(i*2*pi/N)*a+sin(i*2*pi/N)*h)) for c,rad in [(p,r),(q,r if r2==None else r2)] for i in range(N)], [tuple(range(N))[::-1],tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)],m)
def ball(m,x,y,z,r,s=1,h=1):
 n=8;v=[(x,-y,z-h*r)]+[(x+r*cos(2*pi*i/n)*sin(j*pi/5),-y+r*s*sin(2*pi*i/n)*sin(j*pi/5),z-r*h*cos(j*pi/5)) for j in range(1,5) for i in range(n)]+[(x,-y,z+r*h)]
 f=[]
 for i in range(n):
  a=i+1;c=(i+1)%n+1;f+=[(0,c,a),(33,a+24,c+24)]+[(a+k,c+k,c+k+n,a+k+n) for k in range(0,n*3,n)]
 add(v,f,m)
def sign(text,x,y,z,w,h,m='White',side=1):
 txt=b.data.curves.new('Lettering','FONT');txt.body=text;txt.align_x='CENTER';txt.align_y='CENTER';txt.extrude=.009;txt.resolution_u=4
 font=Path('/System/Library/Fonts/Supplemental/Arial Bold.ttf')
 if font.exists():txt.font=b.data.fonts.load(str(font),check_existing=True)
 co=b.data.objects.new('Lettering',txt);b.context.collection.objects.link(co);b.context.view_layer.update()
 ox,oy=co.dimensions[:2];g=b.data.meshes.new_from_object(co.evaluated_get(b.context.evaluated_depsgraph_get()))
 add([(x+side*pt.co.x*w/ox,-y-side*pt.co.z*.32,z+pt.co.y*h/oy) for pt in g.vertices],[tuple(p.vertices) for p in g.polygons],m)
 b.data.objects.remove(co,do_unlink=True);b.data.meshes.remove(g)
def save(name,bevel=0,collision=True):
 name='SM_'+name
 mesh=b.data.meshes.new(name);mesh.from_pydata(V,[],F);mesh.update()
 mats=list(dict.fromkeys(M))
 for n in mats:mesh.materials.append(mat(n))
 mesh.polygons.foreach_set('material_index',np.array([mats.index(m) for m in M],np.int32))
 ob=b.data.objects.new(name,mesh);b.context.collection.objects.link(ob)
 b.ops.object.select_all(action='DESELECT');ob.select_set(True);b.context.view_layer.objects.active=ob
 if bevel:
  md=ob.modifiers.new('Soft edges','BEVEL');md.width=bevel;md.segments=2;md.limit_method='ANGLE';md.angle_limit=1.18;md.harden_normals=True
  b.ops.object.modifier_apply(modifier=md.name)
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
 bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.000004)
 bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(mesh);bm.free()
 mesh.update();uv=mesh.uv_layers.new()
 for poly in mesh.polygons:
  x,y,z=map(abs,poly.normal);dim=2 if z>=max(x,y) else (1 if y>x else 0)
  key=mats[poly.material_index];step={'Road':5,'Grass':4,'Timber':1.5,'Paving':1.6,'Water':6}.get(key,3.6)
  for i in poly.loop_indices:
   p=mesh.vertices[mesh.loops[i].vertex_index].co;uv.data[i].uv=(p[(0,0,1)[2-dim]]/step,p[1 if dim==2 else 2]/step)
 mesh.calc_loop_triangles()
 stats[name]={'triangles':len(mesh.loop_triangles),'size':[round(x,3) for x in ob.dimensions],'slots':mats,'collision':collision}
 b.ops.export_scene.fbx(filepath=str(OUT/(name+'.fbx')),use_selection=True,axis_forward='-Y',axis_up='Z',use_space_transform=False,mesh_smooth_type='FACE',add_leaf_bones=False,path_mode='STRIP')
 objs[name]=ob;V.clear();F.clear();M.clear()
def tower(name,w,d,n,bays):
 a=w/2;f=d/2;H=n*2.86;start=3.62
 box('Concrete',0,0,.065,w,d,.13)
 # open, parkable stilt storey
 for x in np.linspace(-a+.45,a-.45,bays+1):
  for y in [-f+.63,0,f-.63]:
   box('Ivory',x,y,1.93,.54,.54,3.6);box('Roof',x,y,.52,.565,.565,.84)
  box('Concrete',x,0,3.38,.59,d,.32)
 box('Concrete',0,0,start,w+.07,d+.22,.25)
 box('Ivory',0,0,start+H/2,w,d,H)
 box('Concrete',0,0,start+H+.08,w+.33,d+.43,.19)
 for s in [-1,1]:
  box('Ivory',0,s*f,start+H+.54,w,.17,.91)
  box('Ivory',s*(a-.07),0,start+H+.54,.15,d,.91)
  box('Saffron',0,s*(f+.14),start+H/2,2.91,.31,H+.75)
  box('Deep',0,s*(f+.32),start+H/2,2.04,.075,H-.08)
  box('Teal',0,s*(f+.88),3.09,4.02,2.3,.21)
  for k in [-1,1]:
   box('Concrete',k*1.71,s*(f+1.59),1.57,.28,.28,3.04)
   rod('Roof',(k*(a-.32),s*(f+.16),.18),(k*(a-.32),s*(f+.16),start+H),.066)
   for fl in range(n):
    z=start+fl*2.86
    box('Glass',s*(a+.018),k*d*.26,z+1.52,.075,1.56,1.29)
    box('Concrete',s*(a+.15),k*d*.26,z+2.27,.42,1.85,.135)
  for fl in range(n):box('Concrete',0,s*(f+.41),start+.52+fl*2.86,2.06,.21,.91)
  for j in range(bays):
   step=(w-3.48)/bays;x=-a+.28+step*(j+.5)+(2.92 if j>=bays//2 else 0)
   balcony=j%3==1 or bays==4 and j in (1,2)
   if not balcony:box('Saffron' if j%3==0 else 'Ivory',x,s*(f+.22),start+H/2,step-.08,.47,H)
   for fl in range(n):
    z=start+fl*2.86
    glazing=rng.choices(['Glass','Blind','Window'],[63,28,9])[0]
    if balcony:
     box('Deep',x,s*(f+.025),z+1.32,step-.18,.069,2.53)
     box(glazing,x,s*(f+.081),z+1.24,step*.68,.086,2.18)
     box('Ivory',x,s*(f+.83),z+.1,step+.036,1.69,.19)
     box('Concrete',x,s*(f+1.54),z+.57,step-.035,.15,.81)
     box('Rail',x,s*(f+1.57),z+1.22,step-.035,.057,.062)
     for dx in [-.47,0,.47]:box('Rail',x+dx*step,s*(f+1.57),z+1.08,.036,.062,.25)
     if rng.random()<.25:box(rng.choice(['Blue','Clay','Linen']),x+.42,s*(f+1.63),z+.9,.68,.03,.69)
    else:
     W=min(step*.69,2.14)
     box('Deep',x,s*(f+.49),z+1.52,W+.17,.15,1.59)
     box(glazing,x,s*(f+.58),z+1.52,W,.043,1.41)
     box('Rail',x,s*(f+.612),z+1.52,.052,.058,1.42)
     box('Ivory',x,s*(f+.666),z+2.39,W+.43,.56,.125)
     box('Ivory',x,s*(f+.579),z+.731,W+.21,.265,.101)
     if rng.random()<.2:
      box('White',x+.19,s*(f+.731),z+.41,.86,.412,.52)
      box('Roof',x+.28,s*(f+.95),z+.41,.47,.037,.392)
   if balcony:
    for dx in [-1,1]:box('Ivory',x+dx*(step/2-.092),s*(f+.81),start+H/2,.18,1.66,H)
    box('Ivory',x,s*(f+.82),start+H+.1,step,1.72,.185)
 box('Concrete',0,0,1.72,3.45,4.65,3.22)
 for s in [-1,1]:
  box('Rail',0,s*2.36,1.31,1.91,.103,2.33)
  box('Chrome',0,s*2.426,1.31,.041,.05,2.33)
 box('Ivory',0,0,start+H+1.44,4.6,5.1,2.83)
 for x in [-3.9,3.9]:
  rod('Roof',(x,0,start+H+.19),(x,0,start+H+2.18),1.12,20)
  rod('Deep',(x,0,start+H+2.18),(x,0,start+H+2.37),1.1,20,.65)
 save(name)
for arg in [('Spandan',15.3,14,4,4),('Sparsh',30,22,14,8),('Spriha',40,22,14,10),('Club',38,32,3,10)]:tower(*arg)
# Shopfronts are open to walk into. Bins and trays sit on the street side.
for idx,(title,label,hue) in enumerate([('KOLKATA  CHAI','TEA    /    COFFEE    /    SINGARA','Teal'),('NEW TOWN  FRESH','FRUIT    &    VEGETABLES','Red'),('C-GATE  PHARMACY','MEDICINES     +     DAILY CARE','Blue')]):
 box('Paving',0,0,.064,7.91,6.8,.142)
 box('Ivory',0,-3.28,1.91,7.91,.19,3.77)
 box('Concrete',0,0,3.96,7.98,6.9,.25)
 for s in [-1,1]:
  box('Saffron',s*3.846,0,1.88,.211,6.61,3.65)
  box('Rail',s*3.694,3.174,1.78,.19,.24,3.36)
  box('Concrete',s*3.584,3.23,.43,.31,.32,.56)
  rod('Deep',(s*3.66,3.24,2.99),(s*3.66,5.073,2.485),.025)
  box('Light',s*1.58,1,3.818,1.89,.12,.046)
 box(hue,0,3.39,3.56,7.88,.26,1.236)
 for v in [3.014,4.115]:box('Brass',0,3.522,v,7.81,.04,.052)
 sign(title,0,3.522,3.73,6.33,.433,'Ice');sign(label,0,3.522,3.239,4.685,.135,'White')
 for i in range(24):
  m=hue if i%2==0 else 'Linen';x=(i-11.5)*.31
  for k in range(5):box(m,x,3.61+k*.315,2.938-k*.091,.309,.312,.058)
  box(m,x,5.023,2.427,.309,.041,.218)
 for x in [-2.35,0,2.35]:
  box('Timber',x,-2.743,1.56,2.18,.52,2.74)
  for j in range(5):
   z=.412+.49*j;box('Linen',x,-2.385,z,2.179,.42,.049)
   for k in range(10):
    h=rng.uniform(.204,.39);c=rng.choice(['Ochre','Teal','White','Red','Leaf','Linen','Blue'])
    box(c,x+(k-4.5)*.204,-2.318,z+.024+h*.5,.178,.216,h)
    box('White',x+(k-4.5)*.204,-2.204,z+.136,.145,.009,.073)
 box('Timber',.98,1.5,.631,4.63,.815,.99);box('Stone',.98,1.5,1.164,4.73,.914,.082)
 for j in range(12):box('Brass',j*.37-1.05,1.936,.653,.018,.014,.848)
 box('Deep',2.54,1.41,1.25,.46,.36,.085);box('Rail',2.54,1.31,1.482,.415,.092,.342)
 if idx==0:
  for x in [-.88,-.37]:
   rod('Chrome',(x,1.51,1.201),(x,1.51,1.653),.185,20,.147);rod('Deep',(x,1.51,1.659),(x,1.51,1.72),.051)
  for j in range(8):rod('Clay',(.14+j*.15,1.67,1.202),(.14+j*.15,1.67,1.326),.039,10,.055)
  for x in [-2.41,1.41]:
   box('Timber',x,5.66,.812,1.24,.68,.073)
   for dx in [-.46,.46]:
    for dy in [-.228,.228]:box('Rail',x+dx,5.66+dy,.395,.038,.038,.803)
    for sy in [-.731,.731]:
     rod('Teal',(x+dx,5.66+sy,.012),(x+dx,5.66+sy,.501),.161,16,.126)
     rod('Timber',(x+dx,5.66+sy,.501),(x+dx,5.66+sy,.551),.19,16)
 if idx==1:
  for i in range(5):
   x=-.82+i*.866
   for j in range(3):
    box('Timber',x,3.44,.146+j*.25,.831,.851,.237)
    for k in range(3):box('Deep',x,3.868,.128+j*.25+(k-1)*.066,.738,.009,.017)
   for dx in range(5):
    for dy in range(5):ball(['Red','Citrus','Leaf','Berry','Ochre'][i],x+(dx-2)*.146,3.44+(dy-2)*.143,.818+rng.random()*.031,.078)
 if idx==2:
  for w,h in [(.96,.27),(.27,.954)]:box('Light',-2.831,3.093,2.23,w,.083,h)
  for s in [-1,1]:
   box('White',s*3.09,-.45,1.15,.78,.8,1.99)
   box('Glass',s*3.09,-.018,1.2,.61,.073,1.714)
 save(['Chai','Fresh','Pharmacy'][idx])
# Pond crossing, projecting timber deck, stone bank steps and handrails
for j in range(140):
 box('Timber',0,(j-69.5)*.3,.23,5,.294,.139)
for s in [-1,1]:
 for j in range(22):box('Deep',s*2.42,-21+2*j,.803,.122,.122,1.361)
 for z in [.651,1.331]:box('Timber',s*2.42,0,z,.109,42.081,.105)
 rod('Rail',(s*1.98,-21,.142),(s*1.98,21,.142),.105)
save('Bridge',.008)
for z,y in [(.485,.01),(.72,-.24),(.91,-.271)]:
 for i in range(2):box('Timber',0,y+(i-.5)*(.208 if z<.5 else .026),z+(i-.5)*(.008 if z<.5 else .094),2.19,.19 if z<.5 else .038,.048 if z<.5 else .087)
for s in [-1,1]:
 for v in [-.184,.184]:rod('Rail',(.841*s,v,0),(.841*s,v,.474),.036)
 rod('Rail',(.841*s,-.205,.43),(.841*s,-.33,1.022),.029)
 rod('Rail',(.841*s,-.214,.437),(.841*s,.224,.437),.029)
save('Seat',.006)
# CarConcept's exterior and wheel geometry from the existing browser game.
colors=['Rubber','Glass','Deep','Rail','Rail','Rubber','Rail','Rail','Deep','Linen','Deep','Burgundy','Ochre','LampRed','Ice','Chrome','Clay','Chrome','Rubber','Rubber','Roof','Chrome']
for slot,wheel,n,data in json.loads((R.parent/'Source/src/coupe.json').read_text()):
 buf=base64.b64decode(data);pts=np.frombuffer(buf,'<i2',3*n).reshape(-1,3)*.0001;faces=np.frombuffer(buf,'<u2',offset=9*n+n%2).reshape(-1,3)
 if slot==2 and n>25000:continue
 for side,axle in ([(s,t) for s in [-1,1] for t in [-1.314,1.485]] if wheel else [(1,0)]):
  xyz=np.column_stack([(pts[:,0]+(.977 if wheel else 0))*side,-pts[:,2]-axle,pts[:,1]+(.384 if wheel else 0)])
  add(xyz.tolist(),faces[:,::side].tolist(),colors[slot])
box('Deep',0,-1.931,.5,1.41,.114,.18);box('LampRed',0,-1.997,.549,1.35,.02,.029)
save('GT')
# Garden home interiors share the walkable, asymmetric plans from the browser edition.
for num,plan in enumerate(P['homes'],1):
 for o in plan['parts']:
  x,y,w,d=o['x'],o['z'],o['w'],o['d'];n=o.get('name')
  if not n:
   color={'glass':'Glass','wall':'Ivory','tile':'Stone','wood':'Timber','stone':'Concrete'}.get(o['m'],'Linen')
   box(color,x,y,o['y'],w,d,o['h'])
  elif n=='bed':
   box('Timber',x,y,.22,w,d,.35);box('Linen',x,y,.514,w-.02,d-.02,.235);box('Teal',x,y-.29,.689,w,.59*d,.108)
   for dx in [-.372,.372]:box('White',x+dx,y+.721,.71,.68,.429,.13)
  elif n=='sofa':
   box('Teal',x,y,.37,w,d,.594);box('Teal',x+.39,y,.817,.174,d,.568)
   for s in [-1,1]:box('Citrus',x+.074,y+s*.67,.83,.24,.41,.372)
  elif n in ['desk','table']:
   box('Timber',x,y,.78,w,d,.076)
   for i in [-1,1]:
    for j in [-1,1]:box('Rail',x+i*w*.42,y+j*d*.42,.38,.057,.057,.76)
  elif n=='kitchen':
   box('Timber',x,y,.45,w,d,.86);box('Stone',x,y,.928,w+.04,d+.035,.088)
   for j in range(5):
    X=x+(j-2)*w*.2
    box('Teal',X,y+d*.5,.49,w*.2-.019,.046,.764);box('Brass',X,y+d*.5+.042,.764,.189,.044,.041)
   for i in [-.92,-.51]:rod('Rail',(x+i,y,.975),(x+i,y,1.01),.141)
   box('Chrome',x+.47,y,.983,.74,.441,.026)
  elif n=='wardrobe':box('Timber',x,y,1.14,w,d,2.28)
  elif n=='bath':
   ball('White',x,y,.36,.34,1.18,.63);box('White',x,y-.31,.68,.53,.23,.71)
  elif n=='shower':
   rod('Chrome',(x,y,0),(x,y,2.16),.021);rod('Chrome',(x,y,2.16),(x,y+.27,2.16),.017)
 for a in plan['areas']:
  if a['name'].startswith('Bedroom'):box('Timber',a['x'],a['z'],.008,a['w']-.135,a['d']-.135,.014)
  if a['name']=='Balcony':box('Paving',a['x'],a['z'],.008,a['w']-.135,a['d']-.135,.014)
 save('Home'+str(num))
(A/'materials.json').write_text(json.dumps(palette,indent=1))
(A/'kit.json').write_text(json.dumps(stats,indent=1))
print('KIT',[(k,v['triangles']) for k,v in stats.items()])
(R/'Saved'/'Art').mkdir(exist_ok=True,parents=True)
b.ops.wm.save_as_mainfile(filepath=str(R/'Saved'/'Art'/'TownKit.blend'))
