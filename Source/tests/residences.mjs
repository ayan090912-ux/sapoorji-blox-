import * as T from 'three';
import {strict as assert} from 'node:assert';
import {createWorld,canMove} from '../src/world.js';
import {buildings,stops,nameBlock} from '../src/layout.js';
import {skyline} from '../src/horizon.js';
const scene=new T.Scene();scene.fog=new T.Fog();
const world=createWorld(scene,false,false),signs=world.signs;
const wall=signs.filter(q=>q.kind==='wall'),post=signs.filter(q=>q.kind==='post');
assert.equal(new Set(buildings.map(b=>b.name)).size,buildings.length);
assert.equal(wall.length,2*buildings.length);
for(const b of buildings){
 const both=wall.filter(q=>q.b===b);assert.equal(both.length,2);
 for(const q of both){
  const dx=q.x-b.x,dz=q.z-b.z;
  assert(Math.abs(q.c**2+q.s**2-1)<1e-7);
  assert(dz*q.c-dx*q.s>b.d/2+1.25);
  assert(Math.abs(dx*q.c+dz*q.s)<1e-6);
 }
}
for(const q of post)assert(!canMove(q.x,q.z,world.obstacles));
for(const b of stops)assert(signs.some(s=>s.b===b));
const test=buildings.find(b=>b.name==='H-99');
assert(test);
assert(nameBlock(test,'ZZ-101'));
assert.equal(signs.filter(q=>q.b.name==='ZZ-101').length,4);
assert(!nameBlock(buildings[0],'ZZ-101'));
assert(nameBlock(test,''));
for(let x=397;x<1139;x+=.5)for(let z=340;z<=344;z+=1)assert(canMove(x,z,world.obstacles),[x,z].join(','));
const benches=world.points.filter(q=>q.name==='Courtyard bench');
assert.equal(benches.length,post.length/2);
assert(benches.every(q=>canMove(q.x,q.z,world.obstacles)));
const sky=skyline(scene,false);
for(const t of ['day','evening','night']){sky.phase(t);world.lighting.setTime(t);world.lighting.follow({x:865,z:342})}
for(const p of [{x:711,z:555},{x:865,z:342},{x:693,z:414}])world.leaves(p);
const windowMesh=scene.children.find(q=>q.material?.userData.glazing);
const shader={...T.ShaderLib.standard,uniforms:{}};
windowMesh.material.onBeforeCompile(shader);assert(shader.fragmentShader.includes('curtain'));
console.log('PASS:',wall.length,'wall plates,',post.length,'pedestrian signs,',benches.length,'courtyard seats, full width walk, glazing and foliage setup');
