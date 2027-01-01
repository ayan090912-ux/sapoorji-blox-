"""Recover rounded-off building geometry from the district Overture extract.
Run after district/capture.py. No network requests and no ML source inferred to be surveyed.
"""
import csv, json, math, sys
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq
import shapely as S
from shapely.geometry import Polygon, Point, box
from pyproj import Transformer

HERE = Path(__file__).resolve().parent
SRC = HERE.parent / 'src'
cache = Path(sys.argv[1])
def load(name):
    return json.loads((SRC / (name + '.json')).read_text())

def project(lon, lat):
    u, v = lon - 88.51, lat - 22.57
    return 634.86+109185.17*u-39264.13*v, 556.03-36506.13*u-117419.33*v

def coords(x, z):
    a, b, c, d = 109185.17, -39264.13, -36506.13, -117419.33
    x, z = x - 634.86, z - 556.03
    return 88.51+(d*x-b*z)/(a*d-b*c), 22.57+(a*z-c*x)/(a*d-b*c)

def outline(r):
    x, z, w, d, a = r[:5]
    c, s = math.cos(a/100), math.sin(a/100)
    return Polygon([(x+(c*u-s*v)/2,z+(s*u+c*v)/2) for u,v in
                    [(-w,-d),(w,-d),(w,d),(-w,d)]])

def flat(g,x,z):
    return [round((a-b)*10) for p in list(g.coords)[:-1] for a,b in zip(p,(x,z))]

nt, city, district = map(load, ['newtownData','cityExpansion','districtData'])
# Never re-index the map or alter a bespoke frontage, courtyard, heritage model or pilot.
reserved = set(nt['polys']) | set(load('frontages')['records']) | set(load('streetMatches')['records'])
indices = [i for i,r in enumerate(nt['buildings'][:20688]) if str(i) not in reserved
           and r[6] in (0,1,2,3,4) and min(r[2:4])>=4]
old = np.array([outline(nt['buildings'][i]) for i in indices])
tree = S.STRtree(old)
avoid = S.STRtree([Polygon(load('amityPilotData')['tilePoly']),box(20,20,1365,1060)])
used = {r[0] for r in city['footprints']+district['footprints'] if r[1]=='overture'}
matches, seen = {}, set()
tol = 2.15    # game units, legacy comparison only
for ii in (97,99,102,105,107,108,110):
    a = pq.read_table(cache / f'b{ii}.parquet')
    v = S.transform(S.from_wkb(a['geometry'].to_pylist()), project, interleaved=False)
    good = (S.get_type_id(v)==3) & S.is_valid(v) & (S.area(v)>15) & (S.get_num_interior_rings(v)==0)
    ids = np.flatnonzero(good)
    j,k = tree.query(v[ids],predicate='intersects')
    j = ids[j]
    area = S.area(S.intersection(v[j],old[k]))
    iou = area/(S.area(v[j])+S.area(old[k])-area)
    hit = np.where(iou >= .81)[0]
    dist = S.hausdorff_distance(old[k[hit]],v[j[hit]],densify=.25)
    for n,m in zip(hit,dist):
        if m > tol: continue
        row, idx = int(j[n]), indices[k[n]]
        uid = a['id'][row].as_py()
        if uid in used: continue
        g = v[row]
        if len(avoid.query(g,predicate='intersects')): continue
        x,z,w,d,ang,*_ = nt['buildings'][idx]
        data = flat(g.exterior,x,z)
        poly = Polygon([(x+u/10,z+v/10) for u,v in zip(data[::2],data[1::2])])
        if not poly.is_valid or min(poly.exterior.length,poly.minimum_clearance)<.26: continue
        if S.hausdorff_distance(poly,g,densify=.25)>.075: continue
        h = a['height'][row].as_py() or 0
        lev = a['num_floors'][row].as_py() or 0
        if uid in seen or idx in matches:
            matches[idx] = None  # ambiguous; do not guess
            continue
        seen.add(uid)
        matches[idx] = [x,z,w,d,ang,uid,data,lev,h,round(float(iou[n]),4)]
# Also reject any footprint proposed against multiple old shapes.
from collections import Counter
counts=Counter(v[5] for v in matches.values() if v)
records={i:v for i,v in sorted(matches.items()) if v and counts[v[5]]==1}
assert records and len({v[5] for v in records.values()})==len(records)
result = dict(date=district['dates']['overture'], records=records)
(SRC/'reconciled.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
utm = Transformer.from_crs(4326,32645,always_xy=True)
cells=Counter()
with (HERE/'gaps.csv').open('w',newline='') as f:
    out=csv.writer(f,lineterminator='\n')
    out.writerow(['index','source','source_date','cell','lon_approx','lat_approx','overlap','floor_count','height_m','needs_check'])
    for i,(x,z,w,d,ang,uid,ring,levels,h,iou) in records.items():
        lon,lat=coords(x,z)
        u,v=utm.transform(lon,lat)
        key=f'T_{int((u-655000)//250)}_{int((v-2497000)//250)}'
        cells[key]+=1
        out.writerow([i,'Overture Buildings:'+uid,result['date'],key,round(lon,6),round(lat,6),iou,levels or '',h or '',
                      ('height; ' if not h else '')+('storeys; ' if not levels else '')+'wall finish; current footprint'])
with (HERE/'coverage.csv').open('w',newline='') as f:
    out=csv.writer(f,lineterminator='\n')
    out.writerow(['cell','reconciled_outlines']);out.writerows(sorted(cells.items()))
print(len(indices),'eligible',len(records),'reconciled',len(cells),'cells',
      sum(1 for r in records.values() if r[7]),'storeys known',sum(1 for r in records.values() if r[8]),'heights known')
# Retain the two OSM rings as a locator. Source coordinates are not a survey of supports.
osm=json.loads((cache/'names.json').read_text())
gate=next(e for e in osm['elements'] if e['type']=='relation' and e['id']==17304258)
assert gate['tags']['name']=='Biswa Bangla Gate' and len(gate['members'])==2
rings={}
for m in gate['members']:
    pts = [(p['lon'],p['lat']) for p in m['geometry']]
    assert pts[-1]==pts[0]
    rings[m['role']] = pts[:-1]
shape=Polygon(rings['outer'],[rings['inner']])
assert shape.is_valid and set(rings)=={'outer','inner'}
u,v=utm.transform(shape.centroid.x,shape.centroid.y)
x,z=project(shape.centroid.x,shape.centroid.y)
assert abs(x+3874)<1 and abs(z-936)<1
ref=dict(source='OSM:r17304258',source_date=osm['osm3s']['timestamp_osm_base'][:10],x=round(x,3),z=round(z,3),
         easting=round(u,3),northing=round(v,3),rings=rings)
(SRC/'gateRing.json').write_text(json.dumps(ref,indent=2)+'\n')
print('Gate centroid:',x,z,u,v)
