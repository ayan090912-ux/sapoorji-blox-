// Each entry is pinned to a real game outline, not to a campus centroid.
// The elevation, height and chosen viewpoint are a study, not a measured entrance.
import * as T from 'three';
import {kit} from './district.js';
import {walls} from './architecture.js';
export const campuses=[
 {key:'nts',idx:28317,footprint:'Overture Buildings:48bf08bf-8a83-4c99-89e4-a9f319b3d888',site:515064892,
  name:'Newtown School · screen',label:'Newtown School',sub:'Patterned screen',floors:7,height:24.8,back:31,side:0,bearing:.45,
  ref:'https://www.archdaily.com/769463/the-newtown-school-abin-design-studio'},
 {key:'dps',idx:20672,footprint:'OSM:r5341865',site:514006645,
  name:'DPS Newtown · rotunda',label:'DPS rotunda',sub:'Curved glazing',floors:4,height:15.7,back:24,side:1.5,
  ref:'https://school.careers360.com/schools/delhi-public-school-newtown-kolkata'},
 {key:'aliah',idx:16973,footprint:'OSM:w892866489',site:511546893,
  name:'Aliah · arch court',label:'Aliah University',sub:'Arch court',floors:9,height:33.5,back:43,side:4,bearing:.21,
  ref:'https://findmycollege.com/colleges/aliah-university-kolkata-55246/gallery'}
];
const byIndex=new Map(campuses.map(d=>[d.idx,d]));
export function campusModel(b){
 const d=byIndex.get(b.idx);
 if(!d||b.campus!==d.site||b.heroCovered||!b.poly)return;
 const id=b.source||b.evidence?.source||b.street?.source;
 if(id!==d.footprint)return;
 // Fit a tangent to the shoulder of the rounded DPS corner.
 if(d.key==='dps'){
  const p=b.poly,j=p.findIndex((v,i)=>i%2===0&&b.x+v/2===-3225&&b.z+p[i+1]/2===282.5);
  if(j<2||j+3>=p.length)return;
  return {...d,x:b.x+p[j]/2,z:b.z+p[j+1]/2,yaw:Math.atan2(p[j+3]-p[j-1],p[j-2]-p[j+2]),width:21};
 }
 const w=walls(b).find(w=>Math.cos(w.yaw-d.bearing)>.99);
 return w&&{...d,...w};
}
export function walkView(b){
 const m=b.model;
 const dx=m.back*Math.sin(m.yaw)+m.side*Math.cos(m.yaw);
 const dz=m.back*Math.cos(m.yaw)-m.side*Math.sin(m.yaw);
 return {x:m.x+dx,z:m.z+dz,name:m.name,yaw:Math.atan2(dx,dz),kind:'place',isHero:true,showcase:true,outline:b,
   description:m.sub+' · Photo-estimated exterior, wing unconfirmed · '+m.footprint};
}
const chalk='#f6f1df',shade='#233844',ivory='#e5dcc5',concrete='#aea99b',steel='#455663';
const panes=['#314558','#263f53','#496576','#375368','#38525d','#526e82'];
export function drawCampus(parent,dispose,b,scene){
 const m=b.model;
 const root=new T.Group();
 root.name='Campus · '+m.key;root.position.set(m.x,0,m.z);root.rotation.y=m.yaw;parent.add(root);
 const meta={footprint:m.footprint,source:m.ref,confidence:'photo-estimated',source_date:'unknown',reference_accessed:'2026-12-27',placement:'assumed'};
 root.userData=meta;
 const filler={...meta,source:'Procedural court',confidence:'filler',source_date:'2026-12-27'};
 const {piece:p,keep,flush}=kit(root,dispose,meta),yard=kit(root,dispose,filler);
 const W=m.width,H=m.height;
 function panel(x,y,z,w,h,f,j,ry=0){
  const v=Math.abs(37*f+11*j+f*j*7+31);
  p(x,y,z,w,h,.092,panes[v%6],ry,v%13<4?'lit':'glass');
 }
 function line(x,y,u,v,z,width,depth,col){
  p((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y)+.041,width,depth,col,0,'box',Math.atan2(v-y,u-x));
 }
 function sign(title,x,y,z,w,h,bg,fg,ry=0){
  p(x,y,z,w,h,.124,bg,ry);
  if(typeof document==='undefined')return;
  const c=document.createElement('canvas');
  c.width=Math.min(2048,Math.ceil(128*w/h));c.height=128;
  const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  g.font='bold 90px sans-serif';g.fillText(title,c.width*.5,67,c.width*.95);
  const tex=keep(new T.CanvasTexture(c));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const board=new T.Mesh(keep(new T.PlaneGeometry(w,h)),keep(new T.MeshBasicMaterial({map:tex,toneMapped:false})));
  board.userData={...filler,source:'Illustrative school lettering'};
  board.position.set(x+.08*Math.sin(ry),y,z+.08*Math.cos(ry));board.rotation.y=ry;root.add(board);
 }
 function court(length,width){
  const q=yard.piece;
  q(0,.074,length/2,width,.14,length,'#c6bbac');
  for(let i=0;i<length;i++)for(let j=-4;j<4;j++)
   q((j+.5)*1.04,.164,i+.5,1.02,.028,.985,['#b6785c','#c69473','#b48167','#cc987b'][(i*5+j*j)%4]);
  for(const side of [-1,1]){
   q(side*4.3,.16,length/2,.24,.055,length,chalk);
   for(let t=0;t<2;t++){
    const x=side*(width/2-2),z=length*(.29+t*.44);
    q(x,.36,z,3.6,.49,length*.32,'#977864');
    q(x,.626,z,3.69,.12,length*.32+.13,'#e3d2b8');
    for(let j=0;j<9;j++){
     const u=x+(j%3-1)*1.04,v=z+(Math.floor(j/3)-1)*length*.104;
     q(u,.89,v,1.6,1.01,length*.16,['#538044','#809746','#427046'][(j+t)%3],j,'leaf');
     q(u,1.27,v,.85,.28,.91,j%3===1?'#e6ac58':'#c54d68',j,'leaf');
    }
    q(x,2.56,z,.24,4.7,.24,'#69513b',0,'post');
    for(let i=0;i<8;i++){
     const a=i*2.4;
     q(x+1.06*Math.cos(a),4.34+.92*Math.cos(i*5.6),z+1.16*Math.sin(a),2.62,2.3,2.5,
       ['#47723b','#608639','#496a2e','#88a54d'][i%4],a,'leaf');
    }
   }
   for(let j=0;j<4;j++){
    const x=side*4.94,z=length*(.27+j*.197);
    q(x,.49,z,.17,.88,.17,shade,0,'post');
    q(x,.88,z,.176,.19,.176,'#fff1cf',0,'lit');
    q(x,1,z,.21,.068,.21,shade,0,'post');
   }
  }
 }
 function newtown(){
  // A new modular lattice inspired by the white educational screen.
  const columns=13,rows=6,dx=W/columns,dy=(H-3.86)/rows;
  p(0,H/2,.25,W,H,.54,'#394552');
  for(let i=0;i<columns;i++){
   const x=-W/2+(i+.5)*dx;
   panel(x,1.94,.61,dx-.22,3.52,i,0);
   p(x-dx/2,1.9,.79,.32,3.8,.67,ivory);
   p(x-dx/2,H/2+1.96,1.37,.16,H-3.8,.29,chalk);
   for(let k=0;k<rows;k++){
    const y=3.86+(k+.5)*dy;
    panel(x,y,.69,dx-.09,dy-.15,k,i);
    p(x,y,.79,.065,dy,.09,steel);
    p(x,y-dy*.27,.76,dx-.3,.098,.12,['#af6050','#c19940','#548e8e','#556e89'][(i+k)%4]);
    const r=1.18;
    const beam=(u,v,a,b,t=.226)=>line(x+u,y+v,x+a,y+b,1.42,t,.32,chalk);
    const motif=(i*3+k*7+k*i)%7;
    if(motif===0||motif===4){
     const n=motif===0?12:6;
     for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,c=(j+1)*Math.PI*2/n;
      beam(r*Math.cos(a),r*Math.sin(a),r*Math.cos(c),r*Math.sin(c),.28);
     }
     beam(0,1.14,0,dy/2);beam(0,-1.14,0,-dy/2);
    }else if(motif===1){
     beam(-1.48,-1,0,1.6);beam(1.48,-1,0,1.6);beam(-1.45,-1,1.45,-1);beam(.57,-1,1.41,-1.68);
    }else if(motif===2){
     for(const side of [-1,1]){beam(0,0,side*1.62,1.6,.34);beam(0,0,side*1.62,-1.6,.34)}
     beam(-1.52,0,1.52,0);
    }else if(motif===3){
     for(const s of [-1,1]){beam(s*1.3,-1.71,s*1.3,1.71,.29);beam(s*1.3,1.38,0,-.22,.29)}
    }else if(motif===5){
     beam(-1.63,1.53,.04,-1.66,.33);beam(.04,-1.66,1.67,1.53,.33);beam(-1.1,.2,1.1,.2);
    }else{
     for(const s of [-1,1]){beam(0,1.67,s*1.65,0,.32);beam(0,-1.67,s*1.65,0,.32)}
    }
   }
  }
  for(let k=0;k<=rows;k++){
   const y=3.86+k*dy;
   p(0,y,.74,W,.2,1.38,steel);
   p(0,y,1.4,W,.19,.36,chalk);
  }
  p(W/2,H/2+1.96,1.37,.17,H-3.8,.31,chalk);
  p(0,3.64,1.21,W,.37,2.43,ivory);
  p(0,3.38,2.13,13.8,.22,4.25,chalk);
  sign('THE NEWTOWN SCHOOL',0,3.61,4.26,13.6,.92,shade,chalk);
  // No apron over the road beside this narrow plot.
  for(let j=-2;j<=2;j++)p(j*2.15,3.23,3.66,.47,.06,.3,'#fff3d4',0,'lit');
 }
 function dps(){
  // A series of shallow tangential bays follows the corner, not the full bbox.
  const n=20,r=18.6,da=1.27/n;
  function arc(a,y,off,h,d,color){
   const rr=r+off;
   p(rr*Math.sin(a),y,rr*Math.cos(a)-r+1.46,rr*da+.055,h,d,color,a);
  }
  for(let i=0;i<n;i++){
   const a=(i-(n-1)/2)*da;
   arc(a,H/2,-.5,H,1.13,'#e3caac');
   for(let k=0;k<3;k++){
    const y=2.04+4.3*k;
    arc(a,y,.098,3.74,.17,shade);
    const glassR=r+.22;
    panel(glassR*Math.sin(a),y,glassR*Math.cos(a)-r+1.46,1.105,3.53,k,i,a);
    for(const h of [y+1.36,y-.94])arc(a,h,.281,.052,.09,steel);
    arc(a,y+2.17,.226,.59,.52,'#f2dbc0');
   }
   arc(a,14.39,.2,2.57,.6,'#edd4af');
   arc(a,H,.23,.18,.96,chalk);
  }
  const words=['DELHI','PUBLIC','SCHOOL','NEWTOWN'];
  for(let j=0;j<4;j++){
   const a=(j-1.5)*.28;
   sign(words[j],19.27*Math.sin(a),14.44,19.27*Math.cos(a)-r+1.46,5.37,1.14,'#edd4af','#27323c',a);
  }
  // Wrap the remaining longer polygon sides with recessed cream classroom bays.
  const c=Math.cos(m.yaw),s=Math.sin(m.yaw);
  for(const edge of walls(b).filter(q=>q.width>22)){
   const {width:w}=edge,angle=edge.yaw-m.yaw;
   const u=edge.x-m.x,v=edge.z-m.z,cx=u*c-v*s,cz=u*s+v*c;
   function put(x,y,z,width,height,d,col,geo='box'){
    p(cx+x*Math.cos(angle)+z*Math.sin(angle),y,cz-x*Math.sin(angle)+z*Math.cos(angle),width,height,d,col,angle,geo);
   }
   put(0,H/2,.14,w,H,.38,'#f0d6b9');
   const count=Math.floor(w/4.1),bay=w/count;
   for(let j=0;j<count;j++){
    const x=-w/2+bay*(j+.5);
    for(let k=0;k<4;k++){
     const y=2.14+3.9*k;
     put(x,y,.38,bay*.72,2.17,.12,shade);
     put(x,y,.5,bay*.65,2.01,.09,panes[(k+j)%6],(k*13+j*7)%10<2?'lit':'glass');
     put(x,y,.61,.098,2.14,.11,concrete);
     put(x,y-1.15,.62,bay*.81,.14,.81,chalk);
    }
   }
   put(0,H+.22,.33,w,.42,1.3,chalk);
  }
  court(17,21);
 }
 function aliah(){
  const blue='#abc5db',rim='#657da1',wall='#dae2ea';
  p(0,H/2,.25,W,H,.54,wall);
  // Long vertical reveals and deeply shaded windows on each wing.
  for(const s of [-1,1]){
   for(let j=0;j<6;j++){
    const x=s*(14.18+4.27*j);
    p(x,17,.59,3.52,32,.47,blue);
    for(let k=0;k<9;k++){
     const y=2.19+3.65*k;
     p(x,y,.89,2.97,2.53,.22,shade);
     panel(x,y,1.06,2.7,2.26,j,k);
     p(x,y,1.18,.084,2.38,.12,'#c6d4d9');
     p(x,y+.47,1.15,2.75,.077,.1,steel);
     p(x,y-1.39,1.2,3.04,.29,.81,rim);
     p(x,y+1.41,1.25,3.19,.17,1.32,chalk);
    }
    p(x+s*1.86,H/2,1.26,.42,H,1.19,wall);
   }
   p(s*10.37,16.5,1.63,3.58,33,3.43,wall);
   p(s*9.99,17,3.39,2.44,32,.37,'#273e58');
   for(let k=0;k<14;k++)p(s*9.99,2.18+k*2.2,3.61,2.42,.08,.14,rim);
   p(s*12.37,14,1.9,.71,28,1.97,rim);
  }
  p(0,17.22,1.57,17,34.44,2.59,wall);
  for(let j=-2;j<=2;j++){
   for(let k=0;k<5;k++)panel(j*2.12,20.24+2.5*k,2.91,2.01,2.43,j,k);
   p(j*2.12,25.3,3.04,.12,12.6,.2,steel);
  }
  p(0,34.47,1.81,17.4,.47,3.88,chalk);
  // Three tall pointed portals in front of the sunken glass doors.
  p(0,7.99,3.46,21.44,15.98,1.2,wall);
  for(const x of [-6.5,0,6.5]){
   p(x,4.2,4.14,4.85,7.89,.18,shade);
   for(let j=-2;j<=2;j++){
    panel(x+j*.916,4.26,4.32,.84,7.68,j,1);
    p(x+j*.916,3.83,4.44,.94,.11,.16,rim);
   }
   for(let j=0;j<13;j++){
    const f=(j+.5)/13;
    p(x,8.09+2.71*f,4.2,4.85*(1-f**1.7),.24,.17,shade);
   }
   for(const s of [-1,1]){
    p(x+s*2.54,4.15,4.44,.24,8.24,.51,chalk);
    for(let i=0;i<8;i++){
     const a=i/8,h=(i+1)/8;
     line(x+s*2.54*(1-a**1.7),8.15+2.74*a,x+s*2.54*(1-h**1.7),8.15+2.74*h,4.43,.24,.56,chalk);
    }
   }
   p(x,13.03,4.17,4.77,2.66,.18,shade);
   for(let k=-1;k<=1;k++)panel(x+k*1.47,13.04,4.31,1.41,2.45,k,3);
  }
  p(0,16.26,3.7,22,.46,2.46,rim);
  sign('ALIAH UNIVERSITY',0,17.27,4.34,18.64,1.61,wall,'#233756');
  for(let i=0;i<4;i++)yard.piece(0,.163+i*.128,5.65-i*.21,21.1,.22,3.58-i*.42,concrete);
  court(23,30);
 }
 if(m.key==='nts')newtown();else if(m.key==='aliah')aliah();else dps();
 flush();yard.flush();
 for(const child of root.children)if(child.userData.primitive==='lit'){
  const mat=keep(new T.MeshStandardMaterial({roughness:.21,emissive:'#ffca86',emissiveIntensity:0}));
  child.material=mat;child.onBeforeRender=()=>{mat.emissiveIntensity=(scene.userData.lightLevel||0)*1.47};
 }
 return root;
}
