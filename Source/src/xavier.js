import * as T from 'three';
import {kit} from './district.js';

// A provisional facade match inside OSM way 511546889. Swap the UID and edge
// here when an entrance photograph with a confirmed viewpoint is available.
export const wing='cf345215-8c6f-4a29-b460-d947b9a4774f';
export const campusName="St. Xavier's University";
const evidence={confidence:'photo-estimated',source:'https://sxuk.edu.in/academic_block',source_date:null,
  reference_accessed:'2026-12-27',footprint:wing,orientation:'assumed',placement:'assumed'};
export function front(b){
 const [x1,z1,x2,z2]=b[4].slice(10,14).map(v=>v/2);
 return {x:b[2]+(x1+x2)/2,z:b[3]+(z1+z2)/2,yaw:Math.atan2(z1-z2,x2-x1)};
}
export function viewpoint(b){
 const {x,z,yaw}=front(b);
 return {x:x+Math.sin(yaw)*27,z:z+Math.cos(yaw)*27,yaw,showcase:true};
}

// All shapes and artwork generated locally. No pixels or logos from the photos.
export function facade(parent,disposables,record,scene){
 const root=new T.Group(),pose=front(record);
 root.position.set(pose.x,0,pose.z);root.rotation.y=pose.yaw;root.name='SXUK · study';
 root.userData={...evidence};parent.add(root);
 const {piece:p,keep,flush}=kit(root,disposables,evidence);
 const ivory='#eee6cd',cream='#fff8e0',shadow='#918a72',olive='#727550',ink='#252e31',frame='#444945';
 const box=(x,y,z,w,h,d,c)=>p(x,y,z,w,h,d,c);
 const pane=(x,y,z,w,h,c)=>p(x,y,z,w,h,.095,c,0,'glass');
 function sign(title,x,y,z,w,h,bg,fg){
  if(typeof document==="undefined")return;
  const c=document.createElement('canvas');c.width=1536;c.height=128;
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  g.fillStyle=fg;g.font='bold 91px serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(title,768,67,1490);
  const t=keep(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const mat=keep(new T.MeshBasicMaterial({map:t,toneMapped:false}));
  const mesh=new T.Mesh(keep(new T.PlaneGeometry(w,h)),mat);
  mesh.position.set(x,y,z);mesh.userData={...evidence};root.add(mesh);
 }
 // A continuous backing hides the generic glazing on this elevation only.
 box(0,12.67,.26,63.9,25.35,.49,ivory);
 box(0,25.3,.5,64,.24,.82,cream);
 for(const side of [-1,1]){
  const s=side;
  box(s*19,1.84,.58,25.9,3.68,.26,ink);
  for(let j=0;j<=7;j++)box(s*(6.8+j*3.5),1.98,.86,.47,3.96,.92,ivory);
  for(let level=0;level<6;level++){
   const y=5.74+3.5*level;
   // Dark horizontal strips, reveals and reflections vary by bay.
   box(s*19.66,y,.55,23.9,1.97,.16,shadow);
   for(let j=0;j<15;j++){
    const x=s*(8.54+j*1.59);
    pane(x,y,.72,1.52,1.73,['#34474b','#27363a','#475955','#263844'][(level*3+j*5+(s+1))%4]);
    box(x,y+.37,.8,1.58,.075,.095,frame);
    if((level*7+j*5)%13===1)box(x,y+.42,.81,1.45,.78,.05,'#c4bca4');
   }
   box(s*19.66,y-1.12,.83,24.2,.14,.96,shadow);
   box(s*19.66,y+1.11,.93,24.2,.19,1.09,cream);
   box(s*19.66,y-1.47,.94,24.3,.51,.29,level%2?'#b8b19f':'#c1bba8');
  }
  for(const v of [7.4,11.4,19.8,24.5,31.5]){
   box(s*v,14.4,.98,1.12,21.4,1.04,ivory);
  }
  // Stair towers with recessed slots and a higher cap on the right wing.
  const tx=s*(s>0?16.35:24.85),h=s>0?27.6:26.3;
  box(tx,h/2,.91,5.57,h,1.59,cream);
  box(tx,13.5,1.78,1.4,22.9,.19,ink);
  for(let f=0;f<7;f++){
   box(tx,3.65+3.22*f,1.93,1.42,.35,.36,shadow);
   pane(tx,5.16+3.22*f,1.94,1.25,2.45,'#394745');
  }
  box(tx-.91,h/2,1.94,.43,h,.83,ivory);
  box(tx+.91,h/2,1.94,.43,h,.83,ivory);
  box(tx,h+.09,1.06,5.81,.21,2.02,ivory);
  const ji=s*5.62;
  box(ji,13.79,1.66,3.8,27.58,3.04,cream);
  for(let f=0;f<6;f++){
   const y=5.6+3.5*f;
   pane(ji-.45*s,y,3.21,.89,1.62,ink);
   box(ji-.45*s,y-.82,3.33,1.12,.11,.43,shadow);
  }
 }
 box(0,14.25,1.35,8.24,20.6,1.79,ink);
 for(let i=0;i<6;i++){
  const y=5.65+i*3.5;
  for(let j=-3;j<=3;j++)pane(j*1.06,y+.5,2.28,1,2.45,(j+i)%3?'#3d4a48':'#283634');
  box(0,y-.6,2.92,7.54,1.57,1.29,olive);
  box(0,y+.21,2.92,7.55,.07,1.4,'#989870');
  box(0,y-1.4,2.89,7.57,.07,1.31,'#565938');
 }
 // Rhombus-patterned stone, a recessed pair of timber doors, granite treads.
 box(0,2.29,1.52,12.37,4.58,2.1,'#bca184');
 for(let i=-13;i<=13;i++)for(let j=0;j<9;j++){
  if(Math.abs(i)<6&&j<7)continue;
  p(i*.44,.62+j*.44,2.59,.303,.303,.055,['#d2bba1','#eadbc1','#aa8b71'][Math.abs(i+2*j)%3],0,'box',Math.PI/4);
 }
 for(const s of [-1,1]){
  box(s*1.23,1.89,2.64,2.37,3,.12,'#533927');
  for(const j of [-1,1]){
   const x=s*1.23+j*.54;
   box(x,1.89,2.73,1.02,2.82,.12,'#995731');
   pane(x,2.15,2.8,.79,1.88,'#344343');
   box(x, .84,2.81,.81,.42,.06,'#774427');
   box(x-j*.37,1.62,2.85,.045,.47,.08,'#e7c484');
  }
 }
 for(let i=0;i<3;i++)box(0,.10+.14*i,3.53,11.5-i*.6,.17,3.5-.62*i,i===2?'#aea9a3':'#8f8a85');
 for(const x of [-5.37,-3.94,3.94,5.37]){
  p(x,2.32,5.19,.42,4.47,.42,'#c3957f',0,'post');
  p(x,.26,5.19,.58,.35,.58,'#785d54',0,'post');
  p(x,4.49,5.19,.55,.18,.55,ivory,0,'post');
 }
 box(0,4.66,4.54,10.54,.4,4.99,olive);
 for(const s of [-1,1])p(s*5.27,4.66,4.54,3.94,.4,4.99,olive,0,'post');
 box(0,4.68,7.03,10.62,.63,.17,ink);
 sign('Lakshmi and Usha Mittal Foundation Building',0,4.68,7.121,10.51,.59,ink,'#fffaed');
 sign("ST. XAVIER’S UNIVERSITY, KOLKATA",0,25.05,2.62,7.24,.68,cream,ink);
 const lights=keep(new T.MeshStandardMaterial({color:0xffe7b6,emissive:0xffc978}));
 const bulb=keep(new T.CylinderGeometry(.14,.14,.06,12));
 for(let i=-2;i<=2;i++){
  const light=new T.Mesh(bulb,lights);light.position.set(i*1.7,4.44,5.58);
  light.userData={...evidence,confidence:'filler'};light.onBeforeRender=()=>{lights.emissiveIntensity=(scene.userData.lightLevel||0)*2.6};
  root.add(light);
 }
 // Fence and the walk to the public pavement are artwork, not mapped gates.
 for(let i=-2;i<=2;i++)for(let j=0;j<7;j++){
  box(i*1.24,.067,13+j*1.05,1.225,.108,1.04,(i+j)%3?'#c8bda8':'#bcaf98');
 }
 for(const s of [-1,1]){
  for(let k=0;k<=7;k++){
   const x=s*(4.45+k*3.65);
   box(x,.97,11.81,.46,1.89,.46,'#c8b691');
   box(x,1.98,11.81,.64,.16,.64,cream);
   if(k===7)continue;
   box(x+s*1.83,.21,11.81,3.65,.4,.35,'#978d75');
   for(let i=1;i<=13;i++)box(x+s*(i*.261),1.1,11.81,.045,1.53,.055,ink);
   for(let y of [.61,1.54])box(x+s*1.825,y,11.81,3.65,.068,.09,ink);
  }
 }
 // Stone forecourt and an open sightline between paired palms.
 for(let i=-6;i<=6;i++)for(let j=0;j<7;j++)box(i*1.24,.069,5.65+j*1.05,1.225,.105,1.04,(i+2*j)%3?'#c8bda8':'#bcaf98');
 for(const side of [-1,1]){
  for(let j=0;j<3;j++){
   const x=side*(9.69+j*8.08),z=6.44+j%2*.66,h=5.38+Math.cos(x)*.94;
   p(x,h/2,z,.27,h,.27,'#937c5c',0,'post');
   for(let i=0;i<11;i++){
    const a=i*2.4+x,reach=1.79+.34*Math.sin(i*1.47);
    // Jointed arching fronds cast narrow dappled shadows.
    for(let k=0;k<4;k++){
     const r=(k+.5)*reach/4,ang=.64-k*.44;
     p(x+r*Math.sin(a),h+.56*Math.sin((k+.5)*.86)+i%3*.16,z+r*Math.cos(a),.46-k*.07,.11,reach*.47,['#456736','#688147','#385a3d'][i%3],a,'leaf',0,-ang);
    }
   }
  }
  box(side*19,.21,8.33,21.21,.33,.94,'#877464');
  for(let i=0;i<44;i++){
   const x=side*(8.76+.478*i);
   p(x,.56,8.32,.83,.7+.12*Math.cos(x),.88,i%2?'#60763a':'#81924b',x,'leaf');
   if(i%4===1)p(x,.89,8.39,.22,.18,.22,'#d96a3a',x,'leaf');
  }
 }
 flush();
 return root;
}
