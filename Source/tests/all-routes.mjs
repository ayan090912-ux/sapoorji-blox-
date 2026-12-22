import {buildings as homes} from '../src/layout.js';import {doorstep,nearbyDoor} from '../src/address.js';
import {createWorld,canMove} from '../src/world.js';
import {planner} from '../src/navigation.js';
import {Scene} from 'three';
import assert from 'node:assert/strict';
const {obstacles}=createWorld(new Scene(),false,false);
const valid=(x,z)=>canMove(x,z,obstacles);
const route=planner(valid),p={x:864.65,z:342},bad=[];
for(const b of homes){const d=doorstep(b,valid);if(!d||nearbyDoor(d)?.b!==b||!route(p,d).length)bad.push(b.name);}
assert.deepEqual(bad,[]);
console.log('PASS routes to all',homes.length,'game entrances from Spriha walk');
