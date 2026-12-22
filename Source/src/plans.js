// Original, walkable game plans. See INTERIORS-AND-TERRACES.md for scope.
export const high=b=>b.t===1||b.t===2;
export const nameOf=(b,floor,unit)=>b.cluster?String(floor*100+unit).padStart(4,'0'):
 (b.t===3?['Club room','Reading room']:['Shop','Studio'])[unit-1];
export const heightOf=b=>3.85+2.75*b.floors+.14;
export const access=b=>high(b)?['Stairs A','Stairs B','Lift A','Lift B']:['Stairs'];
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
 const bhk=publicRoom?0:b.bhk,n=publicRoom?2:b.perFloor;
 const [w,d]=roof?[b.w,b.d]:unit?[[12,9.6],[9.4,8.8],[12.4,10.4],[15.4,11.4]][bhk]:
  [publicRoom?14:high(b)?18:13,high(b)?7.6:6.6];
 const a=w/2,h=d/2,CEIL=3.45;
 const solids=[],parts=[],targets=[],areas=[],doors=[];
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
    if(side===1&&!high(b)){part(a-.11,1.5,0,.08,1.34,2.55,'#aacbd6','glass');continue}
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
    if(high(b)){
     target('lift',access(b)[i+2],side*(a-1.35),1.05,-ang,i);
     part(side*(a-.11),1.225,1.05,.175,2.45,2.15,'#373c39','paint',true);
     for(let k of [-1,1])part(side*(a-.213),1.137,1.05+.409*k,.075,2.274,.808,'#a0a59f','metal');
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
   const inset=bhk===3;
   door(inset?a:-a,0,inset?2:-2,'Landing','back',unit);
   start={x:(inset?1:-1)*(a-1.8),z:0,yaw:(inset?1:-1)*Math.PI/2};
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
   if(inset){
    // Spriha example, rotated into game axes. Service rooms on one side,
    // three bedrooms opposite, recessed verandah off the dining area.
    for(const x of [-5.55,-3.4,0])wall(x,-h+bedDepth/2,.12,bedDepth);
    for(const [l,r] of [[-a,-5.55],[-5.55,-3.4],[-3.4,0],[0,a]]){
     const m=(l+r)/2;
     if(r<=-3.4){
      wall(m,-h,r-l,.14);
      part(m,2.45,-h+.08,1.1,.49,.05,'#9db2ba','glass');
      opening(l,r,-1,m,1.13);
      const id=l===-a?1:2;
      room('Bath '+id,m,-3.35,r-l,bedDepth,m,-2);
      prop('bath',m,-h+.62,.68,.88,Math.PI);
      target('bath','Freshen up',m,-h+1.56,0,id);
     }else{
      windowBay(m,-h,r-l-.8);
      for(const x of [l+.2,r-.2])wall(x,-h,.4,.14)
     }
    }
    opening(-3.4,0,-1,-1.22,1.48);
    room('Kitchen',-1.7,-3.35,3.4,bedDepth,-1.22,-2);
    prop('kitchen',-1.7,-h+.49,2.84,.78);
    target('kitchen','Make chai',-1.7,-h+1.5);
    room('Hall',4.91,-3.35,5.58,bedDepth,4.5,-1.8);
    prop('sofa',a-.65,-3.15,.96,2.59,-Math.PI/2);
    target('sofa','Sit on sofa',a-1.85,-3.15,Math.PI/2);
    room('Dining',1.06,-3.35,2.12,bedDepth,1.12,-1.65);
    prop('table',1.24,-3.63,1.15,1.85);
    target('desk','Dining table',2.35,-3.63,-Math.PI/2);
    for(const x of [-3.35,.6,3.35])wall(x,h-bedDepth/2,.12,bedDepth);
    for(const [l,r,id] of [[-a,-3.35,1],[-3.35,.6,3],[3.35,a,2]]){
     const m=(l+r)/2;
     opening(l,r,1,l+1.28);
     windowBay(m,h,r-l-.9);
     for(const x of [l+.225,r-.225])wall(x,h,.45,.14);
     room('Bedroom '+id,m,3.35,r-l,bedDepth,l+1.28,2.14,Math.PI);
     prop('bed',r-1.2,h-1.41,1.82,2.14,Math.PI);
     target('bed','Sleep in bed',r-1.45,h-3.05,0,id);
     const study=id===3;
     prop(study?'desk':'wardrobe',l+.59,h-.82,.72,.67);
     target(study?'desk':'wardrobe',study?'Sit & work':'Change outfit',l+.86,h-1.82,Math.PI,id);
    }
    opening(.6,3.35,2.52,1.975,2.22);
    room('Balcony',1.975,4.11,2.75,3.18,1.975,3.74,Math.PI);
    part(1.975,.23,h,2.75,.46,.14,'#d1bc9e','paint',true);
    for(let i=0;i<12;i++)part(.72+i*.23,.75,h,.042,.68,.043,'#515451');
    part(1.975,1.1,h,2.75,.08,.12,'#544e46');
    areas.push({name:'Passage',x:0,z:0,w,d:2});
   }else{
   const count=bhk===1?2:bhk||2,span=w/count;
   for(let j=0;j<count;j++){
    const l=-a+j*span,r=l+span,mid=(l+r)/2;
    if(j)wall(l,-h+bedDepth/2,.12,bedDepth);
    windowBay(mid,-h,span-.68);
    for(const t of [-1,1])wall(mid+t*(span/2-.17),-h,.34,.14);
    const openingX=l+1.05;
    opening(l,r,-passage,openingX);
    const isKitchen=bhk===1&&j===0;
    room(publicRoom?(j?'Office':'Studio'):isKitchen?'Kitchen':'Bedroom '+(bhk===1?1:j+1),mid,-h+bedDepth/2,span,bedDepth,openingX,-passage-.95,-.67);
    if(isKitchen){
     prop('kitchen',mid,-h+.48,span-.38,.78);
     target('kitchen','Make chai',mid,-h+1.45,Math.PI,0);
    }else if(publicRoom){
     prop(j?'desk':'sofa',mid,-h+.62,span-1.2,.9);
     target(j?'desk':'sofa',j?'Sit & work':'Sit on sofa',mid,-h+1.55,Math.PI,0);
    }else{
     const bedX=r-1.22,bedZ=-h+1.32;
     prop('bed',bedX,bedZ,1.82,2.14);
     target('bed','Sleep in bed',bedX-.35,bedZ+1.65,Math.PI,j+1);
     if(bedDepth>3.0){
      const px=l+.56,pz=-h+.55;
      prop(j===2?'desk':'wardrobe',px,pz,.72,.62);
      target(j===2?'desk':'wardrobe',j===2?'Sit & work':'Change outfit',px+.92,pz+.35,Math.PI/2,j+1);
     }
    }
   }
   const left=bhk>1?-a+3.0:-a,right=a-(bhk>1?3.0:2.25);
   if(bhk>1){
    wall(left,h-bedDepth/2,.12,bedDepth);
    opening(-a,left,passage,-a+1.25);
    room('Kitchen',-a+1.5,h-bedDepth/2,2.95,bedDepth,-a+1.25,passage+1.05,Math.PI);
    prop('kitchen',-a+1.5,h-.48,2.55,.78,Math.PI);
    target('kitchen','Make chai',-a+1.5,h-1.45,0,0);
   }
   wall(right,h-bedDepth/2,.12,bedDepth);
   const bathrooms=bhk>1?2:1;
   if(bathrooms===2)wall(right+(a-right)/2,h-bedDepth/2,.1,bedDepth);
   for(let j=0;j<bathrooms;j++){
    const bspan=(a-right)/bathrooms,x=right+bspan*(j+.5);
    opening(x-bspan/2,x+bspan/2,passage,x,1.09);
    room(bathrooms>1?'Bath '+(j+1):'Bath',x,h-bedDepth/2,bspan,bedDepth,x,passage+.9,Math.PI);
    prop('bath',x,h-.58,.68,.88);
    target('bath','Freshen up',x,h-1.45,0,j+1);
   }
   const center=(left+right)/2,W=right-left;
   room(publicRoom?(b.t===3?'Lounge':'Showroom'):'Hall',center,h/2,W,h,center,passage+.45,Math.PI);
   const sofaX=right-.65,sofaZ=h-bedDepth*.52;
   prop(publicRoom?'desk':'sofa',sofaX,sofaZ,.96,Math.min(2.6,bedDepth-.65),-Math.PI/2);
   target(publicRoom?'desk':'sofa',publicRoom?'Sit & work':'Sit on sofa',sofaX-1.05,sofaZ,Math.PI/2,0);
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
   if(bhk>1)for(const side of [-1,1])part(a-.086,1.91,h-1.4+side*.32,.031,.48,.48,'#778887','glass');
   areas.push({name:'Passage',x:0,z:0,w,d:2.0})
   }
  }
 }
 const clear=(x,z)=>{
  if(Math.abs(x)>a-.35||z< -h+.35||z>h-(unit&&bhk!==3?-1.55:.35))return false;
  if(unit&&z>h-.25&&Math.abs(x-targets.find(t=>t.kind==='room'&&t.name==='Balcony').x)>1.12)return false;
  return !solids.some(q=>Math.abs(x-q.x)<q.w/2+.217&&Math.abs(z-q.z)<q.d/2+.217)
 };
 return {b,floor,unit,w,d,parts,areas,doors,solids,targets,start,clear,roof}
}
