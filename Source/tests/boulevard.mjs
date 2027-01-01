import assert from 'node:assert/strict';
import {Group} from 'three';
import {NEWTOWN_BUILDINGS,CITY_MODELS,CITY_COUNTERS,CITY_VIEWS,newtownHit,planNewtownRoute,footprintHit,CITY_STOPS} from '../src/newtown.js';
import {places06,boulevardModel,boulevardIndex,drawBoulevard,outside,cityView} from '../src/boulevard.js';
import {landmarks,spawn} from '../src/layout.js';
import {streetStream} from '../src/streetLife.js';
import {streetTrail,campusTrail} from '../src/campusTrail.js';
assert.equal(CITY_MODELS.length,11);
assert.equal(CITY_VIEWS.length,places06.length);
assert.equal(new Set(CITY_VIEWS.map(v=>v.name)).size,11);
const karigari=NEWTOWN_BUILDINGS.filter(b=>b.name==='Karigari Bhawan');
assert.equal(karigari.filter(b=>!b.heroCovered).length,1);
assert(karigari.some(b=>b.heroCovered&&b.duplicateOf===16841));
assert(karigari.some(b=>!b.heroCovered&&b.postcard?.footprint==='OSM:w514278916'));
let total=0;
const scene=new Group(),pos={...spawn},storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
const walk=streetTrail(landmarks,pos,()=>{},storage);
assert.equal(walk.stops.length,11);
assert(!walk.collect(walk.stops[0]));
for(const b of CITY_MODELS){
 const m=b.postcard,v=cityView(b);
 assert.equal(v.outline,b);
 const mapped=CITY_STOPS.find(p=>p.source===m.footprint);
 assert(mapped,m.label);
 assert(!boulevardModel({...b,evidence:{source:'OSM:w0'}}));
 if(b.evidence.levels)assert.equal(b.floors,b.evidence.levels);
 assert.equal(m.footprint,b.evidence.source);
 assert.equal(b.heightConfidence,'photo-estimated');
 assert(!newtownHit(v.x,v.z,1.3),v.name);
 for(let u=3;u<=m.back+7;u+=1){
  const t=outside(m,m.side*u/m.back,u);
  assert(!newtownHit(t.x,t.z,.5),m.name+' blocked at '+u);
 }
 const behind=outside(m,0,-.1);assert(footprintHit(b,behind.x,behind.z,0));
 const path=planNewtownRoute(spawn,v);
 assert(path.length>1&&path.at(-1).x===v.x&&path.at(-1).z===v.z);
 Object.assign(pos,{x:v.x,z:v.z});
 const stop=walk.nearby();assert.equal(stop.token,m.key);
 assert(walk.collect(stop));assert(!walk.collect(stop));
 const resources=[],g=drawBoulevard(scene,resources,b,scene);
 let count=0;
 g.updateMatrixWorld();g.traverse(o=>{
  if(!o.isInstancedMesh)return;
  assert(o.userData.source_date&&o.userData.source&&o.userData.footprint===m.footprint);
  assert(['photo-estimated','filler'].includes(o.userData.confidence));
  assert(o.instanceMatrix.array.every(Number.isFinite)&&o.instanceColor.array.every(Number.isFinite));
  if(o.userData.primitive==='lit'){
    scene.userData.lightLevel=1;o.onBeforeRender();assert(o.material.emissiveIntensity>1);
    scene.userData.lightLevel=0;o.onBeforeRender();assert.equal(o.material.emissiveIntensity,0);
  }
  count+=o.count;o.dispose();
 });
 assert(count>100&&count<5000);
 console.log(m.key,count,b.floors, m.footprint);
 scene.remove(g);resources.forEach(o=>o.dispose());total+=count;
}
assert.equal(streetTrail(landmarks,pos,()=>{},storage).count(),11);
assert.equal(campusTrail(landmarks,pos,()=>{},storage).count(),0);
assert.equal(CITY_COUNTERS.length,3);
for(const q of CITY_COUNTERS)assert(!newtownHit(q.x,q.z,.6),q.name);
for(const coarse of [true,false]){
 const lod=streetStream(scene,boulevardIndex(CITY_MODELS),coarse,scene,drawBoulevard);
 for(const v of CITY_VIEWS){
  lod.refresh(v,true);
  assert(lod.group.children.length>0&&lod.group.children.length<=(coarse?3:7));
  let count=0;
  lod.group.traverse(m=>{if(m.isInstancedMesh)m.addEventListener('dispose',()=>count++)});
  lod.refresh(v,false);assert(count>0&&!lod.group.children.length);
 }
}
console.log('PASS',total,'instances, 11 map matches, routes and collections, 3 counters, lighting and LOD release');
