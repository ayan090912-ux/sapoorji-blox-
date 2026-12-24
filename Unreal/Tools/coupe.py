"""Split the attributed CarConcept derivative into chassis and rolling parts for Chaos."""
from pathlib import Path
kit=Path(__file__).with_name('kit.py')
exec(kit.read_text().split("for arg in [('Spandan'")[0])
exec(kit.read_text().split('# CarConcept')[1].split('\n')[1])
d=json.loads((R.parent/'Source/src/coupe.json').read_text())
for part in ['Coupe','RimLeft','RimRight']:
 for slot,wheel,n,data in d:
  if (not wheel)!=(part=='Coupe') or (slot==2 and n>25000):continue
  buf=base64.b64decode(data)
  pts=np.frombuffer(buf,'<i2',3*n).reshape(-1,3)*.0001
  f=np.frombuffer(buf,'<u2',offset=9*n+n%2).reshape(-1,3)
  side=-1 if part=='RimRight' else 1
  xyz=np.column_stack([pts[:,2],pts[:,0]*side,pts[:,1]])
  add(xyz.tolist(),f[:,::side].tolist(),colors[slot])
 if part=='Coupe':
  # Mirrored LED tail blades, vents, rear diffuser, polished exhaust and a carbon wing.
  box('Deep',-1.952,0,.538,.092,1.541,.199)
  box('LampRed',-2.006,0,.561,.024,1.491,.03)
  box('Ink',-2.021,0,.416,.035,.468,.119)
  for j in range(6):box('Rubber',-1.917,(j-2.5)*.22,.214,.284,.027,.139)
  for s in [-1,1]:
   for i in range(2):
    y=s*(.635+i*.131)
    rod('Chrome',(-2.02,y,.336),(-1.861,y,.336),.062,22)
    rod('Rubber',(-2.027,y,.336),(-1.99,y,.336),.05,22)
   rod('Deep',(-1.646,s*.566,.711),(-1.78,s*.599,1.087),.035)
   box('Deep',-1.832,s*.959,1.081,.376,.033,.162)
   box('LampRed',-1.927,s*.806,.682,.027,.328,.025)
   rod('Ice',(2.259,s*.678,.417),(2.024,s*.938,.542),.012)
   box('Deep',-.033,s*1.04,.121,1.892,.097,.064)
  box('Deep',-1.815,0,1.086,.213,1.917,.041)
  box('LampRed',-1.934,0,1.09,.014,.412,.018)
 else:
  # Close the tread if the lightweight browser wheel had procedural rubber.
  for k in range(56):
   a=2*pi*k/56;z=2*pi*(k+1)/56
   profile=[(-.143,.286),(-.138,.351),(-.107,.378),(-.053,.378),(-.049,.373),(-.04,.378),(.04,.378),(.049,.373),(.053,.378),(.107,.378),(.138,.351),(.143,.286)]
   for (u,r),(v,w) in zip(profile,profile[1:]):
    add([(sin(t)*R,y,cos(t)*R) for y,R,t in [(u,r,a),(v,w,a),(v,w,z),(u,r,z)]],[(0,3,2,1)],'Rubber')
 save(part,collision=False)
print('AUTO',[(k,v['triangles'],v['size']) for k,v in stats.items()])
(A/'coupe-parts.json').write_text(json.dumps(stats,indent=1))
