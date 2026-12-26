import {createWorld,canMove} from '../src/world.js';
import {landmarks,stops} from '../src/layout.js';
import {north,south,station,pavement} from '../src/pond.js';
import * as T from 'three';
import assert from 'node:assert/strict';
const s=new T.Scene(),w=createWorld(s,true,true),b=w.points.filter(p=>p.type==='bench');
console.log('gardens trees lamps benches waterfront meshes',w.pockets.length,w.trunks.length,w.lighting.fixtures.length,b.length,b.filter(p=>p.name==='Pond bench').length,s.children.reduce((n,m)=>n+m.count,0));
const bad=new Set;
for(let path of [north,south])for(let i=538;i<858;i+=.5)for(let k of [-.49,0,.49]){
 const {x,z}=station(i,path,station(i,path).w*k);
 if(!canMove(x,z,w.obstacles))bad.add(Math.round(x)+':'+Math.round(z))
}
assert.equal(bad.size,0);assert(!w.lighting.fixtures.some(p=>pavement(p.x,p.z)));
assert(b.every(p=>canMove(p.x,p.z,w.obstacles)));
assert(w.points.filter(p=>p.type==='shop').length>=stops.filter(s=>s.kind==='shop').length+24);
for(const nm of ['Cake counter',"Spencer's Retail (Shapoorji)",'Sarif Mudi Bhandar','Rony Medical Hall','Gharelu Khana','Biswakarma Furniture','Biswas Mudi Bhander','Apollo Pharmacy'])assert(w.points.some(p=>p.type==='shop'&&p.name===nm),nm);
assert(w.pockets.length>=330&&b.length>=200&&w.trunks.length>1200);
import {isWater,atBuilding} from '../src/garden.js';
import {life,onStreet} from '../src/life.js';
import {isMotorized,isEnclosed} from '../src/vehicles.js';
const {fleet,tick}=life(s,w,false);assert.equal(fleet.length,19);
for(const f of fleet)if(isMotorized(f.ride)&&f.ride!=='auto')assert(onStreet(f.x,f.z,isEnclosed(f.ride)),f.name+' at '+f.x+','+f.z);
for(const k of ['thar','roxx','hatchback','pickup','truck','bus','van','auto','scooter','sportbike','commuter_bike','cycle','mtb','delivery_cycle'])assert(fleet.some(f=>f.ride===k),'missing '+k);
for(let t=0;t<60;t+=5)tick(landmarks[1],t,.1,t<30?'night':'day',new Map());
for(let c of s.userData.pavers)for(let t of c.tiles)for(let p of t.vs){
 assert(!isWater(p.x,p.z)&&!atBuilding(p.x,p.z,0));
}
import {planner} from '../src/navigation.js';
const valid=(x,z)=>canMove(x,z,w.obstacles);
const plan=planner(valid);
for(const v of landmarks){
 const path=plan(landmarks[0],v);
 assert(path.length,v.name);
 for(let p of path)assert(valid(p.x,p.z));
}
console.log('PASS: both brick paths, shoreline clearance, seating, dynamic world, routes to all '+landmarks.length+' pins');
