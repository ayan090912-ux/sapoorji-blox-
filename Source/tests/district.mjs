import assert from 'node:assert/strict';
import {NEWTOWN_BUILDINGS, NEWTOWN_HEROES,CITY_STOPS, newtownHit, inspectFootprint,footprintHit} from '../src/newtown.js';
import {district,districtLayer} from '../src/district.js';
import {campusName,facade,front,viewpoint,wing} from '../src/xavier.js';
import {city} from '../src/city.js';
import {Group,Shape} from 'three';
const pos=NEWTOWN_HEROES.find(h=>h.name===campusName);
const record=city.footprints.find(b=>b[0]===wing);
assert.equal(record[8],511546889);
assert.equal(pos.x,viewpoint(record).x);
assert(!newtownHit(pos.x,pos.z,1));
const face=front(record);
assert(Math.hypot(face.x-pos.x,face.z-pos.z)>22);
assert.equal(NEWTOWN_BUILDINGS.filter(b=>b.study).length,1);
const scene=new Group(),disposables=[];
const study=facade(scene,disposables,record,scene);
assert(study.children.filter(o=>o.isInstancedMesh).reduce((a,o)=>a+o.count,0)>900);
assert.equal(study.userData.confidence,'photo-estimated');
const mapped=new Group();
districtLayer(mapped,disposables,[...district.surfaces,...district.paths,...district.fixtures.filter(r=>!['tree','street_lamp'].includes(r[1]))],a=>{
 const s=new Shape();for(let i=0;i<a.length;i+=2)s.lineTo(a[i],-a[i+1]);s.closePath();return s;
});
for(const obj of [...mapped.children,...study.children]){
 assert(obj.userData.source&&obj.userData.confidence);
 assert(obj.geometry.attributes.position.array.every(Number.isFinite));
 if(obj.instanceMatrix)assert(obj.instanceMatrix.array.every(Number.isFinite));
}
for(const obj of disposables)obj.dispose();
for(const group of ['work','home','campus'])assert(CITY_STOPS.some(p=>p.group===group));
for(const name of ['Webel IT Park','Uniworld City','Rosedale Garden Complex','Synthesis Business Park'])assert(CITY_STOPS.some(p=>p.name===name));
const valid=(x,z)=>!newtownHit(x,z,.9);
let checks=0;
for(const b of NEWTOWN_BUILDINGS.filter(b=>b.source).slice(-district.footprints.length).filter((b,i)=>i%67===0)){
 if(!footprintHit(b,b.x,b.z,0))continue;
 const picked=inspectFootprint(b.x,b.z,valid);if(!picked)continue;
 assert(valid(picked.x,picked.z));
 assert(!footprintHit(picked.outline,picked.x,picked.z,.85));
 assert(picked.evidence.includes(picked.outline.source_date));checks++;
}
assert(checks>200);
console.log('PASS',checks,'map selections, SXUK framing, compound mesh transforms, fixtures, paths, site labels');
