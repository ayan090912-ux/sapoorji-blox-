import assert from 'node:assert/strict';
import {Group} from 'three';
import {buildElevation,faceOf,streetLOD,matchBlock,studies} from '../src/architecture.js';
import {STREET_VIEWS,NEWTOWN_BUILDINGS,DETAILED_BLOCKS,newtownHit,footprintHit,inspectFootprint,planNewtownRoute} from '../src/newtown.js';
import {landmarks,spawn} from '../src/layout.js';
const matched=NEWTOWN_BUILDINGS.filter(b=>b.evidence);
const group=new Group();
assert.equal(new Set(matched.map(b=>b.evidence.key)).size,matched.length);
assert.equal(matched.length,186);
// Bespoke Blender Hero_OmegaTower covers w194273227, leaving 161 active frontages.
assert.equal(DETAILED_BLOCKS.length,161);
assert.equal(STREET_VIEWS.length,4);
let pieces=0;
for(const b of DETAILED_BLOCKS){
 assert(!matchBlock(b.idx,b.x+1,b.z),'legacy ID guard');
 assert(!b.heroCovered);
 const e=b.evidence;
 assert(e.source_date&&e.confidence==='real-mapped'&&b.poly.length>=6);
 if(e.levels)assert.equal(b.floors,e.levels);
 const w=faceOf(b);
 const sample=offset=>footprintHit(b,w.x+offset*Math.sin(w.yaw),w.z+offset*Math.cos(w.yaw),0);
 assert(!sample(.01)&&sample(-.01),'normal '+b.idx);
 const dispose=[],g=buildElevation(group,dispose,b,group);
 assert(g.userData.footprint===e.source);
 g.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return;
   assert(mesh.userData.confidence&&mesh.userData.source&&mesh.userData.source_date);
   assert(mesh.instanceMatrix.array.every(Number.isFinite));
   assert(mesh.instanceColor.array.every(Number.isFinite));
   if(mesh.userData.primitive==='lit'){
    group.userData.lightLevel=1;mesh.onBeforeRender();assert(mesh.material.emissiveIntensity>1);
    group.userData.lightLevel=0;mesh.onBeforeRender();assert.equal(mesh.material.emissiveIntensity,0);
   }
   pieces+=mesh.count;mesh.dispose();
 });
 group.remove(g);dispose.forEach(d=>d.dispose());
}
const layer=streetLOD(group,group,true);
for(const p of STREET_VIEWS){
 const b=DETAILED_BLOCKS.find(b=>studies[b.evidence.style]?.title===p.name);
 assert(landmarks.some(q=>q.name===p.name&&q.showcase));
 assert(!newtownHit(p.x,p.z,1),p.name);
 const path=planNewtownRoute(spawn,p);
 assert(path.length>1&&path.at(-1).x===p.x&&path.at(-1).z===p.z);
 const w=faceOf(b);
 const info=inspectFootprint(w.x-1.2*Math.sin(w.yaw),w.z-1.2*Math.cos(w.yaw),(x,z)=>!newtownHit(x,z,.85));
 assert.equal(info?.outline,b);
 layer.update(p,DETAILED_BLOCKS,true);
 assert(layer.near.children.some(o=>o.userData.footprint===b.evidence.source));
 assert(layer.near.children.length<=6);
 let released=0;
 layer.near.traverse(m=>{if(m.isInstancedMesh)m.addEventListener('dispose',()=>released++)});
 layer.update(p,DETAILED_BLOCKS,false);
 assert(!layer.near.children.length&&released>0);
}
console.log('PASS',matched.length,'OSM joins,',DETAILED_BLOCKS.length,'visible candidates,',pieces,'exportable instances, route endpoints, night windows and street LOD teardown');
