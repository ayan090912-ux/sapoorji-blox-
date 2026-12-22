import assert from 'node:assert/strict';
import * as T from 'three';
import {accelerate,course,startLine,crossed} from '../src/driving.js';
import {canMove,clearRange,createWorld} from '../src/world.js';
import {buildCover} from '../src/cover.js';
import {challenges} from '../src/challenges.js';
import {wildlife} from '../src/wildlife.js';
import {motor} from '../src/motor.js';

const scene=new T.Scene();
const world=createWorld(scene,false,true);
const cover=buildCover(new T.Group(),{id:'field',x:710,z:255},world.obstacles);
assert.equal(cover.length,world.obstacles.length+12);
assert(!canMove(720,263,cover));
assert(clearRange(cover,716,263,1,0,8)<4);
assert.equal(clearRange([{x:56,z:100,w:20,d:20,water:true}],50,100,1,0,10),10);
assert.equal(clearRange([],50,100,1,0,10),10);
assert(clearRange([{x:53,z:100,w:5,d:.4,a:Math.PI/2}],50,100,1,0,10)<3.1);
assert(crossed({x:962,z:434},{x:953,z:431},course[0]));
assert.equal(crossed({x:954,z:433},{x:958,z:433},course[0]),null);
assert.equal(crossed({x:960,z:425},{x:954,z:427},course[0]),false);

const car={speed:0,angle:-Math.PI/2,steer:0};
for(let i=0;i<240;i++)accelerate(car,1/60,1,0,31,false);
assert.equal(car.speed,31);
const braking=accelerate(car,.05,-1,0,31,false);
assert(car.braking&&braking.x<0&&car.speed<31);
for(let i=0;i<150;i++)accelerate(car,1/60,0,0,31,true);
assert.equal(car.speed,0);
assert(accelerate(car,.05,-1,0,31,false).x>0);
const fleet=['hatchback','car','suv','pickup','truck','van','auto'].map(ride=>{
 const root=motor(scene,ride,'#08836e');
 root.userData.roll(10);root.userData.control(.37,true);
 assert(root.children[0].geometry.attributes.position.array.every(Number.isFinite));
 return {root,ride};
});
const fauna=wildlife(scene,world,(x,z)=>canMove(x,z,world.obstacles,.22));
const ui=new Map();
function el(id){
 if(!ui.has(id))ui.set(id,{style:{setProperty(){}},showModal(){this.open=true},close(){this.open=false}});
 return ui.get(id);
}
globalThis.document={getElementById:el};
const player={root:new T.Group(),bones:{upperArmR:new T.Group(),forearmR:new T.Group()}};
const p=player.root.position;
const go=v=>p.set(v.x,0,v.z);
const game=challenges({scene,player,fauna,fleet,drive:go,go,sfx:{play(){}},toast(){},resetView(){}});
el('vehiclePick').value='hatchback';el('runRace').onclick();
assert.equal(p.x,startLine.x);
for(const [x,z] of course){
 const start=p.clone();
 const steps=Math.ceil((start.x-x)*2);
 for(let j=1;j<=steps;j++){
  p.lerpVectors(start,new T.Vector3(x,0,z),j/steps);
  assert(canMove(p.x,p.z,world.obstacles,1.56));
  game.tick(1/60,false);
 }
}
assert.match(el('resultStats').textContent,/9\/9 gates/);
el('retryTrial').onclick();assert.equal(game.mode,'race');
game.cancel();
for(const id of ['1','2']){
 el('petPick').value=id;el('runFetch').onclick();
 for(let i=0;i<5;i++){
  game.tick(.48,false);game.toss();
  for(let j=0;j<660&&el('throwBall').hidden&&game.mode;j++){
   game.tick(1/60,false);fauna.tick(p,j/60,1/60,'day');
  }
  if(i<4)assert.match(el('objective').textContent,new RegExp((i+2)+'/5'));
 }
 assert.equal(game.mode,'');
 assert.match(el('resultStats').textContent,/500 points/);
 assert(el('trialResult').open);el('trialResult').close();
}
console.log('PASS steering, reverse, braking, 7 models, 9 gates, retry, 10 retrieves and arena cover');
