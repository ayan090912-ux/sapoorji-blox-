"""Blender background builder for the C Gate, J Gate and New Town Heights street kit."""
from pathlib import Path
kit=Path(__file__).with_name('kit.py')
exec(kit.read_text().split("for arg in [('Spandan'")[0])
def post(m,x,y,z,h,r=.03):rod(m,(x,y,z),(x,y,h),r,12)
def plank(m,x,y,z,w,d,h):box(m,x,y,z,w,d,h)
def railing(x,y,w):
 for s in [-1,1]:post('Steel' if 'Steel' in palette else 'Chrome',x+s*w*.49,y,0,1,.039)
 for z in [.35,.62,.97]:rod('Rail',(x-w/2,y,z),(x+w/2,y,z),.023)
def awning(x,y,z,w,d,colour):
 # Taut fabric on a sloping metal frame, with a sewn valance.
 for s in [-1,1]:
  rod('Rail',(x+s*w*.487,y,z-.93),(x+s*w*.487,y+d,z-.4),.023)
 for k in range(8):
  a=k/8; b1=(k+1)/8
  for u in [0,.027]:
   v=[(x+sx*w*.5,-(y+t*d),z-.4*t-.042*sin(pi*t)+u) for t,sx in [(a,-1),(a,1),(b1,1),(b1,-1)]]
   add(v,[((0,1,2,3) if not u else (3,2,1,0))],colour)
 box(colour,x,y+d,z-.5,w,.035,.214)
 box('Linen',x,y+d+.021,z-.572,w,.01,.02)
 for dx in (-.47,0,.47):rod('Chrome',(x+dx*w,y,z-.05),(x+dx*w,y+d,z-.45),.022)
def binbox(x,y,z,w=.81,m='Teal'):
 box(m,x,y,z+.125,w,.49,.25)
 for k in range(4):box('Rail',x,y+.249,z+.04+.047*k,w*.94,.007,.015)
 box(m,x,y,z+.26,w+.04,.528,.043)
def fruit(x,y,z,m):
 for j in range(3):
  for k in range(7):
   ball(m,x+(k-3)*.104+rng.uniform(-.008,.008),y+(j-1)*.133,z+rng.uniform(.006,.032),rng.uniform(.044,.062),1,1.08)
def bottles(x,y,z,num,col):
 for j in range(num):
  xx=x+j*.117
  post(col,xx,y,z,z+.239,.047);post('White',xx,y,z+.048,z+.156,.049)
  post(col,xx,y,z+.234,z+.282,.024);post('Red',xx,y,z+.282,z+.305,.029)
def products(x,y,z,N=9):
 for k in range(N):
  colour=rng.choice(['Ochre','Red','Teal','White','Citrus','Blue','Leaf','Linen'])
  h=rng.uniform(.17,.32); xx=x+k*.185
  box(colour,xx,y,z+h*.5,.165,.192,h)
  box('White',xx,y+.099,z+h*.54,.115,.009,h*.27)
def ac(x,y,z):
 box('Linen',x,y,z,1.08,.52,.694)
 for j in range(18):box('Rail',x-.4+.033*j,y+.265,z,.014,.023,.55)
 for k in range(10):box('Concrete',x+.315,y+.28,z+.04*(k-5),.26,.033,.019)
 for u in [-.39,.39]:box('Deep',x+u,y,z-.39,.043,.703,.064)
def lightstrip(x,y,z,w):
 box('Deep',x,y,z,w,.073,.055);box('Ice',x,y,z-.033,w*.96,.064,.018)
def cart(x,y):
 for a in [-.93,.93]:
  for b1 in [-.36,.36]:
   xx=x+a;yy=y+b1
   post('Deep',xx,yy,.095,1.21,.027)
   rod('Rubber',(xx-.024,yy,.13),(xx+.024,yy,.13),.123,16)
 box('Timber',x,y,.63,2.12,.92,.14)
 for i,col in enumerate(['Citrus','Leaf','Berry']):
  xx=x+.685*(i-1);binbox(xx,y,.7,.638,'Leaf');fruit(xx,y,.972,col)
for grocery in [True,False]:
 hue='Teal' if grocery else 'Burgundy'
 box('Concrete',0,0,.065,8.75,6.19,.16)
 box('Paving',0,0,.16,8.66,6.1,.043)
 box('Ivory',0,-3,2.36,8.78,.21,4.61)
 box('Roof',0,0,4.38,8.8,6.32,.26)
 for s in [-1,1]:
  box('Concrete',s*4.24,0,2.35,.27,6.1,4.58)
  box('Ivory',s*3.99,2.91,2.03,.5,.57,4.02)
  box('Stone',s*3.975,3.22,.55,.52,.04,.83)
  for i in range(3):box('Rail',3.677*s+i*.032,3.11,1.69,.03,.081,2.958)
  for k in range(5):
   box('Timber',s*3.89,-2.2+k*.98,1.49,.363,.945,2.57)
   for j in range(5):box('Linen',s*3.75,-2.2+k*.98,.35+j*.47,.44,.912,.04)
 for i in range(5):
  x=(i-2)*1.587
  box('Timber',x,-2.574,1.707,1.57,.449,3.01)
  for k in range(6):
   z=.48+k*.443
   box('Linen',x,-2.212,z,1.537,.516,.061)
   if (i+k)%4==0:bottles(x-.66,-2.095,z+.035,12,'Glass')
   else:products(x-.656,-2.084,z+.036,8)
 for j in range(8):box('Rail',0,3.153,2.82+j*.052,7.43,.1,.042)
 box('Deep',0,3.18,3.771,8.721,.285,1.135)
 box(hue,0,3.337,3.776,8.56,.049,1.039)
 sign('NITU GROCERY' if grocery else 'AMRIT SUDHA',0,3.375,3.883,5.569,.43,'White' if grocery else 'Linen')
 sign('RICE    OIL    DAIRY    PROVISIONS' if grocery else 'SWEETS    MISHTI DOI    SNACKS',0,3.371,3.489,4.17,.127,'White')
 awning(0,3.07,3.109,7.629,1.724,'Saffron' if grocery else 'Burgundy')
 for x in [-3.22,-.72,2.23]:
  lightstrip(x,2.401,3.68,1.66)
  box('Deep',x,3.375,4.34,.28,.355,.08)
  box('White',x,3.455,4.291,.252,.202,.034)
 ac(2.93,2.802,4.942)
 box('Concrete',0,0,4.61,8.78,6.3,.202)
 box('Concrete',0,-2.84,5,8.798,.16,.903)
 if grocery:
  for i in range(4):
   for j in range(3):
    x=.46+i*.79;y=2.72+j*.495;z=1.025-.249*j
    box('Deep',x,y,z*.5,.732,.433,z-.028)
    binbox(x,y,z,.739,'Teal' if j!=2 else 'Red');fruit(x,y,z+.282,['Berry','Citrus','Leaf','Ochre'][(j+i)%4])
  box('Glass',-2.934,2.01,1.323,1.263,1.073,2.32)
  for j in range(5):
   z=.403+.337*j
   box('White',-2.934,2.66,z,1.298,.28,.036)
   bottles(-3.426,2.612,z+.019,9,['Leaf','Citrus','Red','Glass','Blue'][j])
  box('Red',-2.934,2.65,2.324,1.32,.293,.45);sign('COLD   DRINKS',-2.934,2.81,2.328,1.08,.126)
  for i in range(3):
   for j in range(5):
    xx=3.254-.217*i;zz=2.665-.25*j
    box(['Ochre','Red','Leaf'][(i+j)%3],xx,3.318,zz,.181,.084,.239);box('Linen',xx,3.369,zz,.133,.012,.079)
 else:
  for i in range(3):
   x=-1.092+i*1.786
   box('Timber',x,2.303,.491,1.781,.887,.671)
   box('Stone',x,2.314,1.46,1.786,.88,.083)
   for k in [-1,1]:post('Chrome',x+k*.864,2.72,.743,1.46,.019)
   for j in range(2):
    z=.794+.311*j
    box('Chrome',x,2.368,z,1.729,.724,.042)
    for k in range(3):
     xx=x+(k-1)*.533;box('Brass',xx,2.454,z+.033,.519,.488,.047)
     for dx in range(5):
      for dy in range(3):ball(['Linen','Ochre','Burgundy','White','Citrus'][(j*2+k+i)%5],xx+(dx-2)*.091,2.433+(dy-1)*.131,z+.11,.041,1,.82)
  box('Deep',2.535,2.35,1.688,.46,.113,.336)
  box('Ink',2.544,2.405,1.718,.409,.105,.218)
  for k in range(12):box('Linen',-.42,2.28,1.54+k*.047,.412,.371,.042)
 save('Nitu' if grocery else 'Amrit')
# Roadside tapri. Metal uprights, layered tin skin, clay cups, pressure kettle, biscuit jars.
box('Deep',0,0,.074,4.48,3.19,.157)
for j in range(39):box('Teal',-2.167+.114*j,-1.57+j%2*.032,1.428,.111,.078,2.819)
for s in [-1,1]:
 for j in range(25):box('Roof',s*2.184,j*.121-1.51,1.018,.086,.113,2.017)
 for y in (-1.53,.43,1.51,2.436):post('Rail',s*2.139,y,0,2.917,.043)
for j in range(47):box('Roof',-2.295+j*.1,.393,2.96+j%2*.046,.102,4.31,.035)
box('Teal',0,1.73,2.54,4.452,.091,.716)
sign('JAHANGIR  TEA  STALL',0,1.785,2.634,4.04,.246,'Linen')
sign('CHAI    /    COFFEE    /    SNACKS',0,1.784,2.347,2.79,.105)
lightstrip(0,1.63,2.168,2.81)
box('Timber',0,1.466,.576,4.234,.791,1.056)
box('Chrome',0,1.468,1.125,4.392,.856,.055)
for k in range(34):box('Clay',-2.008+.12*k,1.871,.601,.109,.031,.883)
for i in range(4):
 z=.624+i*.424
 box('Timber',0,-1.132,z,4.21,.58,.052)
 products(-1.91,-1.056,z+.038,20)
for k in range(8):
 x=-1.754+k*.19;post(['Clay','Citrus','Linen'][k%3],x,1.46,1.153,1.47,.084)
 post('Chrome',x,1.46,1.466,1.497,.09);post('White',x,1.46,1.262,1.343,.086)
for a in range(5):
 for i in range(4+a%3):
  x=.014+a*.126;z=1.158+i*.032
  rod('Clay',(x,1.702,z),(x,1.702,z+.072),.034,14,.054)
  post('Timber',x,1.702,z+.068,z+.073,.047)
for dx in [1.078,1.708]:
 post('Ink',dx,1.419,1.154,1.27,.193);post('Chrome',dx,1.419,1.276,1.553,.165)
 post('Deep',dx,1.419,1.548,1.575,.18);post('Rubber',dx,1.419,1.571,1.611,.037)
 rod('Chrome',(dx-.121,1.424,1.332),(dx-.273,1.421,1.549),.05,14,.019)
 rod('Deep',(dx,1.451,1.474),(dx+.227,1.42,1.594),.019)
for i in range(3):
 x=-2.947-i*.98
 post('Rail',x,2.194,0,.448,.024);post('Rail',x,2.526,0,.448,.025)
box('Timber',-3.927,2.36,.491,2.743,.495,.093)
save('Jahangir')
# A two-storey arcade with recessed columns and a walkable ground-floor shop.
box('Concrete',0,0,.087,39,20,.237)
box('Stone',0,0,.228,38.92,19.86,.053)
box('Concrete',0,-9.63,4.9,39,.41,9.56)
for s in [-1,1]:
 box('Ivory',s*19.19,-1.92,4.96,.59,15.79,9.67)
 box('Saffron',s*17,-.3,6.986,4.625,17.147,5.151)
for z in [4.65,9.61]:box('Ivory',0,.17,z,39.3,20.26,.348)
for i in range(13):
 x=(i-6)*2.927
 if abs(x)>4:
  box('Glass',x,5.517,2.114,2.87,.127,3.74)
  for a in [-1,1]:box('Chrome',x+a*1.432,5.628,2.238,.05,.102,3.998)
 box('Glass',x,6.499,6.979,2.852,.143,4.03)
 for h in [5.083,6.106,7.455,8.961]:box('Rail',x,6.58,h,2.93,.123,.093)
for i in range(8):
 x=(i-3.5)*5.42
 box('Ivory',x,8.63,4.854,.648,.702,9.375)
 box('Stone',x,8.63,.842,.693,.762,1.304)
 box('Clay',x,9.004,5.652,.419,.095,8.387)
 for h in [4.28,9.354]:box('Ivory',x,8.64,h,1.17,1.19,.421)
 box('Deep',x,8.704,9.99,.826,1.937,.259)
for i in range(39):
 x=i-19
 box('Rail',x,9.873,5.455,.043,.049,1.061)
for z in [5.113,5.58,5.949]:box('Chrome',0,9.86,z,38.2,.073,.055)
for x in [-11.43,11.43]:
 box('Clay',x,10.009,4.14,14.3,.461,1.11)
for i in range(6):lightstrip(-14+i*5.6,6.906,4.417,2.866)
box('Red',0,10.177,4.093,12.126,.486,1.678)
box('Citrus',0,10.429,3.317,12.11,.024,.105)
sign("spencer's",0,10.445,4.094,8.888,1.066,'White')
box('Ivory',0,10.332,10.018,39.472,.214,1.173)
sign('DLF   NEW TOWN HEIGHTS   /   PLAZA',0,10.46,10.055,16.958,.508,'Ink')
for x in [-13,-8,-3.37,3.37,8,13]:
 for j in range(3):
  y=-7+j*3.47
  box('Deep',x,y,1.341,3.283,.412,2.16)
  for k in range(4):
   z=.426+k*.43
   box('White',x,y+.197,z,3.311,.589,.046)
   products(x-1.434,y+.353,z+.037,17)
for s in [-1,1]:
 for i in range(4):
  x=s*(4.237+i*.864)
  box('Timber',x,3.48,.616,.847,.824,.768)
  binbox(x,3.48,1,.773);fruit(x,3.48,1.262,['Berry','Leaf','Citrus','Ochre'][i])
 for j in range(3):railing(s*(3.6+j*2.938),11.81,2.8)
 box('Red',s*2.174,1.251,.692,1.154,2.451,.936)
 box('Rail',s*2.174,1.251,1.212,1.228,2.542,.095)
 box('Deep',s*2.174,2.024,1.45,.617,.183,.4)
for y in [-5,-2,2,4]:
 for x in [-9,0,9]:lightstrip(x,y,4.35,5.7)
save('Plaza')
for gate in ['C','J']:
 for s in [-1,1]:
  x=5.925*s
  box('Concrete',x,0,2.824,.997,1.146,5.647)
  box('Clay',x,.595,2.873,.592,.093,5.593)
  box('Stone',x,0,.609,1.112,1.218,1.16)
  for i in range(12):rod('Rail',(x+.55*s+i*.318,0,.15),(x+.55*s+i*.318,0,2),.035)
  for h in [.334,1.832]:box('Deep',x+2.38*s,0,h,3.792,.111,.105)
  for i in range(2):post('Rail',x-s*(1.12+1.047*i),0,0,.943,.068)
 box('Ivory',0,0,5.67,13.737,1.795,.338)
 box('Teal',0,.159,4.991,10.856,1.071,1.069)
 for k in [-1,1]:
  sign('SHUKHOBRISHTI     /     '+gate+' GATE',0,.159+.561*k,5.014,9.448,.437,'White',k)
 box('Ivory',-7.831,1.039,1.48,2.539,2.223,2.939)
 box('Glass',-7.84,2.171,1.85,2.19,.082,1.156)
 for k in [-1,0,1]:box('Rail',-7.807+k*.961,2.22,1.85,.057,.081,1.172)
 box('Roof',-7.831,1.062,3.006,2.918,2.748,.179)
 save(gate+'Gate')
# Roadside paving, a zebra crossing, planters, a low kerb and a stall apron.
box('Road',0,0,.017,123,12.273,.178)
for s in [-1,1]:
 box('Paving',0,s*8.4,.085,123,4.49,.211)
 for i in range(123):box('White' if i%2 else 'Blue',i-61,s*6.132,.156,.977,.218,.214)
for i in range(11):box('White',-.5,-5+i,.122,4.93,.473,.012)
for i in range(27):
 if abs(i-13)>1:box('White',-58.5+4.5*i,0,.119,2.155,.122,.014)
save('HighStreet')
box('Paving',0,0,.063,38,24,.138)
for s in [-1,1]:
 box('Concrete',s*15,0,.34,1.963,15,.561)
 for k in range(7):box('Clay',s*15,2.1*(k-3),.541,2.046,2.039,.434)
save('Forecourt')
cart(0,0)
save('Cart')
(A/'bazaar.json').write_text(json.dumps(stats,indent=1))
print('NEW TOWN',[(k,v['triangles']) for k,v in stats.items()])
