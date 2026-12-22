import * as T from 'three';
import {heightOf} from './plans.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(f,0,1);
export const smooth=a=>{const t=clamp(a,0,1);return t*t*(3-2*t)};

// The outdoor root retains the entrance coordinates for maps and presence.
// Reparent the actual dressed skeleton, with its mixer, into the active space.
export function resident(player){
 const pivot=new T.Group(),actor=new T.Group();
 const mat=new T.MeshBasicMaterial({color:'#241e18',transparent:true,depthWrite:false});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 footprint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n footprint=uv-.5;');
  s.fragmentShader='varying vec2 footprint;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=.59*(1.-smoothstep(.06,.49,length(footprint)));')
 };
 const shadow=new T.Mesh(new T.PlaneGeometry(1.02,.85).rotateX(-Math.PI/2),mat);
 pivot.add(actor,shadow);
 function pose(scene,p,time,roof){
  if(pivot.parent!==scene)scene.add(pivot);
  if(player.body.parent!==actor)actor.add(player.body);
  if(roof){
   pivot.position.set(roof.x,heightOf(roof),roof.z);pivot.rotation.y=-roof.a
  }else{pivot.position.set(0,0,0);pivot.rotation.y=0}
  const lift=p.jump||0,base=p.y||0;
  player.update(time,!!p.moving,lift,!!p.wave,!!p.sitting,'','',0,!!p.running);
  player.root.visible=player.shadow.visible=false;
  player.body.position.y=lift-.099;
  actor.position.set(p.x,base,p.z);actor.rotation.y=p.facing;
  shadow.position.set(p.x,(p.step??base)+.025,p.z);
  shadow.material.opacity=1-lift*.65;
  actor.visible=!p.first;shadow.visible=!p.first
 }
 function release(){pivot.removeFromParent();player.root.add(player.body);player.body.position.y=0}
 return {pose,release,detach(){pivot.removeFromParent()}}
}

// A short shoulder boom contracts before hitting partitions. In small rooms
// the camera rises and looks down so the character and the floor stay visible.
export function view(q,p){
 if(p.first)return {...p,eye:1.42+(p.y||0)+p.bob+(p.jump||0),pitch:p.pitch+.12};
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
 // The boom can pass above waist-height fittings but must stop at the
 // wardrobe, door trim, window plane, terrace services or a partition.
 function visible(x,z){
  if(q.roof)return q.clear(x,z);
  if(Math.abs(x)>q.w/2-.22||Math.abs(z)>q.d/2-.22)return false;
  if(q.gym)return true;
  return !q.parts.some(o=>{
   if(o.name!=='wardrobe'&&(!o.h||o.y+o.h*.5<1.41||o.y-o.h*.5>2.32))return false;
   return Math.abs(x-o.x)<o.w*.5+.105&&Math.abs(z-o.z)<o.d*.5+.105
  })
 }
 let len=0;
 for(let f=.08;f<=p.zoom;f+=.08){
  if(!visible(p.x+s*f,p.z+c*f))break;
  len=f
 }
 const close=clamp(1-len/1.9,0,1),side=len>.9?.28:.09;
 let x=p.x+len*s+side*c,z=p.z+len*c-side*s;
 if(!visible(x,z)){x=p.x+len*s;z=p.z+len*c}
 const eye=clamp(1.36+(p.y||0)-Math.sin(p.pitch)*len+.55*close+.2*(p.jump||0),.78,q.roof?4.3:2.72);
 return {x,z,eye,yaw:p.yaw,pitch:clamp(p.pitch-.06-.22*close,-1.25,.86),bob:0}
}

// Find a footpath in the live collision plan, only on a destination click.
// Direct keyboard or touch movement always supersedes the walking guide.
export function walkPath(q,start,goal){
 const pitch=.133,N=Math.ceil((q.w+2)/pitch),M=Math.ceil((q.d+4)/pitch);
 const x0=-q.w/2-1,z0=-q.d/2-1;
 const point=i=>({x:x0+i%N*pitch,z:z0+Math.floor(i/N)*pitch});
 const index=v=>Math.round((v.x-x0)/pitch)+Math.round((v.z-z0)/pitch)*N;
 // Continuous slab tests prevent cut corners on long diagonal segments.
 const pad=q.gym?.23:.217;
 const walls=q.solids.map(o=>[o.x-o.w/2-pad,o.x+o.w/2+pad,o.z-o.d/2-pad,o.z+o.d/2+pad]);
 if(q.unit){
  const balc=q.targets.find(t=>t.kind==='room'&&t.name==='Balcony');
  if(balc){const center=balc.x,end=q.d/2-.25;walls.push([-Infinity,center-1.12,end,Infinity],[center+1.12,Infinity,end,Infinity])}
 }
 function segment(a,b){
  if(!q.clear(b.x,b.z))return false;
  const dx=b.x-a.x,dz=b.z-a.z;
  for(const [l,r,t,u] of walls){
   let lo=0,hi=1;
   if(dx===0){if(a.x<=l||a.x>=r)continue}
   else{
    lo=Math.max(lo,((dx>0?l:r)-a.x)/dx);hi=Math.min(hi,((dx>0?r:l)-a.x)/dx);
    if(lo>=hi)continue
   }
   if(dz===0){if(a.z<=t||a.z>=u)continue}
   else{lo=Math.max(lo,((dz>0?t:u)-a.z)/dz);hi=Math.min(hi,((dz>0?u:t)-a.z)/dz)}
   if(lo<hi)return false
  }
  return true
 }
 if(segment(start,goal))return [goal];
 const seen=new Int32Array(N*M).fill(-1),queue=[];
 for(const offset of [0,1,-1,N,-N,N+1,N-1,1-N,-1-N]){
  const i=index(start)+offset;
  if(segment(start,point(i))){queue.push(i);seen[i]=i;break}
 }
 for(let k=0;k<queue.length;k++){
  const i=queue[k],v=point(i);
  if(Math.hypot(v.x-goal.x,v.z-goal.z)<.21&&segment(v,goal)){
   let j=i;const path=[goal];
   while(j!==seen[j]){path.push(point(j));j=seen[j]}
   path.push(point(j));const result=[];let last=start;
   while(path.length){
    let n=0;while(n<path.length-1&&!segment(last,path[n]))n++;
    last=path[n];result.push(last);path.splice(n)
   }
   return result
  }
  for(const j of [i-1,i+1,i-N,i+N]){
   if(seen[j]!==-1)continue;
   const t=point(j);
   if(!q.clear(t.x,t.z)){seen[j]=-2;continue}
   seen[j]=i;queue.push(j)
  }
 }
 return []
}
