import assert from 'node:assert/strict';
import * as T from 'three';
import {createWorld,canMove} from '../src/world.js';
import {buildings,spawn} from '../src/layout.js';
import {makeAvatar,presets,skinTones,styles} from '../src/avatar.js';
import {garden,atBuilding} from '../src/garden.js';

for(const software of [true,false]){
 const scene=new T.Scene();
 const {parking,lighting,obstacles}=createWorld(scene,software,true);
 assert.equal(parking.length,buildings.length);
 const slabs=[],col=new T.Color(),pavers=[];
 for(const mesh of scene.children){
  if(!mesh.isInstancedMesh||mesh.geometry.type!=='BoxGeometry')continue;
  for(let i=0;i<mesh.count;i++){
   if(mesh.instanceColor)mesh.getColorAt(i,col);else col.copy(mesh.material.color);
   const hex=col.getHexString();
   if(['bdbeb9','bd6146','ca7153','d4805d','b65a43','c86b4f'].includes(hex)){
    const m=new T.Matrix4();mesh.getMatrixAt(i,m);
    (hex==='bdbeb9'?slabs:pavers).push(m);
   }
  }
 }
 assert.equal(slabs.length,buildings.length);
 for(const b of buildings){
  const slab=slabs.find(m=>Math.hypot(m.elements[12]-b.x,m.elements[14]-b.z)<.001);
  assert(slab,b.name);
  assert(slab.elements[13]+slab.elements[5]/2>.11);
  for(const u of [-1,1])for(const v of [-1,1]){
   const corner=new T.Vector3(b.x+u*b.w/2*Math.cos(b.a)-v*b.d/2*Math.sin(b.a),.11,b.z+u*b.w/2*Math.sin(b.a)+v*b.d/2*Math.cos(b.a)).applyMatrix4(slab.clone().invert());
   assert(Math.abs(corner.x)<=.5&&Math.abs(corner.z)<=.5,'Uncovered corner: '+b.name);
  }
 }
 assert(pavers.length>900);
 const b65=buildings.find(b=>b.name==='L-65');
 assert(atBuilding(b65.x+10,b65.z));
 assert(canMove(b65.x+13,b65.z,obstacles),'open stilt apron');
 assert(!canMove(b65.x,b65.z,obstacles),'solid core');
 assert(!canMove(b65.x,b65.z+8.5,obstacles),'solid pillar');
 assert(canMove(spawn.x,spawn.z,obstacles),'spawn');
 for(let z=538;z<604;z+=.25)for(let x=709.8;x<712.21;x+=.6)assert(canMove(x,z,obstacles),'bridge at '+x+' '+z);
 assert(canMove(716,586,obstacles),'island');assert(!canMove(724,586,obstacles),'pond');
 assert(lighting.fixtures.length>500);
 assert(lighting.fixtures.filter(p=>p.kind==='bridge').length===2*garden.railLanterns.length);
 assert(!lighting.fixtures.some(p=>atBuilding(p.x,p.z,.25)));
 const bulbs=scene.children.filter(m=>m.isInstancedMesh&&m.material.color.getHexString()==='ffe5a2');
 assert(bulbs.length>=2);
 for(const mode of ['day','evening','night','day']){
  lighting.setTime(mode);lighting.follow(spawn);
  for(const b of bulbs)assert.equal(b.material.emissiveIntensity>0,mode!=='day');
  if(!software)assert.equal(scene.children.some(m=>m.isPointLight&&m.intensity>0),mode!=='day');
 }
 const avatar=makeAvatar(scene);
 for(const [gender,style] of Object.entries(presets)){
  avatar.dress('#ed8269',style,skinTones[3]);avatar.update(1,true);
  const hair=avatar.hairGroups;
  assert.deepEqual(hair.map(g=>g.visible),styles.map((_,i)=>i===style),gender);
 }
 avatar.dispose();
 console.log('PASS',software?'compatibility':'GPU scene',slabs.length,'slabs,',pavers.length,'clay bricks,',lighting.fixtures.length,'lampposts, walkable bridge, stilt parking, day/night, avatars');
}

import {skyAt} from '../src/sky.js';
for(const month of ['01','05','08','12']){
 const at=h=>skyAt(Date.parse('2026-'+month+'-16T'+h+':00+05:30'));
 assert.equal(at('12:00').phase,'day');assert.equal(at('00:00').phase,'night');
 assert.equal(at('21:42').time,'21:42');
}
assert.equal(skyAt(Date.parse('2026-12-17T17:30:00+05:30')).phase,'night');
assert.equal(skyAt(Date.parse('2026-06-17T17:30:00+05:30')).phase,'day');
console.log('PASS: Kolkata clock, winter and summer lighting thresholds');
