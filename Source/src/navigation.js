import {minor,footways,roads,walk} from './layout.js';
import {planNewtownRoute} from './newtown.js';
// A* at 1.5 plan units. Closed-set and cost arrays live for one trip. Prefer
// paved walking routes to open lawns; no snapping the player onto the grid.
const stride=1.5,W=900,N=720*W;
const id=(x,z)=>Math.round(z/stride)*W+Math.round(x/stride);
const point=i=>({x:i%W*stride,z:Math.floor(i/W)*stride});
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function planner(valid){
 const cost=new Uint8Array(N).fill(15),open=new Int8Array(N);
 for(const a of [...roads,...minor,...footways,walk])for(let i=1;i<a.length;i++){
   const [x,z]=a[i-1],dx=a[i][0]-x,dz=a[i][1]-z,n=Math.ceil(Math.hypot(dx,dz));
   for(let j=0;j<=n;j++){
    let k=id(x+j/n*dx,z+j/n*dz);
    for(let m of [-W,0,W])for(let v of [-1,0,1])cost[k+m+v]=roads.includes(a)||minor.includes(a)?12:10
   }
 }
 const allowed=i=>{if(!open[i]){const p=point(i);open[i]=valid(p.x,p.z)?1:-1}return open[i]>0};
 function line(a,b){
  const n=Math.ceil(distance(a,b)/.25);
  for(let i=1;i<=n;i++)if(!valid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
  return true
 }
 function closest(p){
  const k=id(p.x,p.z);let d=Infinity,best;
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
   const key=k+i+j*W,a=point(key),len=distance(a,p);
   if(len<d&&allowed(key)&&line(p,a)){best=key;d=len}
  }
  return best
 }
 return function route(start,end){
  const inShukho=p=>p.x>=15&&p.x<=1340&&p.z>=15&&p.z<=1065;
  if(!inShukho(start)||!inShukho(end))return planNewtownRoute(start,end);
  const a=closest(start),b=closest(end);
  if(!a||!b)return [];
  const g=new Float32Array(N).fill(Infinity),parent=new Int32Array(N),visited=new Uint8Array(N),heap=[];
  function push(v){
   const p=point(v),dx=Math.abs(p.x-end.x),dz=Math.abs(p.z-end.z);
   const f=g[v]+(Math.max(dx,dz)+.414*Math.min(dx,dz))*10/stride;
   let i=heap.length;
   while(i>0){const k=(i-1)>>1;if(heap[k].f<=f)break;heap[i]=heap[k];i=k}
   heap[i]={v,f}
  }
  function pop(){
   const result=heap[0].v,r=heap.pop();if(!heap.length)return result;
   let i=0;
   while(2*i+1<heap.length){
    let k=2*i+1;if(k+1<heap.length&&heap[k+1].f<heap[k].f)k++;
    if(r.f<=heap[k].f)break;heap[i]=heap[k];i=k
   }
   heap[i]=r;return result
  }
  g[a]=0;push(a);
  while(heap.length){
   const v=pop();if(visited[v])continue;visited[v]=1;
   if(v===b){
    const path=[{x:end.x,z:end.z}];
    for(let i=b;i;i=parent[i])path.push(point(i));
    path.push({x:start.x,z:start.z});return path.reverse()
   }
   for(let dz of [-W,0,W])for(let dx of [-1,0,1]){
    const i=v+dx+dz;if(visited[i]||!allowed(i))continue;
    if(dx&&dz&&(!allowed(v+dx)||!allowed(v+dz)))continue;
    const c=g[v]+cost[i]*(dx&&dz?1.41422:1);
    if(c>=g[i]||!line(point(v),point(i)))continue;
    parent[i]=v;g[i]=c;push(i)
   }
  }
  return []
 }
}
