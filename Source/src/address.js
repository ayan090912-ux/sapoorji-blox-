import {buildings} from './layout.js';
import {nearbyNewtownDoor} from './newtown.js';
export const homes=buildings.filter(b=>b.cluster).sort((a,b)=>a.cluster.localeCompare(b.cluster)||a.number-b.number);
export const pad=n=>String(n).padStart(2,'0');
export const format=({b,floor,unit})=>b.gameName.replace('-','/')+'/'+pad(floor)+pad(unit);
export const describe=b=>b.family+' · '+b.bhk+' BHK · '+(b.bhk===1?'~320 sq.ft carpet (Spandan)':b.bhk===2?'~485–520 sq.ft carpet (Sparsh)':'~695 sq.ft carpet (Spriha)')+' · '+b.floors+' × '+b.perFloor;
export function parseAddress(value){
 const m=/^(TOWER|[A-Z]{1,3})[- /]*(\d{1,3})[- /]+(\d{1,2})[- /]?(\d{2})$/.exec(String(value).trim().toUpperCase());
 if(!m)return null;
 const code=m[1]+'-'+Number(m[2]),b=homes.find(k=>k.gameName.toUpperCase()===code||k.name.toUpperCase()===code),floor=Number(m[3]),unit=Number(m[4]);
 return b&&floor>0&&floor<=b.floors&&unit>0&&unit<=b.perFloor?{b,floor,unit}:null;
}
// Pick a walkable area in front of a plaque, facing the entrance.
// Navigation and the home spawn use the same destination.
export function doorstep(b,valid){
 const c=Math.cos(b.a),s=Math.sin(b.a),side=(Math.abs(b.z-366)<4||Math.abs(b.z-509)<6||(Math.abs(b.z-553)<5&&Math.abs(b.a)<0.1))?-1:1;
 for(const extra of [3.4,2.3,1,-1.5])for(const dir of [side,-side])for(const u of [0,1.75,-1.75,3,-3]){
  const v=dir*(b.d/2+extra),x=b.x+c*u-s*v,z=b.z+c*v+s*u;
  if(valid(x,z))return {x,z,yaw:Math.atan2(x-b.x,z-b.z),name:b.name,building:b};
 }
}
export function nearbyDoor(p){
 let best=null;
 for(const b of buildings){
  const x=p.x-b.x,z=p.z-b.z;
  if(Math.abs(x)>38||Math.abs(z)>38)continue;
  const u=x*Math.cos(b.a)+z*Math.sin(b.a),v=Math.abs(z*Math.cos(b.a)-x*Math.sin(b.a));
  if(Math.abs(u)>4.1||v>b.d/2+4.6)continue;
  const d=Math.hypot(u,Math.max(0,v-b.d/2-2.6));
  if(!best||d<best.d)best={d,type:'entrance',b,name:b.name}
 }
 if(!best){
  const nt=nearbyNewtownDoor(p);
  if(nt)return nt;
 }
 return best;
}
