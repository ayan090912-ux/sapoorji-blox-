import assert from 'node:assert/strict';
import * as T from 'three';
import {homes,format,parseAddress,doorstep,nearbyDoor} from '../src/address.js';
import {createWorld,canMove} from '../src/world.js';
import {planner} from '../src/navigation.js';
import {spawn} from '../src/layout.js';
const {obstacles}=createWorld(new T.Scene(),false,false);
const valid=(x,z)=>canMove(x,z,obstacles);
const route=planner(valid);
assert.equal(homes.length,782);
const {supported}=await import('../src/residences.js');
assert.deepEqual(homes.filter(h=>!h.provisional).map(h=>h.gameName).sort(),supported.slice().sort());
assert.equal(parseAddress('N/99/0301'),null);
assert.equal(parseAddress('H/658/0301'),null);
assert.equal(parseAddress('D/256/0402').b.t,0);
assert.equal(parseAddress('M/86/1406').b.t,1);
assert.equal(parseAddress('Tower/114/0101').b.provisional,true);
assert.equal(new Set(homes.map(h=>h.gameName)).size,782);
let total=0;
const failures=[];
for(const b of homes){
 assert.equal(b.floors,b.t?14:4);
 assert.equal(b.perFloor,b.t?6:b.cluster==='E'?5:4);
 const p=doorstep(b,valid);
 if(!p||nearbyDoor(p)?.b!==b)failures.push([b.name,p?.x,p?.z,nearbyDoor(p||spawn)?.b.name]);
 for(let floor=1;floor<=b.floors;floor++)for(let unit=1;unit<=b.perFloor;unit++){
  const address=format({b,floor,unit}),q=parseAddress(address);
  assert(q&&q.b===b&&q.floor===floor&&q.unit===unit,address);total++
 }
}
assert.deepEqual(failures,[]);
for(const a of ['C/238/0301','L/65/1406','M/86/1202','J/10/1406','E-402-405','Low/658/0404','H/99/1406']){
 const {b}=parseAddress(a);assert(route(spawn,doorstep(b,valid)).length,a)
}
for(const a of ['C/238/0001','C/238/0405','E/402/0501','E/402/0406','L/65/1506','L/65/1407','L/65/1400','E/238/0401','M/85/0101'])assert.equal(parseAddress(a),null);
console.log('PASS',homes.length,'entrances and',total,'valid game addresses')
