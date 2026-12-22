import {buildings} from '../src/layout.js';
import {access, plan, high, gardenLevel} from '../src/plans.js';
import assert from 'node:assert/strict';
const solved=new Set();
let rooms=0,flats=0,landings=0,roofs=0;
function check(q){
 const {b,start,targets,w,d,solids,clear}=q;
 const label=b.name+' / '+q.floor+' / '+q.unit;
 for(const t of [start,...targets])assert(clear(t.x,t.z),label+' blocked at '+(t.name||'start'));
 const key=JSON.stringify([w,d,start,solids,targets.map(({x,z})=>[x,z])]);
 if(solved.has(key))return;
 const step=.11,N=Math.ceil((w+2)/step),M=Math.ceil((d+4)/step);
 const point=(i,j)=>[i*step-w/2-1,j*step-d/2-1];
 const reach=new Set(),queue=[];
 function add(i,j){
  const k=i+j*N;
  if(reach.has(k)||!clear(...point(i,j)))return;
  reach.add(k);queue.push([i,j]);
 }
 const index=t=>[Math.round((t.x+w/2+1)/step),Math.round((t.z+d/2+1)/step)];
 add(...index(start));
 for(let n=0;n<queue.length;n++){
  const [x,z]=queue[n];add(x-1,z);add(x+1,z);add(x,z-1);add(x,z+1)
 }
 for(const t of targets){
  const [i,j]=index(t);
  assert(reach.has(i+j*N),label+' has no walking route to '+t.name)
 }
 assert(reach.size<M*N);
 solved.add(key)
}
for(const b of buildings){
 const roof=plan(b,b.floors+1);check(roof);roofs++;
 assert.equal(roof.targets.filter(t=>t.kind==='stairs').length,high(b)?2:1);
 for(let i=0;i<=b.floors;i++){
  const q=plan(b,i);check(q);landings++;
  for(const n of access(b))assert(q.targets.some(t=>t.name===n));
  if(!i){assert(q.targets.some(t=>t.kind==='outside'));continue}
  const doors=q.targets.filter(t=>t.kind==='flat');
  assert.equal(doors.length,b.cluster?b.perFloor:2);
  assert.equal(q.targets.some(t=>t.name==='Sky garden'),i===gardenLevel(b));
  for(const t of doors){
   const flat=plan(b,i,t.id);check(flat);
   assert(flat.targets.some(t=>t.kind==='back'));
   if(b.cluster){
    assert.equal(flat.areas.filter(a=>a.name.includes('Bedroom')).length,b.bhk);
    assert(flat.areas.some(a=>a.name==='Balcony'));flats++
   }else rooms++;
  }
 }
}
console.log('PASS walkable to all doors, rooms, stairs, lifts and roof targets',{roofs,landings,flats,rooms,distinctCollisionPlans:solved.size});
