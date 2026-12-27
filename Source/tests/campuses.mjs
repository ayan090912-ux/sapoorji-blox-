import assert from 'node:assert/strict';
import {Group} from 'three';
import {CAMPUS_MODELS,CAMPUS_VIEWS,STREET_INDEX,DETAILED_BLOCKS,NEWTOWN_BUILDINGS,newtownHit,planNewtownRoute} from '../src/newtown.js';
import {drawCampus,campusModel} from '../src/campusWalk.js';
import {campusTrail} from '../src/campusTrail.js';
import {streetStream,streetMesh} from '../src/streetLife.js';
import {landmarks,spawn} from '../src/layout.js';
assert.equal(CAMPUS_MODELS.length,3);
assert.equal(CAMPUS_VIEWS.length,3);
let num=0;
function check(group){
 group.updateMatrixWorld();
 let count=0;
 group.traverse(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite));
  if(!o.isInstancedMesh)return;
  const m=o.userData;
  assert(m.footprint&&m.source_date&&m.source&&m.confidence);
  assert(o.instanceMatrix.array.every(Number.isFinite)&&o.instanceColor.array.every(Number.isFinite));
  count+=o.count;
  o.dispose();
 });
 num+=count;return count;
}
const scene=new Group();
for(const b of CAMPUS_MODELS){
 assert(!campusModel({...b,campus:0}));
 assert.equal(b.heightConfidence,'photo-estimated');
 const resources=[],wing=drawCampus(scene,resources,b,scene);
 assert(check(wing)>750);
 resources.forEach(o=>o.dispose());scene.remove(wing);
}
for(const v of CAMPUS_VIEWS){
 assert(!newtownHit(v.x,v.z,1.2));
 const route=planNewtownRoute(spawn,v);
 assert(route.length>1&&route.at(-1).x===v.x&&route.at(-1).z===v.z);
}
const position={...spawn},storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
const trail=campusTrail(landmarks,position,()=>{},storage);
assert.equal(trail.stops.length,6);assert(!trail.collect(trail.stops[0]));
for(const p of trail.stops){
 Object.assign(position,{x:p.x,z:p.z});
 assert.equal(trail.nearby(),p);
 assert(trail.collect(p));assert(!trail.collect(p));
}
assert.equal(campusTrail(landmarks,position,()=>{},storage).count(),6);
const covered=STREET_INDEX.entries,seen=new Set(DETAILED_BLOCKS.map(b=>b.idx));
assert(covered.length>17000);
assert.equal(covered.length,new Set(covered.map(e=>e.source)).size);
for(const r of covered){
 assert(!r.b.heroCovered&&!r.b.study&&!r.b.model&&!seen.has(r.b.idx));
 assert(r.edges.length&&r.edges.length<=5&&r.edges.every(e=>e.width>=8));
 assert(r.source&&r.source_date);
}
const stream=streetStream(scene,STREET_INDEX,true,scene);
for(const kind of ['retail','housing','office','low-rise','campus']){
 const entry=covered.find(e=>e.type===kind);
 const resources=[],g=streetMesh(scene,resources,entry,scene);
 assert(check(g)>10);scene.remove(g);resources.forEach(d=>d.dispose());
 stream.refresh(entry.b,true);
 assert(stream.group.children.length>0&&stream.group.children.length<=4);
 let freed=0;
 stream.group.traverse(o=>{if(o.isInstancedMesh)o.addEventListener('dispose',()=>freed++)});
 stream.refresh(entry.b,false);
 assert(freed>0&&!stream.group.children.length);
}
console.log('PASS',covered.length,'eligible shells,',num,'checked instances, three walk-up routes, 6 stamps and persistence, mobile eviction');
