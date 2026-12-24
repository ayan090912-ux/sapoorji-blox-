from pathlib import Path
kit=Path(__file__).with_name('kit.py')
exec(kit.read_text().split("for arg in [('Spandan'")[0])
def segment(m,a,b,d,h,thick=.04,extra=0):
 x,y=a[:2];X,Y=b[:2]
 box(m,(x+X)*.5-710,(y+Y)*.5-540,h-thick/2,hypot(X-x,Y-y)+extra,d,thick,atan2(Y-y,X-x))
def shift(a,b,t,r):
 x,y=a[:2];X,Y=b[:2];D=hypot(X-x,Y-y)
 return (x+((X-x)*t-(Y-y)*r)/D,y+((Y-y)*t+(X-x)*r)/D)
box('Grass',0,0,-.26,3000,2500,.52)
save('Ground')
for kind in ['roads','minor','footways']:
 for i,line in enumerate(P[kind]):
  major=kind=='roads';main=major and i==0
  d=39 if main else 8 if major else (3.38 if kind=='footways' else 4.6)
  h=.103 if main else .081 if major else .128 if kind=='footways' else .052
  for j,(a,c) in enumerate(zip(line,line[1:])):
   if hypot(c[0]-a[0],c[1]-a[1])<.01:continue
   segment('Paving' if kind=='footways' else 'Road',a,c,d,h+.001*(i%4+j%2),.149,.37 if not major else 1.29)
   if not major:continue
   D=hypot(c[0]-a[0],c[1]-a[1])
   for s in [-1,1]:
    segment('Concrete',shift(a,c,0,s*(d/2+.6)),shift(a,c,D,s*(d/2+.6)),1.25,h+.098,.256,.4)
    if main:
     for k in range(0,int(D),3):
      segment('White' if k%2==0 else 'Deep',shift(a,c,k,s*19.46),shift(a,c,k+2.98,s*19.46),.25,.304,.256)
   for k in range(2,int(D)-2,6):
    for y in ([-12.2,12.2] if main else [0]):segment('White',shift(a,c,k,y),shift(a,c,k+2.84,y),.122,h+.011,.017)
for a,bm in zip([90]+[x+9 for x in P['crossings']],[x-9 for x in P['crossings']]+[1332]):
 if a>=bm:continue
 box('Concrete',(a+bm)/2-710,-120,.147,bm-a,8.32,.286)
 box('Grass',(a+bm)/2-710,-120,.196,bm-a-.25,7.8,.285)
for x in P['crossings']:
 for s in [-1,1]:
  for j in range(14):box('White',x-710+11.21*s,-120+(j-6.5)*2.763,.115,3.64,1.18,.018)
# Shaded market square at the original C-gate.
box('Paving',471,44,.037,40,38,.124)
for x,z,w,d in [(822,343,150,9.55),(711,565,6.3,31),(1145,584,32,4.5)]:
 box('Paving',x-710,z-540,.05,w,d,.219)
for path in ['north','south']:
 line=P[path]
 for i,(a,c) in enumerate(zip(line,line[1:])):
  segment('Paving',a,c,3.6,.163+i%2*.003,.214,.51)
save('Streets')
# Triangulate a single continuous lake surface inside the two bank walks.
north=P['north'];south=P['south']
def interp(x,line):return float(np.interp(x,[p[0] for p in line],[p[1] for p in line]))
xs=sorted(set(q[0] for q in north+south))
for a,c in zip(xs,xs[1:]):
 v=[(x-710,540-interp(x,k),.05) for x,k in [(a,south),(c,south),(c,north),(a,north)]]
 v=list(dict.fromkeys(v))
 if len(v)>=3:add(v,[tuple(range(len(v)))],'Water')
save('Water',collision=False)
