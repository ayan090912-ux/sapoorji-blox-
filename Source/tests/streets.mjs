import assert from 'node:assert/strict';
import {Scene} from 'three';
import {buildings,roads,minor,landmarks,island,nameBlock,roadHalfWidth,laneHalfWidth} from '../src/layout.js';
import {createWorld,canMove} from '../src/world.js';
import {onStreet} from '../src/life.js';
import {parseAddress,format} from '../src/address.js';
for(const [i,path] of [...roads,...minor].entries()){
 const radius=i>=roads.length?laneHalfWidth(i-roads.length):roadHalfWidth(i);
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z;
  const length=Math.hypot(dx,dz);
  // Separating axes of the paved rectangle and rotated footprint.
  for(const b of buildings){
   const c=Math.cos(b.a),s=Math.sin(b.a);
   const clear=[[c,s],[-s,c],[dx/length,dz/length],[-dz/length,dx/length]].some(([u,v])=>{
    const d=Math.abs(u*(x+dx/2-b.x)+v*(z+dz/2-b.z));
    const halfBuilding=Math.abs(c*u+s*v)*b.w/2+Math.abs(c*v-s*u)*b.d/2;
    const halfRoad=Math.abs(u*dx+v*dz)/2+Math.abs(v*dx-u*dz)*radius/length;
    return d>=halfBuilding+halfRoad-.0001
   });
   assert(clear,'Road '+i+' overlaps '+b.name)
  }
 }
}
assert(!onStreet(island.x,island.z));
assert(onStreet(island.x-7,island.z,true));
for(const mobile of [true,false]){
 const scene=new Scene(),w=createWorld(scene,false,mobile);
 for(const p of landmarks){
  w.leaves(p);
  assert(canMove(p.x,p.z,w.obstacles),p.name);
  for(const name of ['VergeTree','TreeOutline','VergeLamp','VentBand']){
   const mesh=scene.getObjectByName(name);
   assert(mesh.count<=mesh.instanceMatrix.count);
   if(name==='VergeTree')assert(mesh.count<=(mobile?6:16));
  }
 }
 w.leaves({x:344,z:295});
 assert(scene.getObjectByName('VentBand').count>=3);
 w.leaves({x:628,z:506});
 for(const name of ['VergeTree','TreeOutline','VergeLamp'])assert(scene.getObjectByName(name).count>0)
}
const low=buildings.find(b=>b.gameName==='Low-526');
assert(nameBlock(low,'F-526'));
assert.equal(parseAddress('F/526/0201').b,low);
assert.equal(format(parseAddress('F/526/0201')),'Low/526/0201');
assert(nameBlock(low,''));
assert.equal(parseAddress('F/526/0201'),null);
console.log('PASS road footprints, island, gameplay destinations, Blender instance budgets and local sign roundtrip');
