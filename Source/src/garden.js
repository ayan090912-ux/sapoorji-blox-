import {buildings,minor,roads,footways,walk,lake,roadHalfWidth,laneHalfWidth} from './layout.js';

// Positions follow the existing plan, with landscaping authored from resident
// descriptions. Keep these editable independently of the apartment footprints.
export const garden = {
  axis:711, deck:[577.2,594.8], width:5.4,
  paths:[[536.0,559.5],[563.7,570.0],[574.6,577.2],[594.8,605.5]],
  lanterns:[539.5,545.5,551.5,556.8,562.5,573.8,598.2,600.8],
  railLanterns:[578.6,583.6,588.6,593.6],
  benches:[541.5,549,556],
  trees:[ // offset from centre, depth, size, species
    [-6.1,540,1.06,0],[6.4,540.8,.97,1],[-6.3,546.5,.95,1],[6.4,546,1.16,2],
    [-6,552,1.04,2],[6,552,.92,1],[-6.3,557,1.12,1],[7.7,557.2,.94,0],
    [-13,541,1.25,2],[14,541,1.04,1],[-12,550,1.25,0],[11.7,550,1.4,0],
    [-14.5,556,1.14,1],[19.0,555.3,1.2,2],[-18,559,.78,2],[18,558.7,.86,0],
    [-6.6,584.5,.94,1],[6.3,586.5,1,2],[-6.3,599.0,.94,2],[6.3,599.0,1.02,0],
    [-14,599.2,.96,1],[15.7,598.8,.98,1],[-8,611,1,1],[8,611,1,2]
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
export function isWater(x,z){return lake.some(([a,b])=>((x-a)/27)**2+((z-b)/6.7)**2<1)}
export function stepHeightAt(x,z){
 // 1. West A-Block Fan-Shaped Public Amphitheatre (Legend 7 at 1008, 793 — clear south of Minor 22)
 const dxW=x-1008,dzW=z-793,rW=Math.hypot(dxW,dzW);
 if(rW<=12.0){
  const ang=Math.atan2(dzW,dxW);
  if(rW<=3.6)return .22;
  if(ang>=-.38&&ang<=1.58&&rW<=9.8){
   const dAng=Math.min(Math.abs(ang-.60),1.0);
   const f=Math.max(0,Math.min(1,(rW-3.6)/6.0));
   const inAisle=Math.abs(ang-.60)<.18||Math.abs(ang+.02)<.16||Math.abs(ang-1.22)<.16;
   const steps=inAisle?10:5;
   return .24+(Math.floor(f*steps)/steps)*1.40;
  }
  if(Math.abs(ang-.60)<.20&&rW>9.8&&rW<=11.8){
   const f=1-Math.max(0,Math.min(1,(rW-9.8)/2.0));
   return .14+Math.floor(f*5)*(1.28/5);
  }
 }
 // 2. A-Block Entertainment Terrace + Dual Stairs Going UP & DOWN (1187.5..1211.0, 822..844)
 if(x>=1187.1&&x<=1214.8&&z>=821.5&&z<=844.2){
  if(x>=1187.5&&x<=1211.0&&z>=827.5&&z<=838.5)return .98;
  if(x>=1192.0&&x<=1207.5&&z>838.5&&z<=844.0){
   const t=Math.max(0,Math.min(1,(844.0-z)/5.5));
   return .14+Math.round(t*5)*((.98-.14)/5);
  }
  if(x>=1192.0&&x<=1207.5&&z>=822.0&&z<827.5){
   const t=Math.max(0,Math.min(1,(z-822.0)/5.5));
   return .14+Math.round(t*5)*((.98-.14)/5);
  }
  if(x>1211.0&&x<=1214.6&&z>=829.5&&z<=836.5){
   const t=Math.max(0,Math.min(1,(1214.6-x)/3.6));
   return .14+Math.round(t*4)*((.98-.14)/4);
  }
 }
 // 3. Entertainment Plaza Stepped Mini-Amphitheatre (1200, 859)
 const dxP=x-1200,dzP=z-859,rP=Math.hypot(dxP,dzP);
 if(rP<=9.0){
  if(rP<=3.35)return .20;
  const ang=Math.atan2(dzP,dxP);
  if(ang>=-2.35&&ang<=.35&&rP<=8.55){
   const f=Math.max(0,Math.min(1,(rP-3.35)/5.0));
   const inAisle=Math.abs(ang+.95)<.22||Math.abs(ang+.1)<.18||Math.abs(ang+1.8)<.18;
   const steps=inAisle?8:4;
   return .22+(Math.floor(f*steps)/steps)*1.12;
  }
 }
 // 4. Flat paved stone Shopping Promenade & Entertainment Court base height
 if(x>=1129&&x<=1234&&z>=821&&z<=873)return .14;
 return null;
}
export function streets(install,occupied){
 function follow(path,spacing,offset,sides,style){
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
   const n=Math.max(1,Math.round(len/spacing));
   for(let j=0;j<n;j++)for(let side of sides){
    const f=(j+(side>0?.3:.73))/n,u=x+dx*f-dz/len*side*offset,v=z+dz*f+dx/len*side*offset;
    if(atApproach(u,v,.45)||atBuilding(u,v)||isWater(u,v)||occupied(u,v)||roads.some((r,k)=>nearLine(r,u,v,k===0?20:roadHalfWidth(k)+.4)))continue;
    if(minor.some((r,m)=>nearLine(r,u,v,laneHalfWidth(m)+.65))||footways.some(r=>nearLine(r,u,v,3.06)))continue;
    if(path===footways[1]&&u>529&&u<865)continue;
    install(u,v,style,Math.atan2(dz,dx)-side*Math.PI/2);
   }
  }
 }
 roads.forEach((r,i)=>follow(r,i?24:26,i?roadHalfWidth(i)+1.35:23,[-1,1],'road'));
 follow(footways[0],15,4.15,[-1,1],'garden');
 follow(footways[1],13,4.2,[1,-1],'garden');
 for(const r of [walk.slice(0,2),walk.slice(2)])follow(r,19,laneHalfWidth(0)+1.15,[-1,1],'road');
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
  tile(0,.112,len/2,width,.04,len,'#7b6a5d');
  const half=width/2-.37;
  for(const s of [-1,1]){
   tile(s*(half+.29),.146,len/2,.15,.085,len,'#d2c9b8');
   tile(s*(half+.04),.14,len/2,.085,.04,len,'#5a5149');
  }
  for(let i=0;i<n;i++){
   const v=(i+.5)*.4;
   for(const s of [-1,1])tile(s*(half+.147),.142,v,.205,.04,.385,i%5?'#b59e86':'#d4cbb9');
   const span=half*2/6;
   for(let j=0;j<6+(i%2);j++){
    const left=Math.max(-half,-half+(j-(i%2)*.5)*span),right=Math.min(half,-half+(j+1-(i%2)*.5)*span);
    const cream=i%20===0||i%20===18||(i%20===19&&j%2===0);
    tile((left+right)*.5,.14,v,right-left-.022,.024,.377,cream?'#cfc6b4':clay[Math.floor(rand()*clay.length)]);
   }
  }
 }
 for(const [start,end] of paths)paving(X,start,Math.ceil((end-start)/.4),width);
 // Two lateral garden branches, joining the existing garden loop & waterside path.
 for(const [z,x,n] of [[537.5,693.0,38],[537.5,713.6,38],[601.5,695.6,31],[601.5,713.6,31]])paving(x,z,n,5,true);
 // Footbridge stays timber; do not run the lawn/path through the water.
 for(let z=deck[0]+.5;z<deck[1];z++){
   box(X,.218,z,5.1,.15,.975,z%3?'#b56b40':'#c88252');
   for(const s of [-1,1]){
    if(z>=578&&z<=594&&Math.round(z)%2===0)box(X+s*2.42,.83,z,.17,1.36,.17,'#6e4432');
    if(z>=578&&z<=594&&Math.round(z)%4===0)box(X+s*2.42,1.54,z,.28,.12,.28,'#edbd79');
   }
 }
 for(const s of [-1,1]){
  for(const h of [.58,.99,1.4])box(X+s*2.42,h,586,.15,.12,18,h>1?'#edb87d':'#84452c');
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
  const count=Math.round(length/.82),h=length/count;
  box(x,.12,z,.94,.20,length,'#b8b1a3');
  for(let j=0;j<count;j++){
   const v=z+(j+.5-count/2)*h;
   ball(x,.34,v,.84,.48+rand()*.12,h*1.35,j%3?'#3b6431':'#4d7438');
  }
 }
 for(const s of [-1,1]){
  for(const [z,len] of [[539,3.42],[546.7,4.7],[555,4.3],[565.9,2.2],[598.6,2.0],[602.2,1.4],[585.5,5.8]])flowers(X+s*3.91,z,len);
  // Trim burgundy & deep green border planting behind the benches
  for(let i=0;i<24;i++){
   let z=538.2+i*.93;
   ball(X+7.4*s,.38,z,1.15,.62,1.2,'#466c32');
   ball(X+6.8*s,.28,z,.82,.45,1.05,'#6f3832');
  }
  for(let i=0;i<18;i++){
   const z=580+rand()*10, x=X+s*(10.5+rand()*10);
   if(!isWater(x,z))continue;
   cyl(x,.178,z,.38+rand()*.32,.03,.54,'#466f42');
  }
 }
 for(const [dx,z,s,kind] of garden.trees){
   const x=X+dx,base=z>580&&z<591?.24:0;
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
 // Clean water bank corners (without spiky grass tufts)
}
