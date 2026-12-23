import assert from 'node:assert/strict';
import * as T from 'three';
import {makeAvatar,styles,outfitStyles} from '../src/avatar.js';
import {motor} from '../src/motor.js';
import {twoWheeler} from '../src/transport.js';
import {finish} from '../src/finishes.js';
import {buildings} from '../src/layout.js';
import {plan} from '../src/plans.js';
import {walkPath} from '../src/inhabit.js';

const scene=new T.Scene(),seen=new Set();
function checkGeometry(g){
 if(seen.has(g))return;
 seen.add(g);
 const p=g.attributes.position;
 assert(p.count>0);
 for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite));
 if(g.index)assert(g.index.array.every(i=>i<p.count));
 g.computeBoundingBox();
 assert(g.boundingBox.min.y> -3 && g.boundingBox.max.y<3);
 if(g.attributes.skinWeight){
  const w=g.attributes.skinWeight;
  for(let i=0;i<p.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)-1)<.0001)
 }
}
const person=makeAvatar(scene);
for(const gender of ['male','female','other'])for(let style=0;style<styles.length;style++){
 for(let outfit=0;outfit<outfitStyles.length;outfit++){
  person.dress('#537da2',style,'#be9059',{gender,outfit,body:style%3,bag:style%4,eyewear:style%4});
  person.body.traverse(o=>{if(o.isSkinnedMesh)checkGeometry(o.geometry)});
  assert.equal(person.body.getObjectByName('arms').visible,outfit===2);
  assert.equal(person.body.getObjectByName('skin').material.map,finish(gender==='female'?'skinfemale':'skinmale'))
 }
}
assert(seen.size>=48);
for(const ride of ['cycle','mtb','delivery_cycle','bike','sportbike','commuter_bike','scooter']){
 const bike=twoWheeler(scene,ride,'#2255bb');
 bike.userData.roll(2.3);assert(bike.children[1].rotation.x>0);
 bike.traverse(o=>{if(o.isMesh)checkGeometry(o.geometry)});
 for(let frame=0;frame<12;frame++){
  person.update(frame/60,true,0,false,false,'',ride,0,false,0,1,false,frame*.45);
  person.root.updateMatrixWorld(true);
  for(const bone of Object.values(person.bones))assert(bone.matrixWorld.elements.every(Number.isFinite))
 }
}
person.dispose();
const car=motor(scene,'car','#ab3544',true);
car.userData.roll(5);car.userData.control(.6,true);
car.traverse(o=>{if(o.isMesh)checkGeometry(o.geometry)});
assert.equal(car.children.filter(o=>o.isGroup&&o.rotation.y!==0).length,2);
for(const bhk of [1,2,3]){
 const b=buildings.find(b=>b.bhk===bhk),a=plan(b,1,1),mirror=plan(b,1,2);
 assert(!a.mirrored && mirror.mirrored);
 assert.equal(a.targets.length,mirror.targets.length);
 for(const q of [a,mirror]){
  const room=name=>q.areas.find(r=>r.name===name);
  assert.equal(q.slab.length,bhk===3?2:3);assert(room('Hall'));assert(room('Kitchen'));
  assert(room('Balcony').z+room('Balcony').d/2<=q.d/2+.001);
  if(bhk===1)assert(room('Kitchen').z<room('Bath').z);
  if(bhk===2){
   assert(room('WC')&&room('Bath'));
   assert.notEqual(room('Bedroom 1').z,room('Bedroom 2').z)
  }
  if(bhk===3)assert(room('Bath 1').d<room('Kitchen').d);
  for(const t of q.targets)assert(walkPath(q,q.start,t).length,t.name)
 }
 a.targets.forEach((t,i)=>{
  const other=mirror.targets[i];
  assert.equal(other.x,-t.x);assert.equal(other.z,t.z);
  assert.equal(other.yaw,-t.yaw)
 })
}
console.log('PASS rig, outfits, wheel motion, packed geometry and six apartment orientations');
