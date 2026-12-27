import assert from 'node:assert/strict';
import {city} from '../src/city.js';
import {NEWTOWN_BUILDINGS, NEWTOWN_BOUNDS, footprintHit, CITY_STOPS, newtownHit, planNewtownRoute} from '../src/newtown.js';
import {landmarks, spawn} from '../src/layout.js';
import {passport, stamped} from '../src/passport.js';
import {extrudeOsmFootprint} from '../src/map3d.js';
import {Vector2} from 'three';
const added=NEWTOWN_BUILDINGS.filter(b=>b.source);
assert.equal(added.length,city.footprints.length);
assert(added.length>=7656);
assert.equal(new Set(added.map(b=>b.source)).size,added.length);
for(const [i,b] of added.entries()){
  assert(!b.heroCovered,b.source);
  assert(b.confidence==='real-mapped'&&/^\d{4}-\d\d-\d\d$/.test(b.source_date));
  assert(b.z>=NEWTOWN_BOUNDS.minZ);
  assert(b.poly.length>=6&&b.floors>0&&b.height>=0);
  const buff=()=>({pos:[],nrm:[],col:[]});
  const walls=buff(),trim=buff(),glass=buff();
  const ring=f=>Array.from({length:f.length/2},(_,i)=>new Vector2(f[2*i]/2,-f[2*i+1]/2));
  extrudeOsmFootprint(walls,trim,glass,ring(b.poly),b.holes.map(ring),b.x,b.z,0,b.height||b.floors*3.1+3,'#ffffff','#9caab1',{floors:b.floors});
  assert(walls.pos.length>0&&trim.pos.length>0,b.source);
  for(const buf of [walls,trim,glass])assert(buf.pos.length===buf.nrm.length&&buf.col.length===buf.pos.length&&buf.pos.every(Number.isFinite),b.source);
}
const sample={x:20,z:20,poly:[-20,-20,20,-20,20,20,-20,20],holes:[[-6,-6,6,-6,6,6,-6,6]]};
assert(!footprintHit(sample,20,20,.65));
assert(footprintHit(sample,20,22.7,.65));
assert(footprintHit(sample,27,20,.65));
assert(!footprintHit(sample,31,20,.65));
assert.equal(new Set(CITY_STOPS.map(p=>p.key)).size,CITY_STOPS.length);
assert.equal(landmarks.filter(p=>p.isCity).length,CITY_STOPS.length);
for(const [i,p] of CITY_STOPS.entries()){
  assert(!newtownHit(p.x,p.z,.85),p.name);
  const path=planNewtownRoute(spawn,p);
  assert(path.length>1&&path.at(-1).x===p.x&&path.at(-1).z===p.z,p.name);
  assert(CITY_STOPS.slice(0,i).every(q=>Math.hypot(q.x-p.x,q.z-p.z)>=5),p.name);
}
const campuses=CITY_STOPS.filter(p=>p.group==='campus');
assert(campuses.length>=29);
assert(campuses.every(p=>p.board));
for(const site of [515064892,514006645,514438512,511546893,513994267]){
  assert(campuses.some(p=>p.site===site));
  assert(added.some(b=>b.campus===site));
}
const pos={...spawn};const trial=passport(landmarks,pos,()=>{});
trial.collect(campuses[0]);assert(!stamped(campuses[0]));
Object.assign(pos,campuses[0]);trial.collect(trial.nearby());assert(stamped(campuses[0]));assert(!trial.nearby());
console.log('PASS',added.length,'extrusions, courtyard collision,',CITY_STOPS.length,'street approaches and route endpoints,',campuses.length,'education stops & proximity stamps');
const {inAmityTile}=await import('../src/amityPilot.js');
assert(added.every(b=>!inAmityTile(b.x,b.z)),'Amity tile must retain exclusive ownership');
assert(landmarks.some(l=>l.isHero&&l.name==='Amity University Kolkata'));
