import {buildings} from '../src/layout.js';
import {stairPoint} from '../src/circulation.js';
import {plan,high} from '../src/plans.js';
import {gymPlan} from '../src/gym.js';
import {walkPath,view} from '../src/inhabit.js';
import assert from 'node:assert/strict';
const seen=new Set();let routes=0;
function check(q){
 const key=JSON.stringify([q.w,q.d,q.start,q.solids,q.targets.map(t=>[t.x,t.z])]);
 if(seen.has(key))return;seen.add(key);
 for(const t of q.targets){
  assert(q.clear(t.x,t.z),q.b.name+' / '+t.name);
  const path=walkPath(q,q.start,t);assert(path.length,q.b.name+' / '+t.name);
  let a=q.start;
  for(const b of path){
   const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.051);
   for(let i=1;i<=n;i++)assert(q.clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n),q.b.name+' / '+t.name+' guide intersection');
   a=b
  }
  for(let yaw=0;yaw<6.28;yaw+=.31){
   const v=view(q,{...t,yaw,zoom:2.45,pitch:-.21});
   assert(Number.isFinite(v.x+v.z+v.eye));assert(v.eye<2.76)
  }
  routes++
 }
}
for(const b of buildings){
 const base=plan(b,0);
 assert.equal(base.targets.filter(t=>t.kind==='gym').length,b.cluster?1:0);
 assert.equal(base.targets.filter(t=>t.kind==='lift').length,high(b)?2:0);
 if(b.cluster)check(gymPlan(b));
 check(base);check(plan(b,1));check(plan(b,b.floors+1));if(high(b))check(plan(b,7));
 if(b.cluster)check(plan(b,1,1))
}
for(let i=0;i<=15;i++)assert.equal(stairPoint(i).y,i*2.75);
for(const lane of [-.43,0,.43]){
 let p=stairPoint(0,lane);
 for(let i=1;i<=15000;i++){
  const s=stairPoint(i/1000,lane);
  assert(s.y>=p.y-1e-7&&s.y-p.y<.18);assert(Math.hypot(s.x-p.x,s.z-p.z)<.03);
  assert(Math.abs(s.x)<1.8&&Math.abs(s.z)<2.87);p=s
 }
}
console.log('PASS stairs, landing heights, gym, camera and automatic walks',routes,'routes,',seen.size,'collision layouts');
