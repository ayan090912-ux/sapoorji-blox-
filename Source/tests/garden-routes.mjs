import assert from 'node:assert/strict';
import {Scene} from 'three';
import {roads,minor,crossings,buildings,landmarks,venues,spawn,island} from '../src/layout.js';
import {createWorld,canMove} from '../src/world.js';
import {onStreet} from '../src/life.js';
import {planner} from '../src/navigation.js';
import {sunlight} from '../src/outings.js';
import {plan} from '../src/plans.js';

const sample=(a,b,fn)=>{
 const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.5);
 for(let i=0;i<=n;i++)fn(a.x+(b.x-a.x)*i/(n||1),a.z+(b.z-a.z)*i/(n||1))
};
assert(minor.length>=100);
assert.equal(venues.length,4);
// Every distinct group of switches produces a distinct board and is reversible.
const boards=new Set();
for(let mask=0;mask<512;mask++){
 let board=511;
 for(let i=0;i<9;i++)if(mask&(1<<i))board=sunlight(board,i);
 boards.add(board);
 for(let i=0;i<9;i++)if(mask&(1<<i))board=sunlight(board,i);
 assert.equal(board,511)
}
assert.equal(boards.size,512);
const flat=plan(buildings.find(b=>b.bhk===3),1,1);
const find=name=>flat.areas.find(a=>a.name===name);
assert(find('Bath 1').x<find('Bath 2').x&&find('Bath 2').x<find('Kitchen').x);
assert(find('Kitchen').x<find('Dining').x&&find('Dining').x<find('Hall').x);
assert(find('Bedroom 3').x<find('Balcony').x&&find('Balcony').x<find('Bedroom 2').x);
assert(!flat.clear(find('Balcony').x,flat.d/2+.1));
for(const x of crossings)for(let z=408;z<=432;z++)assert(onStreet(x,z,true));
for(const software of [false,true]){
 const world=createWorld(new Scene(),software,software),walkable=(x,z)=>canMove(x,z,world.obstacles);
 for(const path of [...roads.slice(1),...minor]){
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i];
   assert(x!==X||z!==Z);
   sample({x,z},{x:X,z:Z},(x,z)=>{
    if(Math.hypot(x-island.x,z-island.z)<10)return;
    assert(walkable(x,z)&&onStreet(x,z),`Blocked road near ${x}, ${z}`)
   })
  }
 }
 const planRoute=planner(walkable);
 let from=spawn;
 for(const place of [...venues,...landmarks.filter(l=>['Ludo Club','Hide & Seek Club','Battle Arena'].includes(l.name))]){
  if(place.slug){
   assert(world.points.some(p=>p.type==='game'&&p.slug===place.slug&&p.x===place.x&&p.z===place.z));
   assert(landmarks.some(p=>p.kind==='game'&&p.name===place.name));
   for(let i=-9;i<=4;i++)assert(walkable(place.x,place.z+i))
  }
  const path=planRoute(from,place);
  assert(path.length,place.name);
  for(let i=1;i<path.length;i++)sample(path[i-1],path[i],(x,z)=>assert(walkable(x,z),place.name));
  from=place
 }
}
console.log('PASS road centrelines, boulevard crossings, Spriha rooms and garden-to-club walks');
