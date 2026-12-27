// Street studies. All dimensions in the authored game grid, never survey claims.
// Each wall has its own frame: x along the wall, +z OUT of the footprint.
import * as T from 'three';
import source from './frontages.json' with {type:'json'};
import {kit} from './district.js';

export const studies={
 uem:{title:'UEM courtyard',label:'UEM Kolkata',sub:'University courtyard',bearing:1.37,back:28,side:-4,levels:5,height:19.7,
   ref:'https://www.collegedekho.com/colleges/university-of-engineering-and-management-kolkata'},
 tint:{title:'Techno International New Town',label:'Techno International',sub:'College forecourt',bearing:.11,back:30,side:6,levels:8,height:28.2,
   ref:'https://www.collegebatch.com/2397-techno-international-new-town-in-kolkata'},
 horizon:{title:'Horizon Tower 7 walk',label:'Horizon Tower 7',sub:'Uniworld City',bearing:1.38,back:35,side:9,height:37.7,
   ref:'https://www.unitechgroup.com/residential-properties/kolkata/horizons.asp'},
 office:{title:'Webel office walk',label:'Webel façade',sub:'Illustrative office',bearing:0,back:33,side:-8}
};
export function matchBlock(idx,x,z){
 const r=source.records[idx];
 if(!r||r.x!==x||r.z!==z)return null;
 const s=studies[r.style];
 return {...r,source:'OSM:'+r.key,source_date:source.date,confidence:'real-mapped',
   floors:r.levels||s?.levels,height:r.height||s?.height||0,
   heightConfidence:r.height?'real-mapped':s?.levels?'photo-estimated':'filler'};
}

// Legacy rectangles store an angle, while rings are already world-aligned.
// Use the same corners for the mass, collision, map pick and wall frame.
export function rectangle(w,d,a){
 const u=Math.cos(a),v=Math.sin(a);
 return [[-w,-d],[w,-d],[w,d],[-w,d]].flatMap(([x,z])=>[u*x-v*z,u*z+v*x]);
}
export function walls(b){
 const poly=b.poly||[-b.w,-b.d,b.w,-b.d,b.w,b.d,-b.w,b.d];
 const c=Math.cos(b.poly?0:b.a),s=Math.sin(b.poly?0:b.a);
 const pts=[];
 for(let i=0;i<poly.length;i+=2){
  pts.push([b.x+(c*poly[i]-s*poly[i+1])/2,b.z+(s*poly[i]+c*poly[i+1])/2]);
 }
 let area=0;
 for(const [i,[x,z]] of pts.entries()){
  const [u,v]=pts[(i+1)%pts.length];area+=x*v-z*u;
 }
 if(area>0)pts.reverse();
 return pts.map(([x,z],i)=>{
  const [u,v]=pts[(i+1)%pts.length];
  return {x:(x+u)/2,z:(z+v)/2,width:Math.hypot(u-x,v-z),yaw:Math.atan2(z-v,u-x)};
 }).filter(e=>e.width>=5).sort((a,b)=>b.width-a.width);
}
export function faceOf(b){
 const aim=studies[b.evidence.style]?.bearing;
 return walls(b).find(w=>aim===undefined || Math.cos(w.yaw-aim)>.985);
}
export function viewpoints(blocks){
 return Object.entries(studies).map(([style,s])=>{
  const b=blocks.find(b=>b.evidence?.style===style&&!b.heroCovered);
  if(!b)return;
  const w=faceOf(b),u=Math.cos(w.yaw),v=Math.sin(w.yaw);
  const dx=s.back*v+s.side*u,dz=s.back*u-s.side*v;
  return {name:s.title,x:w.x+dx,z:w.z+dz,yaw:Math.atan2(dx,dz),showcase:true,kind:'place',isHero:true,outline:b,
    description:b.evidence.title+' · '+(s.ref?'Photo-estimated exterior':'Illustrative exterior')+' · '+b.evidence.source};
 }).filter(Boolean);
}

const porcelain='#f6f3e4',cement='#ccc6b8',frame='#233644',night='#132637',ochre='#bb7146';
const glass=['#344b59','#4a6a74','#253d50','#294250','#607e89','#304554'];
const greens=['#355635','#3d693a','#628640','#799b48','#99ad57'];
// Each tower/wing returns 2–4 instanced meshes plus optional local sign panels.
// Dispose the resources as well as the instance matrices on eviction.
export function buildElevation(parent,disposables,b,scene){
 const rec=b.evidence,kind=rec.style,study=studies[kind];
 const rose=kind==='rose',home=['home','horizon','horizons','rose'].includes(kind);
 const campus=kind==='uem'||kind==='tint',office=kind==='office';
 const face=faceOf(b);
 if(!face)return;
 const {width:W,x,z,yaw}=face;
 const root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;
 const ref=study?.ref||(rose?'https://www.maniramkaarchitect.com/projects/rosedale-gardens':kind==='horizons'?studies.horizon.ref:null);
 const meta={source:ref||'procedural',source_date:ref?'unknown':source.date,reference_accessed:source.date,
   footprint:rec.source,confidence:ref?'photo-estimated':'filler',placement:'assumed',finish:'filler'};
 root.userData=meta;root.name='Elevation · '+rec.key;parent.add(root);
 const {piece:p,keep,flush}=kit(root,disposables,meta);
 const height=b.height||Math.max(4.8,b.floors*3.1+3.6),F=b.floors;
 const seed=b.idx%137;
 const rnd=(j,k)=>Math.abs((j+113)*(k+31)*271+seed*73+j*997+k*103)%101;
 const pane=(x,y,z,w,h,j,k)=>p(x,y,z,w,h,.075,glass[rnd(j,k)%6],0,rnd(j,k)<22?'lit':'glass');
 const post=(x,y,z,r,h,c)=>p(x,y,z,r,h,r,c,0,'post');
 function lettering(text,x,y,z,w,h,base,ink=porcelain){
  p(x,y,z-.068,w,h,.122,base);
  if(typeof document==='undefined')return;
  const c=document.createElement('canvas');c.height=128;c.width=Math.min(2048,Math.round(w/h*128));
  const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,c.width,128);
  g.font='bold 87px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
  g.fillText(text,c.width/2,68,c.width*.94);
  const texture=keep(new T.CanvasTexture(c));texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const m=keep(new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  const plane=new T.Mesh(keep(new T.PlaneGeometry(w,h)),m);plane.position.set(x,y,z+.011);
  plane.userData={...meta,confidence:'filler',source:'In-game lettering · '+rec.source,source_date:source.date};root.add(plane);
 }
 // Window surrounds and projecting sills cast modelled shadows even without SSAO.
 function window(x,y,w,h,depth,j,k){
  p(x,y,depth,w+.22,h+.22,.16,frame);
  pane(x,y,depth+.097,w,h,j,k);
  p(x,y,depth+.16,.055,h,.057,cement);
  p(x,y+.23*h,depth+.16,w,.062,.057,cement);
  p(x,y-.5*h-.13,depth+.11,w+.39,.106,.5,porcelain);
 }
 function palm(x,z,h,a,plant){
  plant(x,h/2,z,.21,h,.21,'#95735a',0,'post');
  for(let j=0;j<11;j++){
   const az=a+j*2.4,r=1.05-(j%4)*.12;
   for(let k=0;k<2;k++){
    const d=(.65+1.12*k)*r;
    plant(x+d*Math.sin(az),h+(k?.22:.28)+j*.065,z+d*Math.cos(az),.49,.17,1.63*r,greens[(j+k)%5],az,'leaf',0,k?.66:-.61);
   }
  }
 }
 function garden(){
  // Separate illustrative planting from the mapped wall study.
  const garden=new T.Group();
  const gardenMeta={...meta,source:'procedural courtyard',confidence:'filler',source_date:source.date};
  const art=kit(garden,disposables,gardenMeta),a=art.piece;
  garden.userData=gardenMeta;root.add(garden);
  const L=campus?16:10;
  a(0,.084,L/2,22,.158,L,'#c4b8a5');
  for(let i=0;i<16;i++)for(let j=0;j<10;j++){
   a((j-4.5)*.85,.168,(i+.5)*L/16,.831,.018,L/16-.024,
     ['#bc8164','#c4866b','#d49d7c','#b77b60','#d39979'][rnd(i,j)%5]);
  }
  for(const s of [-1,1]){
   a(s*4.37,.165,L/2,.16,.03,L,porcelain);
   a(s*8.14,.27,L*.6,4.25,.38,L*.58,'#ab9d84');
   a(s*8.14,.476,L*.6,4,.058,L*.56,'#5a5333');
   for(let i=0;i<26;i++){
    const x=s*(6.38+(i%3)*1.5),z=L*(.345+Math.floor(i/3)*.063);
    a(x,.65,z,1.63,.69+rnd(i,1)/260,1.25,greens[i%5],i*.3,'leaf');
    a(x,.94,z,.89,.31,.75,i%4?'#74a04d':'#b95766',i*.1,'leaf');
   }
   for(let j=0;j<2;j++)palm(s*(7.6+1.5*j),L*(.43+.33*j),4.5+1.9*j+.36*s,j+s,a);
   for(let j=0;j<4;j++){
    const x=s*5.2,z=L*(.34+j*.17);
    a(x,.34,z,.18,.68,.18,frame);
    a(x,.68,z,.17,.12,.17,'#ffe39d',0,'lit');
    a(x,.79,z,.205,.09,.205,frame);
   }
  }
  art.flush();
 }
 function lobby(width,depth,shade){
  p(0,1.97,.72,width,3.94,.17,night);
  for(let j=-4;j<4;j++){
   const w=width/8,x=(j+.5)*w;
   pane(x,1.83,.85,w-.11,3.14,j,2);
   p(x,2.84,.921,w,.07,.1,'#758887');
   if(Math.abs(x)<2)p(Math.sign(x)*.26,1.54,.97,.047,.84,.079,porcelain);
  }
  p(0,3.63,depth/2,width+.94,.24,depth,porcelain);
  p(0,3.89,depth/2,width+1.04,.33,depth+.14,shade);
  for(const s of [-1,1])for(const x of [width*.26,width*.46]){
   p(s*x,1.78,depth-.53,.46,3.56,.54,porcelain);
   p(s*x,.25,depth-.53,.54,.5,.62,frame);
  }
  for(let j=-2;j<=2;j++)p(j*2.15,3.49,depth-.87,.6,.06,.29,'#fff3cb',0,'lit');
 }
 const H=height;
 if(kind==='uem'){
  const aqua='#419cb4',deep='#20638a',cream='#f2eddd';
  p(0,H/2,.22,W,H,.47,cream);
  p(0,H+.21,.24,W,.47,.85,aqua);
  for(const s of [-1,1]){
   // Towers framing the verandahs. A continuous strip ties the long wings together.
   p(s*21,H/2,.86,13.8,H,1.1,porcelain);
   for(let j=0;j<4;j++)p(s*(14.7+4.22*j),H/2,1.62,.55,H+.52,.65,aqua);
   p(s*21,H+.28,1.08,14,.55,2.52,deep);
   for(let k=0;k<5;k++)for(let j=0;j<3;j++)window(s*(16.84+4.21*j),2.28+k*3.8,2.2,1.72,1.43,j,k);
   for(let j=0;j<12;j++){
    const x=s*(30.3+j*4.22);if(x>W/2-1.2||x<-W/2+1.2)continue;
    for(let k=0;k<5;k++)window(x,2.26+k*3.8,2.05,1.79,.53,j,k);
    if(j%3===1)p(x-1.79,H/2,.6,.37,H,.62,aqua);
   }
  }
  for(let k=0;k<4;k++){
   const y=4.12+k*3.82;
   p(0,y+1.91,.51,28.7,3.81,.1,'#837d70');
   p(0,y+1.22,.65,28.58,2.41,.14,'#b2ac9b');
   for(let j=-3;j<3;j++){
    const x=(j+.5)*4.65;
    window(x,y+1.48,2.49,2.36,.81,j,k);
    for(let l=0;l<8;l++)p(x-2.14+l*.59,y+.74,3.61,.038,1,.045,cement);
   }
   for(let j=-3;j<=3;j++)p(j*4.65,y+1.83,3.16,.46,3.9,.63,porcelain);
   p(0,y+.04,1.92,29.24,.34,3.69,cream);
   p(0,y+.26,3.63,29.38,.67,.38,aqua);
   for(const v of [.77,1.24])p(0,y+v,3.61,28.82,.069,.088,porcelain);
  }
  p(0,H-.26,1.96,29.5,.55,4.26,aqua);
  p(0,H-.58,2.67,29.2,.12,2.47,porcelain);
  lettering('UNIVERSITY OF ENGINEERING & MANAGEMENT',0,H+.32,4.18,29.2,1.23,'#133970');
  lettering('U E M',-21,H+1.56,1.35,8.4,2.4,porcelain,'#b32235');
  lobby(22,5.7,aqua);garden();
 }else if(kind==='tint'){
  const brick='#ad4a32',buff='#f2d799',terra='#cf7450';
  p(0,H/2,.27,W,H,.54,buff);
  for(let k=0;k<8;k++){
   const y=4+k*3.36;
   if(k<7)p(0,y,.69,W,1.14,.48,k<5?brick:terra);
   if(k<7)p(0,y+.59,.86,W,.085,.58,porcelain);
   for(let j=0;j<15;j++){
    const x=(j-7)*3.48;
    if(Math.abs(x)<7.8&&k===0)continue;
    window(x,2.44+k*3.36,2.01,1.41,.65,j,k);
   }
  }
  for(const x of [-26.3,-16,-5.43,5.43,16,26.3]){
   p(x,H/2,1.02,.46,H,.75,buff);
   p(x-.27,H/2,1.26,.1,H,.16,ochre);
  }
  // Projecting end stair, mullioned vertical glazing and rooftop cornices.
  const tx=20.94;
  p(tx,14.45,1.43,7.79,28.9,2.54,terra);
  p(tx,15.4,2.74,4.03,25.82,.24,night);
  for(let j=0;j<4;j++)for(let k=0;k<14;k++)pane(tx+(j-1.5)*.98,3.58+k*1.82,2.89,.929,1.74,j,k);
  for(const s of [-1,1])p(tx+s*2.25,14.4,2.97,.35,28.8,.45,buff);
  p(tx,29.14,1.48,8.17,.52,3.54,buff);
  p(-5,H+.31,.57,44,.56,1.38,porcelain);
  lobby(14,5.23,brick);
  lettering('TECHNO INTERNATIONAL NEW TOWN',0,4.11,5.38,15.64,1.12,porcelain,'#213356');
  garden();
 }else{
  const isShop=kind==='retail',featured=!!study;
  const n=Math.max(2,Math.min(Math.floor(W/3.35),featured?20:12));
  const pitch=W/n,ground=Math.min(4.23,H/F*1.21),rise=(H-ground)/Math.max(1,F-1);
  const wall=home?porcelain:kind==='education'?'#efd9ab':'#dad7c9';
  const spandrel=rose?'#314853':home?'#cdb994':office?'#2a4a59':'#566e73';
  p(0,H/2,.32,W,H,.65,wall);
  p(0,ground/2,.68,W,ground,.11,night);
  for(let j=0;j<n;j++){
   const x=(j+.5)*pitch-W/2;
   pane(x,ground*.51,.761,pitch-.23,ground*.81,j,0);
   p(x-pitch/2+.21,ground/2,.92,.38,ground,.61,wall);
   if(office||rose||j%4===0)p(x-pitch/2+.21,(H+ground)/2,.82,.38,H-ground,.68,wall);
  }
  for(let f=1;f<F;f++){
   const y=ground+(f-.5)*rise;
   const balcony=rose||home&&f%5!==0;
   p(0,y-rise/2+.2,.74,W,.4,.48,spandrel);
   for(let j=0;j<n;j++){
    const x=(j+.5)*pitch-W/2;
    if(home&&!rose&&j%4===1){
     window(x,y,pitch*.47,rise*.47,.73,j,f);continue;
    }
    pane(x,y,.73,pitch*(home&&!rose?.81:.93),rise*.77,j,f);
    if(featured||j%2===0)p(x,y,.82,.061,rise*.82,.094,frame);
    if(balcony&&(rose||j%4===2||j%4===3)){
     const y0=y-rise*.48;
     p(x,y0,1.15,pitch,.24,1.39,porcelain);
     p(x,y0+.55,1.74,pitch-.05,.76,.094,rose?'#567780':'#998e78',0,'glass');
     p(x,y0+1,1.74,pitch,.077,.083,porcelain);
     if(featured){
      for(const s of [-1,1])p(x+s*pitch*.456,y0+.49,1.77,.06,1,.079,frame);
      if(rnd(f,j)<31){
       post(x+.49,y0+.69,1.32,.39,.63,'#ae6548');
       p(x+.49,y0+1.24,1.32,.83,.9,.63,greens[j%5],.15,'leaf');
      }
     }
    }else if(office){
     p(x,y+.59,.85,pitch,.06,.11,'#aabdc1');
     if((f+j*3)%7===0)p(x+.3,y+.47,.835,pitch*.53,rise*.39,.08,'#85a2a8');
    }else if(home&&rnd(f,j)<33){
     p(x+.55,y-.82,.91,.92,.55,.46,cement);
     p(x+.65,y-.82,1.16,.4,.07,.4,frame,0,'post',0,Math.PI/2);
    }
   }
  }
  p(0,H+.3,.5,W+.15,.64,1.38,wall);
  if(featured){
   for(const s of [-1,1]){
    const x=s*W*.35;
    if(office){
     for(let q=0;q<4;q++)p(x+.48*q,H/2+.95,1.28,.16,H+1.9,1.36,ochre);
    }else{
     p(x,H/2,1.32,3.6,H+2,1.57,wall);
     for(let f=1;f<F;f++)pane(x,ground+(f-.5)*rise,2.13,.67,rise*.48,9,f);
    }
   }
   lobby(12,5.3,spandrel);
   lettering(rec.title.toUpperCase(),0,4.07,5.43,12.7,1.07,frame);
   garden();
  }else if(rec.title&&W>=9){
   lettering(rec.title.toUpperCase(),0,ground-.34,1.43,Math.min(W-1,12),.89,frame);
  }else if(isShop)p(0,ground-.52,1.23,W,.33,1.88,ochre);
 }
 flush();
 root.traverse(m=>{
  if(m.userData.primitive!=='lit')return;
  const warm=keep(new T.MeshStandardMaterial({roughness:.34,emissive:'#ffbc69',emissiveIntensity:0}));
  m.material=warm;m.onBeforeRender=()=>{warm.emissiveIntensity=(scene.userData.lightLevel||0)*1.64};
 });
 return root;
}

// Street LOD, independent of the far building shell. Keep mobile GPU load
// bounded and don't reallocate buffers while walking inside the same cell.
export function streetLOD(parent,scene,coarse){
 const near=new T.Group();near.name='Street studies';parent.add(near);
 const active=new Map(),cap=coarse?6:13;
 let lastX=Infinity,lastZ=Infinity;
 function remove(i,item){
  near.remove(item.root);item.root.traverse(m=>{if(m.isInstancedMesh)m.dispose()});
  for(const d of item.resources)d.dispose();
  active.delete(i);
 }
 function update(pos,blocks,enabled=true){
  near.visible=enabled;
  if(!enabled){for(const [i,item] of active)remove(i,item);lastX=Infinity;return}
  if(Math.hypot(lastX-pos.x,lastZ-pos.z)<7)return;
  lastX=pos.x;lastZ=pos.z;
  const range=coarse?115:165;
  const rank=[];
  for(const b of blocks){
   const d=Math.hypot(pos.x-b.x,pos.z-b.z)-Math.min(75,Math.max(b.w,b.d)/2);
   if(d<range)rank.push([b,d-(studies[b.evidence.style]?85:0)]);
  }
  const want=new Set(rank.sort((a,b)=>a[1]-b[1]).slice(0,cap).map(r=>r[0]));
  for(const [i,item] of active)if(!want.has(item.b))remove(i,item);
  for(const b of want)if(!active.has(b.idx)){
   const resources=[],root=buildElevation(near,resources,b,scene);
   if(root)active.set(b.idx,{b,resources,root});
  }
 }
 return {update,near};
}
