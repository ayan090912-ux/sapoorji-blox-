"""Write object-level uncertainty register and a verifiable, resumable batch checkpoint."""
from pathlib import Path
import json,csv,hashlib,os,sys
root=Path(__file__).resolve().parents[1]
def read(n):return json.loads((root/n).read_text())
def digest(n):return hashlib.sha256((root/n).read_bytes()).hexdigest()
C=read('grid.json');T=read('data/tile.json');OV=read('checks/overture.json')
def gaps(nodes):
 with open(root/'gaps.csv','w') as f:
  w=csv.writer(f);w.writerow(['tile','class','item','evidence','needs_check','next_action'])
  def row(what,how,gap,action,kind='unverified',tile='T_-9_10'):w.writerow([tile,kind,what,how,gap,action])
  for obj in nodes:
   e=obj['extras'];conf=e['confidence'];key=e.get('osm_id','')
   if conf=='photo-estimated':
    value=str(e.get('estimated_height_m',''))
    row(obj['name'],e['source'],('height '+value+' m; ' if value else '')+'appearance, count, dimensions and exact offsets','Compare current authorised photographs and measured elevation',conf)
   if conf=='filler':row(obj['name'],e['source'],'Invented detail; no exact placement evidence','Hide or replace after survey',conf)
   if 'width_status' in e:row(obj['name'],e['source'],'Mapped centreline only. Surface, widths, lanes and kerbs uncertain','Measure safely; verify signs and circulation')
   if 'shape_status' in e:row(obj['name'],e['source'],'Mapped point only, no gate measurements','Public facade reference if permitted')
  for i,(x,y) in enumerate(OV['unconfirmed_building_centres_approx_m']):
   row(f'Candidate {i+1:02} near E+{x} N+{y} m','Overture '+OV['release'],'No high-overlap OSM footprint. Could be canopy, object or duplicate. Not built.','Confirm current permanent outline or reject','missing')
  row('Places',OV['release'],'19 POI records at only 6 distinct positions (0.1 m). No verified storefront locations.','Check current on-site signs and public directories','missing')
  row('Height datum','Copernicus DSM','Not bare earth; levelled platforms and simplified road heights.','Ground and threshold survey')
  row('Street detail','OSM pilot extract','No verified lighting or signal point inventory here. Bus stops, shop signs and accessibility not field checked.','Survey roadside inventory; avoid inferred labels','missing')
  row('South-east campus wing','OSM 636817191','Outside the pilot, not built','Process adjoining footprints, deduplicate by OSM ID','outside scope','T_-8_9')
  row('Planning boundary','No verified GIS layer','AA I / II / III / CBD limits not established','Obtain licensed official polygons before coverage claims','missing','region')
  row('Residential priority','No verified footprint ID','K-28 not located securely. No personal coordinate stored.','Use an approved public block plan or local-only identification','missing','unassigned')
def checkpoint():
 glb='results/T_-9_10.glb';b=(root/glb).read_bytes()
 nodes=json.loads(b[20:20+int.from_bytes(b[12:16],'little')])['nodes']
 assert len(nodes)==read('checks/qa.json')['glb']['objects']
 gaps(nodes)
 files=['grid.json','data/tile.json','data/screen.jpg','checks/qa.json','checks/inventory.json','checks/overture.json','gaps.csv','tiles.csv','Coverage.png',glb,'results/T_-9_10.blend','Walk.html','results/Amity.png','results/Courtyard.png','results/Ortho.png']
 prog=dict(batch=1,state='review, not surveyed',processed=['T_-9_10'],approved=[],total_candidate_cells=3445,city_limits_verified=False,owned_footprints=[636817189,636817190,999307541],next_context=['T_-8_10','T_-9_9','T_-8_9'],notes='Build neighbours individually. Reference the three owned ways; do not duplicate. K-28 priority requires verified identification, then major corridors, then remaining districts.',sha256={n:digest(n) for n in files})
 temp=root/'progress.tmp';temp.write_text(json.dumps(prog,indent=2));os.replace(temp,root/'progress.json')
if __name__=='__main__':
 if '--write' in sys.argv:checkpoint()
 p=read('progress.json')
 for f,h in p['sha256'].items():
  if not (root/f).exists():print('Not packaged in source tree:',f)
  elif digest(f)!=h:raise SystemExit('Review changed file: '+f)
  else:print('OK',f)
 print('Review:',*p['processed'],'Next:',*p['next_context'])
