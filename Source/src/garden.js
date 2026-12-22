import {buildings,minor,roads,footways,walk,lake} from './layout.js';

// Positions follow the existing plan, with landscaping authored from resident
// descriptions. Keep these editable independently of the apartment footprints.
export const garden = {
  axis:711, deck:[576.5,616.5], width:5.4,
  paths:[[545.3,576.5],[616.5,628.5]],
  lanterns:[552.5,560.5,568.5,575.8,615.4,624],
  railLanterns:[583,590,603,611],
  benches:[556.5,565,573],
  trees:[ // offset from centre, depth, size, species
    [-6.1,552,1.06,0],[6.4,552.8,.97,1],[-6.3,560.5,.95,1],[6.4,560,1.16,2],
    [-6,569,1.04,2],[6,569,.92,1],[-6.3,576,1.12,1],[7.7,576.2,.94,0],
    [-13,554,1.25,2],[14,554,1.04,1],[-12,565,1.25,0],[11.7,565,1.4,0],
    [-14.5,574,1.14,1],[14.6,573.3,1.2,2],[-18,579,.78,2],[18,578.7,.86,0],
    [-6.6,595.5,.94,1],[6.3,597.5,1,2],[-6.3,613,.94,2],[6.3,612,1.02,0],
    [-14,613.6,.96,1],[15.7,613.3,.98,1],[-8,632,1,1],[8,632,1,2]
  ]
};
const dist=(a,b,x,z)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
const nearLine=(path,x,z,r)=>path.some((b,i)=>i&&dist(path[i-1],b,x,z)<r);
export function atBuilding(x,z,margin=.8){
 return buildings.some(b=>{
   let dx=x-b.x,dz=z-b.z;
   if(Math.abs(dx)>b.w+b.d+margin||Math.abs(dz)>b.w+b.d+margin)return false;
   const c=Math.cos(b.a),s=Math.sin(b.a);
   return Math.abs(dx*c+dz*s)<b.w/2+margin&&Math.abs(dz*c-dx*s)<b.d/2+margin+1.75;
 });
}
export function atApproach(x,z,r=0){
 return buildings.some(b=>{
  if(!b.cluster||Math.abs(x-b.x)>34+r||Math.abs(z-b.z)>34+r)return false;
  const c=Math.cos(b.a),s=Math.sin(b.a),u=(x-b.x)*c+(z-b.z)*s,v=(z-b.z)*c-(x-b.x)*s;
  return Math.abs(u)<3.5+r&&Math.abs(Math.abs(v)-b.d/2-6.25)<6.2+r
 })
}
export function isWater(x,z){return lake.some(([a,b])=>((x-a)/27)**2+((z-b)/12)**2<1)}
export function streets(install,occupied){
 function follow(path,spacing,offset,sides,style){
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
   const n=Math.max(1,Math.round(len/spacing));
   for(let j=0;j<n;j++)for(let side of sides){
    const f=(j+(side>0?.3:.73))/n,u=x+dx*f-dz/len*side*offset,v=z+dz*f+dx/len*side*offset;
    if(atApproach(u,v,.45)||atBuilding(u,v)||isWater(u,v)||occupied(u,v)||roads.some((r,k)=>nearLine(r,u,v,k===0?20:4.35)))continue;
    if(minor.some(r=>nearLine(r,u,v,3.1))||footways.some(r=>nearLine(r,u,v,3.06)))continue;
    if(path===footways[1]&&u>529&&u<865)continue;
    install(u,v,style,Math.atan2(dz,dx)-side*Math.PI/2);
   }
  }
 }
 roads.forEach((r,i)=>follow(r,i?24:26,i?5.25:23,[-1,1],'road'));
 follow(footways[0],15,4.15,[-1,1],'garden');
 follow(footways[1],13,4.2,[1,-1],'garden');
 for(const r of [walk.slice(0,2),walk.slice(2)])follow(r,19,4.23,[-1,1],'road');
}

export function landscape({box,ball,cyl,part,bench,points,install,tree,shadow,rand,block}){
 const {axis:X,width,paths,deck}=garden;
 // Warm running bond pavers with contrasting borders, bands and stone edges.
 // Individual tops are instanced. The mortar bed remains visible at distance.
 const clay=['#bd6146','#ca7153','#d4805d','#b65a43','#c86b4f'];
 function paving(x,z,n,width,across=false){
  const a=across?Math.PI/2:0;
  const tile=(u,y,v,w,h,d,col)=>box(x+(across?v:u),y,z+(across?-u:v),w,h,d,col,a);
  const len=n*.4;
  tile(0,.112,len/2,width,.04,len,'#985a4a');
  const half=width/2-.37;
  for(const s of [-1,1]){
   tile(s*(half+.29),.146,len/2,.15,.085,len,'#f5dfba');
   tile(s*(half+.04),.14,len/2,.085,.04,len,'#673f33');
  }
  for(let i=0;i<n;i++){
   const v=(i+.5)*.4;
   for(const s of [-1,1])tile(s*(half+.147),.142,v,.205,.04,.385,i%5?'#d99a69':'#f8dca5');
   const span=half*2/6;
   for(let j=0;j<6+(i%2);j++){
    const left=Math.max(-half,-half+(j-(i%2)*.5)*span),right=Math.min(half,-half+(j+1-(i%2)*.5)*span);
    const cream=i%20===0||i%20===18||(i%20===19&&j%2===0);
    tile((left+right)*.5,.14,v,right-left-.022,.024,.377,cream?'#f3c98e':clay[Math.floor(rand()*clay.length)]);
   }
  }
 }
 for(const [start,end] of paths)paving(X,start,Math.ceil((end-start)/.4),width);
 // Two lateral garden branches, joining the existing garden loop & waterside path.
 for(const [z,x,n] of [[548.1,687.7,51],[548.1,713.6,48],[625.2,695.6,31],[625.2,713.6,31]])paving(x,z,n,5,true);
 // Footbridge stays timber; do not run the lawn/path through the water.
 for(let z=deck[0]+.5;z<deck[1];z++){
   box(X,.218,z,5.1,.15,.975,z%3?'#b56b40':'#c88252');
   for(const s of [-1,1]){
    if(z>=582&&z<=615&&z%2===0)box(X+s*2.42,.83,z,.17,1.36,.17,'#6e4432');
    if(z>=582&&z<=615&&z%4===0)box(X+s*2.42,1.54,z,.28,.12,.28,'#edbd79');
   }
 }
 for(const s of [-1,1]){
  for(const h of [.58,.99,1.4])box(X+s*2.42,h,598.5,.15,.12,34,h>1?'#edb87d':'#84452c');
  for(const z of garden.lanterns)install(X+s*3.15,z,'garden');
  for(const z of garden.railLanterns)install(X+s*2.42,z,'bridge');
  for(const z of garden.benches){
   const x=X+s*4;
   box(x,.08,z,2.74,.105,3.72,'#dcc39e');
   bench(x,z,-s*Math.PI/2);
   points.push({x,z,type:'bench',angle:-s*Math.PI/2,name:'Garden bench',description:'Take a break by the garden walk.'});
  }
 }
 function flowers(x,z,length){
  const count=Math.round(length/.64),h=length/count;
  box(x,.16,z,1.04,.29,length,'#d7bb92');
  box(x,.32,z,.93,.07,length-.12,'#604639');
  for(let j=0;j<count;j++){
   const v=z+(j+.5-count/2)*h;
   ball(x,.57,v,1.1,.78+rand()*.18,h*1.6,j%3?'#4e873f':'#78a437');
   for(const s of [-1,1]){
    const u=x+s*(.13+rand()*.21),y=.87+rand()*.15,t=v+rand()*.27-.15;
    ball(u,y,t,.31,.23,.3,j%4<2?s>0?'#ff7e76':'#f74754':s>0?'#ffb934':'#fff0b9');
    ball(u,y+.096,t,.12,.09,.12,'#ffe99b');
   }
  }
 }
 for(const s of [-1,1]){
  for(const [z,len] of [[553,3.42],[560.7,4.7],[569,4.3],[575.9,2.2],[617.3,2.5],[623,1.5],[596.2,7.5]])flowers(X+s*3.91,z,len);
  // Low burgundy & lime planting behind the benches.
  for(let i=0;i<27;i++){
   let z=551.6+i*.93;
   ball(X+7.6*s,.53,z,1.5,1.1,1.45,'#91ad3d');
   ball(X+6.86*s,.34,z,1,.73,1.26,'#983f3a');
  }
  for(let i=0;i<22;i++){
   const z=591+rand()*10, x=X+s*(10.5+rand()*10);
   if(!isWater(x,z))continue;
   cyl(x,.185,z,.4+rand()*.35,.04,.61,'#628e54');
   if(i%3===0)ball(x,.32,z,.37,.29,.35,'#ffb8bd');
  }
 }
 for(const [dx,z,s,kind] of garden.trees){
   const x=X+dx,base=z>590&&z<600?.24:0;
   if(kind===1){
    // Palm: a ringed trunk and two whorls of pitched leaves.
    const h=s*6.1;
    cyl(x,base+h/2,z,.37,h,.37,'#97755b');
    for(let k=1;k<10;k++)cyl(x,base+k*h*.1,z,.395,.068,.395,'#7b604f');
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6+dx,t=i%2,leaf=t?'#538437':'#387449';
     for(let j=0;j<3;j++){
      const l=(.47+.91*j)*s,angle=t?[.79,.21,-.39][j]:[.32,-.17,-.82][j];
      const y=base+h+(t?[.28,.69,.61][j]:[.07,.11,-.29][j])*s;
      part('ball',x+Math.cos(a)*l,y,z+Math.sin(a)*l,1.66*s,.23*s,(j===2?.58:.86)*s,leaf,-a,0,angle);
     }
    }
    shadow(x,z,4*s,4*s);
   }else tree(x,z,s*1.5,kind===2);
   block(x,z,.34,.34);
 }
 for(const [x,z] of [[701,586],[722,586],[696,579.2],[727,579],[695,612],[727,612]]){
  for(let j=0;j<7;j++){
   const t=j*.9;
   part('ball',x+.42*Math.cos(t),.68,z+.42*Math.sin(t),1.59,.42,.49,j%2?'#569548':'#90af3c',-t,0,.9);
  }
 }
}
