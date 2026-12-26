import {apartment} from './flats.js';
// Original, walkable game plans. See INTERIORS-AND-TERRACES.md for scope.
export const high=b=>b.t===1||b.t===2;
export const nameOf=(b,floor,unit)=>{
 if(b.cluster)return String(floor*100+unit).padStart(4,'0');
 if(b.ntKind==='mall')return ['Fashion & Lifestyle','Food Court Plaza','Hypermarket Store','Cinema Multiplex'][unit-1]||'Mall Wing';
 if(b.ntKind==='office')return ['Corporate Atrium','Boardroom Suite','IT Tech Workspace','Sky Lounge'][unit-1]||'Executive Floor';
 if(b.ntKind==='civic')return ['Exhibition Gallery','Civic Auditorium','Consultation Hall','Visitor Lounge'][unit-1]||'Public Wing';
 if(b.ntKind==='transit')return ['Ticket Concourse','Viewing Deck / Platform'][unit-1]||'Station Deck';
 return (b.t===3?['Club room','Reading room']:['Shop','Studio'])[unit-1];
};
export const heightOf=b=>3.85+2.75*b.floors+.14;
export const access=b=>(high(b)||b.floors>=5)?['Stairs A','Stairs B','Lift A','Lift B']:['Stairs'];
export const gardenLevel=b=>high(b)?7:0;
export function roofPlan(b){
 const w=b.w,d=b.d;
 const heads=high(b)?[-w*.25,w*.25]:[-w*.22];
 const blocks=heads.map(x=>({name:'Stairs',x,z:-d*.12,w:2.98,d:3.45}));
 blocks.push({name:'Water',x:w*.25,z:d*.23,w:high(b)?4:2.65,d:2.14});
 return {w,d,blocks}
}
export function plan(b,floor,unit=0){
 const roof=floor===b.floors+1,publicRoom=!b.cluster;
 const bhk=publicRoom?0:b.bhk,n=publicRoom?(b.ntKind==='mall'||b.ntKind==='office'||b.ntKind==='civic'?4:2):b.perFloor;
 const hasTwinAccess=high(b)||b.floors>=5;
 const [w,d]=roof?[b.w,b.d]:unit?[[12,9.6],[9.6,10.3],[12.4,10.4],[15.4,11.4]][bhk]:
  [publicRoom?(n===4?20:14):high(b)?18:13,hasTwinAccess?7.6:6.6];
 const a=w/2,h=d/2,CEIL=3.45;
 const mirrored=!!unit&&!publicRoom&&!roof&&unit%2===0;
 const slab=[],solids=[],parts=[],targets=[],areas=[],doors=[];
 const color=['#d8c09a','#d7c6a1','#adbbb0','#b2c0c6'][(unit+floor+(b.number||0))%4];
 function part(x,y,z,w,h,d,c,m='paint',solid=false,rotate=0){
  parts.push({x,y,z,w,h,d,c,m,rotate});
  if(solid)solids.push({x,z,w,d})
 }
 const wall=(x,z,W,D,c='#efe9de')=>{
  part(x,CEIL/2,z,W,CEIL,D,c,'wall',true);
  part(x,.055,z,W+.015,.11,D+.015,'#9a8976')
 };
 const target=(kind,name,x,z,yaw=0,id=0)=>targets.push({kind,name,x,z,yaw,id});
 const room=(name,x,z,W,D,px=x,pz=z,yaw=0)=>{
  areas.push({name,x,z,w:W,d:D});target('room',name,px,pz,yaw)
 };
 const prop=(name,x,z,w,d,r=0)=>{solids.push({x,z,w,d});parts.push({name,x,z,w,d,r})};
 const top=(x,z,W,D)=>part(x,CEIL-.42,z,W,.84,D,'#eee9db');
 function door(x,z,side,label,kind,id){
  const xwall=Math.abs(side)===2,sign=Math.sign(side);
  const leaf=(u,Y,t,W,H,D,c,m)=>part(x+(xwall?-t*sign:u),Y,z+(xwall?u:-t*sign),xwall?D:W,H,xwall?W:D,c,m);
  leaf(0,1.11,.084,1.15,2.22,.064,'#66422f','wood');
  for(const k of [-1,1])leaf(.568*k,1.115,.125,.065,2.23,.06,'#493424');
  leaf(0,2.223,.12,1.22,.09,.08,'#493424');
  for(const y of [.53,1.57])leaf(0,y,.121,.85,.77,.018,'#805535','wood');
  leaf(.407,1.06,.17,.142,.042,.091,'#cea85d');
  leaf(0,1.67,.169,.58,.205,.035,'#263632');
  const angle=xwall?(sign>0?Math.PI/2:-Math.PI/2):(sign>0?Math.PI:0);
  doors.push({x:x-(xwall?.19*sign:0),z:z-(xwall?0:.19*sign),angle:xwall?-angle:angle,label});
  target(kind,label,x-(xwall?1.09*sign:0),z-(xwall?0:1.09*sign),-angle,id)
 }
 let start={x:0,z:0,yaw:0};
 if(roof){
  const roof=roofPlan(b);
  for(const q of roof.blocks)solids.push(q);
  roof.blocks.slice(0,-1).forEach((q,i)=>target('stairs',access(b)[i],q.x,q.z+2.55,0,i));
  start={x:targets[0].x,z:targets[0].z+.4,yaw:Math.PI};
  target('room','Viewpoint',0,h-1,Math.PI);
  target('room','Far side',0,-h+1,0);
  target('room','East edge',a-1,0,-Math.PI/2);
 }else if(unit&&!publicRoom){
  start=apartment({a,h,bhk,unit,color,wall,door,room,part,prop,target,top,areas,slab});
  if(mirrored){
   // Alternate the handedness at paired entries. Reflect navigation and
   // interactive anchors together with the rendered walls and furniture.
   for(const list of [parts,areas,slab,solids,doors,targets,[start]])for(const obj of list)obj.x=-obj.x;
   for(const t of targets)t.yaw=-t.yaw;
   for(const d of doors)d.angle=-d.angle;
   for(const o of parts)if(o.r)o.r=-o.r;
   start.yaw=-start.yaw
  }
 }else{
  part(0,-.064,0,w,.128,d,unit?['#b99872','#dbcdb7','#d4c9b8','#e3dccc'][bhk]:'#c6c0b4','tile');
  part(0,CEIL+.07,0,w,.14,d,'#f4efe7');
  if(!unit){
   for(const side of [-1,1]){
    wall(0,side*h,w,.16,side===1?'#efe6d3':'#ebe5d9');
    wall(side*a,0,.16,d);
    if(floor){
     const count=side===-1?Math.ceil(n/2):Math.floor(n/2);
     for(let j=0;j<count;j++){
      const id=1+j+(side===-1?0:Math.ceil(n/2)),x=(j-(count-1)/2)*(w-2.1)/count;
      door(x,side*h,side,nameOf(b,floor,id),'flat',id)
     }
    }else{
     for(let k of [-1,1])part(k*(a-2.22),1.31,h*side*.81,.42,2.62,.42,'#bdb9a9','paint',true);
     if(side===1)door(0,h,1,'Outside','outside',0);
     else{
      part(0,1.26,-h+.107,w-1.3,2.48,.16,'#727e7d','glass');
      for(let i=-2;i<=2;i++)part(i*1.56,1.25,-h+.22,.078,2.5,.1,'#334744');
     }
    }
   }
   for(const side of [-1,1]){
    if(side===1&&!hasTwinAccess){part(a-.11,1.5,0,.08,1.34,2.55,'#aacbd6','glass');continue}
    const i=side<0?0:1,off=high(b)?-1.46:0;
    const ang=side<0?-Math.PI/2:Math.PI/2;
    target('stairs',access(b)[i],side*(a-2.86),off,-ang,i);
    for(let j=0;j<8;j++){
     const height=.168*(j+1);
     part(side*(a-2.25+j*.28),height/2,off,.28,height,1.6,'#a29e94','stone',true);
     part(side*(a-2.25+j*.28),height+.014,off,.287,.027,1.63,'#d1c9b6');
     for(let k of [-1,1])part(side*(a-2.25+j*.28),height+.49,off+k*.79,.033,1,.036,'#5f605d')
    }
    part(side*(a-1.26),1.76,off-.79,2.61,.066,.066,'#665c4f','bar',false,side*.54);
    doors.push({x:side*(a-.12),z:off,angle:-ang,label:access(b)[i],y:2.15});
    if(hasTwinAccess){
     target('lift',access(b)[i+2],side*(a-1.35),1.05,-ang,i);
     part(side*(a-.10),1.34,1.05,.04,2.68,2.52,'#d6c3de');
     part(side*(a-.11),1.225,1.05,.175,2.45,2.15,'#373c39','paint',true);
     for(let k of [-1,1])part(side*(a-.213),1.137,1.05+.409*k,.075,2.274,.808,'#a0a59f','metal');
     part(side*(a-.215),2.56,1.05,.05,.22,.46,'#191d22');
     part(side*(a-.242),2.56,1.05,.02,.10,.26,'#ff9c38','light');
     part(side*(a-.267),1.25,2.02,.06,.28,.125,'#f0bc68');
     doors.push({x:side*(a-.251),z:1.05,angle:-ang,label:access(b)[i+2],y:2.42})
    }
   }
   if(floor&&floor===gardenLevel(b)){
    for(const side of [-1,1])prop('planter',side*2.34,0,1.53,.83);
    target('room','Sky garden',0,.25,-Math.PI/2)
   }
   if(!floor&&b.cluster){
    const gx=high(b)?2.2:1.88;
    target('gym','Gym',gx,h-1.03,Math.PI);
    part(gx,1.12,h-.126,1.18,2.24,.078,'#32554f');
    part(gx+.407,1.11,h-.21,.047,.389,.082,'#c9ae75');
    doors.push({label:'GYM',x:gx,z:h-.178,y:1.73,angle:Math.PI})
   }
   start={x:0,z:0,yaw:floor?0:Math.PI/2};
  }else{
   // Central spacious passage. North rooms open onto it. The southern hall
   // opens onto a wide balcony through a full-height sliding-door opening.
   const passage=1.0,bedDepth=h-passage;
   wall(-a,0,.16,d);wall(a,0,.16,d,color);
   door(-a,0,-2,'Landing','back',unit);
   start={x:-a+1.8,z:0,yaw:-Math.PI/2};
   function opening(l,r,z,mid,width=1.32){
    wall((l+mid-width/2)/2,z,mid-width/2-l,.12);
    wall((r+mid+width/2)/2,z,r-mid-width/2,.12);
    top(mid,z,width,.12);
    for(const s of [-1,1])part(mid+s*width/2,1.3,z,.06,2.6,.17,'#74533e')
   }
   function windowBay(x,z,W){
    wallBase(x,z,W);part(x,1.72,z,W,1.62,.052,'#b0cacc','glass');
    for(const u of [-.5,0,.5])part(x+u*W,1.72,z,.046,1.66,.13,'#74746e');
    part(x,.89,z,W+.13,.07,.25,'#c5bbaa')
   }
   function wallBase(x,z,W){
    part(x,.45,z,W,.9,.14,'#ded6c8','paint',true);
    part(x,CEIL-.46,z,W,.92,.14,'#f7f3ed')
   }
   const span=w/2;
   for(let j=0;j<2;j++){
    const l=-a+j*span,r=l+span,mid=(l+r)/2;
    if(j)wall(l,-h+bedDepth/2,.12,bedDepth);
    windowBay(mid,-h,span-.68);
    for(const t of [-1,1])wall(mid+t*(span/2-.17),-h,.34,.14);
    const openingX=l+1.05;
    opening(l,r,-passage,openingX);
    room(j?'Office':'Studio',mid,-h+bedDepth/2,span,bedDepth,openingX,-passage-.95,-.67);
    prop(j?'desk':'sofa',mid,-h+.62,span-1.2,.9);
    target(j?'desk':'sofa',j?'Sit & work':'Sit on sofa',mid,-h+1.55,Math.PI,0);
   }
   const left=-a,right=a-2.25;
   wall(right,h-bedDepth/2,.12,bedDepth);
   const mid=(a+right)/2;
   opening(right,a,passage,mid,1.09);
   room('Bath',mid,h-bedDepth/2,a-right,bedDepth,mid,passage+.9,Math.PI);
   prop('bath',mid,h-.58,.68,.88);
   target('bath','Freshen up',mid,h-1.45,0,1);
   const center=(left+right)/2,W=right-left;
   room(b.t===3?'Lounge':'Showroom',center,h/2,W,h,center,passage+.45,Math.PI);
   const sofaX=right-.65,sofaZ=h-bedDepth*.52;
   prop('desk',sofaX,sofaZ,.96,Math.min(2.6,bedDepth-.65),-Math.PI/2);
   target('desk','Sit & work',sofaX-1.05,sofaZ,Math.PI/2,0);
   if(W>4.4){
    prop('table',left+.85,h-1.35,1.1,1.6);
    target('desk','Dining table',left+1.75,h-1.35,-Math.PI/2,0);
   }
   for(const s of [-1,1]){
    const edge=s===1?a:-a,inner=center+s*1.2;
    wall((edge+inner)/2,h,Math.abs(edge-inner),.16)
   }
   top(center,h,2.4,.18);
   for(const k of [-1,1]){
    part(center+k*1.2,1.28,h,.08,2.56,.17,'#808582');
    part(center+k*1.75,.57,h+.9,.1,1.14,1.85,'#b4a88d','paint',true)
   }
   part(center,-.06,h+.9,3.5,.12,1.88,'#ccae8d','tile');
   part(center,.5,h+1.82,3.5,1.0,.14,'#d9ceba','paint',true);
   part(center,1.04,h+1.82,3.5,.08,.16,'#544e46');
   room('Balcony',center,h+.9,3.4,1.76,center,h+.85,Math.PI);
   areas.push({name:'Passage',x:0,z:0,w,d:2.0})
  }
 }
 const clear=(x,z)=>{
  if(Math.abs(x)>a-.35||z< -h+.35||z>h-(unit&&publicRoom?-1.55:.35))return false;
  if(slab.length&&!slab.some(s=>Math.abs(x-s.x)<=s.w/2&&Math.abs(z-s.z)<=s.d/2))return false;
  if(unit&&publicRoom&&z>h-.25&&Math.abs(x-targets.find(t=>t.kind==='room'&&t.name==='Balcony').x)>1.12)return false;
  return !solids.some(q=>Math.abs(x-q.x)<q.w/2+.217&&Math.abs(z-q.z)<q.d/2+.217)
 };
 return {b,floor,unit,w,d,mirrored,slab,parts,areas,doors,solids,targets,start,clear,roof}
}
