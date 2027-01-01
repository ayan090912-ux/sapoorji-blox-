// New Town 06. Link by original footprint AND guarded index, never by proximity.
// Coordinates and distances are in the existing rotated game grid. Edge indices
// refer to length-sorted exterior segments, not authenticated door positions.
import * as T from 'three';
import {kit} from './district.js';
import {walls} from './architecture.js';

const shopping='https://www.tripopola.com/location/kolkata/uniworld-downtown-mall/15514';
const housing='https://www.unitechgroup.com/residential-properties/kolkata/downtown.asp';
const data=[
 // key, game idx, OSM way, label, detail, wall, expected yaw, stand-off, lateral offset, estimated height, fallback levels, reference
 ['mishti',18197,1145162192,'Mishti Hub','Iron arcade',1,-.932,18,-4,7.25,1,'https://www.wbhidcoltd.com/gallery/misthi-hub'],
 ['rosedale',16842,514278926,'Rosedale Plaza','Blue terrace',1,-.306,24,4,8.2,1,'https://desishawrma.in/order-locations'],
 ['ohio',418,238688333,'Ohio Hospital','Curved stair',1,-1.581,34,2,30.4,9,'https://www.joonsquare.com/search/kolkata/hospitals'],
 ['karigari',16841,514278916,'Karigari Bhawan','Glass gallery',2,1.453,36,-4,24.6,6,'https://dvet.wb.gov.in/'],
 ['mallB',18182,1041220077,'Downtown Mall B','Copper portal',0,-.095,23,-4,10.7,2,shopping],
 ['mallA',16868,627327274,'Downtown Mall A','Shopfronts',3,-.026,19,2,10.7,2,shopping],
 ['mallC',18181,1041211284,'Downtown Mall C','Inner arcade',5,1.369,16,0,10.7,2,shopping],
 ['tower1',16855,590992663,'Downtown Tower 1','Balcony screen',0,2.970,44,-3,65.4,20,housing],
 ['tower2',16856,590992666,'Downtown Tower 2','East elevation',0,1.340,40,2,55.8,17,housing],
 ['tower3',16857,590992668,'Downtown Tower 3','Roof frame',0,2.947,48,4,65.4,20,housing],
 ['tower4',18284,1159423444,'Downtown Tower 4','Skyline',1,1.368,43,0,81.4,25,housing]
];
export const places06=data.map(([key,idx,way,label,sub,edge,bearing,back,side,height,floors,ref])=>
 ({key,idx,footprint:'OSM:w'+way,label,sub,edge,bearing,back,side,height,floors,ref,name:label+' · '+sub}));
const records=new Map(places06.map(m=>[m.idx,m]));
export function boulevardModel(b){
 const d=records.get(b.idx);
 if(!d||b.heroCovered||!b.poly||d.footprint!==b.evidence?.source)return;
 const w=walls(b)[d.edge];
 if(!w||Math.cos(w.yaw-d.bearing)<.9999)return;
 return {...d,...w,height:b.evidence.height||d.height,floors:b.evidence.levels||d.floors};
}
export function outside(m,x,z){
 return {x:m.x+x*Math.cos(m.yaw)+z*Math.sin(m.yaw),z:m.z-x*Math.sin(m.yaw)+z*Math.cos(m.yaw)};
}
export function cityView(b){
 const m=b.postcard,p=outside(m,m.side,m.back);
 return {...p,name:m.name,kind:'place',yaw:Math.atan2(p.x-m.x,p.z-m.z),isHero:true,showcase:true,outline:b,
  description:m.sub+' · Estimated exterior and viewpoint · '+m.footprint};
}
const grey='#b7b5ae',ink='#252d32',milk='#f3efde',blue='#355b74',trim='#e6d5b4',brass='#b98a54';
const panes=['#405f69','#324653','#213744','#466371','#627e8a','#303c49'];
const foliage=['#477740','#749347','#34603c','#62823e'];
export function drawBoulevard(parent,disposables,b,scene){
 const m=b.postcard,W=m.width,H=m.height,k=m.key;
 const group=new T.Group();group.position.set(m.x,0,m.z);group.rotation.y=m.yaw;
 group.name='Street walk · '+k;parent.add(group);
 const meta=group.userData={footprint:m.footprint,source:m.ref,source_date:'unknown',reference_accessed:'2026-12-27',
  confidence:'photo-estimated',placement:'assumed',map_date:b.source_date};
 const extra={...meta,source:'Procedural finish',source_date:'2026-12-27',confidence:'filler'};
 const {piece:p,keep,flush}=kit(group,disposables,meta),decor=kit(group,disposables,extra),q=decor.piece;
 const line=(x,y,u,v,z,w,d,c)=>p((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y)+.011,w,d,c,0,'box',Math.atan2(v-y,u-x));
 const post=(x,y,z,d,h,c)=>p(x,y,z,d,h,d,c,0,'post');
 const rand=(i,j)=>Math.abs(53*i+17*j+19*i*j+b.idx)%103;
 function glass(x,y,z,w,h,i,j,color){
  const r=rand(i,j);
  p(x,y,z,w,h,.08,color||panes[r%panes.length],0,r%9<2?'lit':'glass');
 }
 function sign(s,x,y,z,w,h,bg,fg,round=false){
  if(round)p(x,y,z-.15,w,.29,w,bg,0,'post',0,Math.PI/2);
  else p(x,y,z-.07,w,h,.14,bg);
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.height=160;canvas.width=Math.min(2048,Math.round(160*w/h));
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,160);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.font='bold 104px sans-serif';
  ctx.fillText(s,canvas.width/2,85,canvas.width*.92);
  const tex=keep(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const mesh=new T.Mesh(keep(new T.PlaneGeometry(w,h)),keep(new T.MeshBasicMaterial({map:tex,toneMapped:false})));
  mesh.position.set(x,y,z+.016);mesh.userData={...extra,source:'Illustrative lettering'};group.add(mesh);
 }
 // Anonymous planting and pavement are cosmetic, not surveyed trees or poles.
 function walk(depth,w){
  q(0,.061,depth/2,w,.12,depth,'#beae99');
  for(let i=0;i<depth;i++)q(0,.128,i+.43,w,.012,.026,'#8a8075');
  for(let x=0;x<w/2;x+=1.45)for(const s of [-1,1])q(s*(x+.28),.127,depth/2,.022,.012,depth,'#a79783');
  q(0,.128,depth-.38,w,.02,.36,'#e0cfad');
 }
 function pot(x,z,t=1){
  q(x,.42,z,1.72,.65,1.28,'#846b57');q(x,.76,z,1.82,.14,1.38,'#ddd3be');
  for(let j=0;j<7;j++){
   q(x+.49*Math.cos(j*2),.96+t*.16,z+.36*Math.sin(j*2),.85,t*(.55+.11*(j%4)),.68,foliage[j%4],j,'leaf');
   if(j%2)q(x+.45*Math.cos(j*2),1+t*.49,z+.41*Math.sin(j*2),.24,.22,.26,j===1?'#d47b63':'#efb250',j,'leaf');
  }
 }
 function door(x,z,w,h){
  p(x,h/2,z,w,h,.24,ink);
  for(let i=0;i<4;i++){
   const u=x+(i-1.5)*w/4;
   glass(u,h*.51,z+.17,w/4-.114,h-.24,i,8);
   if(i===1||i===2)post(x+(i-1.5)*.34,1.38,z+.29,.054,.96,trim);
  }
  p(x,h-.34,z+.25,w,.08,.13,grey);
 }
 function lamp(x,y,z){
  post(x,y+.61,z,.062,1.12,ink);
  p(x,y,z,.42,.66,.42,'#ffdd95',0,'lit');
  for(const h of [-.36,.36])p(x,y+h,z,.56,.085,.56,ink);
  for(const a of [-1,1])p(x+a*.196,y,z+.213,.034,.68,.034,ink);
 }
 // Recessed glass, colonnade, ornamental cast-iron arcade and crown.
 function mishti(){
  const iron='#382e2c',wood='#9e4b32',n=9,s=W/n;
  walk(7,W+.8);
  p(0,H/2,.24,W,H,.36,wood);
  p(0,5.72,1.45,W+.09,.24,3.08,'#61372b');
  p(0,.25,1.45,W,.24,3.22,ink);
  for(let j=0;j<=n;j++){
   const x=j*s-W/2;
   for(const t of [-1,1]){
    const u=x+t*.17;post(u,2.92,2.78,.182,5.32,iron);
    for(const [y,d,h] of [[.52,.31,.3],[.88,.26,.16],[4.54,.28,.1],[4.72,.3,.17]])
     post(u,y,2.78,d,h,iron);
   }
   p(x,.48,2.78,.83,.66,.72,ink);p(x,5.87,2.78,.14,3.17,.15,iron);
   if(j===n)break;
   const u=x+s/2;
   if(j===4)door(u,.62,s-.56,4.43);
   else{
    p(u,2.67,.49,s-.34,4.68,.13,ink);
    for(let t=-1;t<=1;t++){
     glass(u+t*s*.303,2.8,.61,s*.29,4.04,j,t,j%3?'#ae7545':'#875538');
     for(let a=0;a<3;a++)q(u+t*s*.303,1.12+.29*a,.72,s*.274,.075,.12,'#e7bc76');
     for(let a=-2;a<=2;a++)q(u+t*s*.303+a*.222,1.295,.76,.194,.17,.17,a%2?'#f8dba1':'#d8793a',0,'post');
    }
    p(u,.65,.91,s-.45,.62,.56,'#743427');
   }
   lamp(u,4.43,1.89);
   for(let t=0;t<14;t++){
    const a=Math.PI*t/14,c=Math.PI*(t+1)/14;
    for(const dy of [0,.17])line(u+(s/2-.19)*Math.cos(a),4.07+dy+1.24*Math.sin(a),u+(s/2-.19)*Math.cos(c),4.07+dy+1.24*Math.sin(c),2.8,.073,.156,iron);
    const xx=u+(s/2-.19)*Math.cos(a);
    line(xx,4.25+1.24*Math.sin(a),xx,5.72,2.79,.042,.083,iron);
   }
   for(let j=0;j<4;j++){
    const cx=x+(j+.5)*s/4;
    for(let t=0;t<12;t++){
     const at=a=>[cx+.44*Math.cos(a),6.51+.54*Math.sin(a)];
     line(...at(Math.PI*t/6),...at(Math.PI*(t+1)/6),2.78,.054,.09,iron);
    }
    for(const d of [-1,1]){
     line(cx+d*.49,5.84,cx-d*.49,7.19,2.79,.048,.11,iron);
     line(cx,6.5,cx+d*s/8,6.5,2.79,.05,.12,iron);
    }
   }
  }
  for(const y of [5.78,5.93,7.12,7.28])p(0,y,2.79,W+.21,.082,.22,iron);
  for(const x of [-17,-8.8,8.8,17])pot(x,4.45);
  for(const s of [-1,1])for(let i=0;i<3;i++)q(s*(5+i*.93),.39,5.4,.58,.53,.58,i%2?'#b8583b':ink);
  p(0,6.53,2.96,13.26,1.57,.21,brass);
  sign('BANGLA MISHTI HUB',0,6.52,3.22,13.01,1.37,'#522725','#ffda92');
 }
 function plaza(){
  walk(6,W);
  const n=8,s=W/n;
  p(0,H/2,.31,W,H,.42,'#145565');
  for(let j=0;j<n;j++){
   const x=(j+.5)*s-W/2;
   door(x,.66,s-.24,3.65);
   p(x,5.93,.59,s-.15,3.32,.13,['#207974','#255684','#277085'][j%3]);
   for(let i=0;i<4;i++)glass(x+(i-1.5)*s*.237,6.19,.74,s*.22,2.59,i,j);
   post(x-s/2,2.07,2.51,.15,4.1,grey);
   for(const d of [-1,1])line(x-s/2,3.13,x-s/2+d*.85,3.96,2.51,.072,.131,grey);
   p(x,4.48,2.65,s-.042,.65,.22,j%2?'#1d827f':'#18709a');
   p(x-s/2,6.3,2.42,.086,4.45,.1,'#a4b3c6');
   if(j%2)pot(x,4.57);
  }
  p(0,4,1.28,W,.27,3.1,'#4d5355');p(0,8.31,1.48,W+.72,.28,3.62,ink);
  for(let j=0;j<16;j++)p(0,4.95+j*.207,2.46,W,.101,.22,'#4969a1');
  sign('ROSEDALE PLAZA',2,6.74,2.82,16.17,1.76,'#213956','#fff0cc');
  // Service stair, handrail and risers of the open canopy
  const x=-W/2+6;
  for(let j=0;j<23;j++){
   const y=.18+j*.176,u=x+(j-11)*.33;
   p(u,y,3.66,.36,.148,1.67,'#656e72');
   if(!(j%2))p(u,y+.5,4.47,.052,1.06,.052,ink);
  }
  for(const t of [-.13,.53,1.03])line(x-3.68,.19+t,x+3.69,4.13+t,4.48,.068,.065,ink);
 }
 function mall(){
  const stone='#c19873',accent=k==='mallA'?'#974934':k==='mallB'?'#a85332':'#74523c';
  const n=Math.max(1,Math.floor((W-11)/10)),s=(W-10.2)/(2*n);
  walk(5,W);p(0,H/2,.23,W,H,.43,'#e6cdab');
  for(const side of [-1,1]){
   for(let j=0;j<n;j++){
    const x=side*(5.1+s*(j+.5));
    door(x,.55,s-.28,3.68);
    p(x,4.26,.89,s-.21,.94,.46,[ink,accent,blue][(j+k.charCodeAt(4))%3]);
    for(let i=0;i<3;i++)glass(x+(i-1)*s*.295,6.62,.56,s*.28,2.76,i,j);
    for(let t=0;t<3;t++)p(x,8.54+t*.68,.48,s-.034,.643,.14,stone);
    if(j%2===0)pot(x,3.51);
   }
   p(side*4.62,H*.5,.76,1.12,H,1.01,stone);
   line(side*4.23,8.32,side*4.23,4.21,1.73,.086,1.26,grey);
  }
  door(0,.54,8.1,4.21);
  for(let j=-3;j<=3;j++)glass(j*1.13,6.54,.6,1.07,3.42,j,5);
  p(0,9.66,.84,10.26,2.38,.83,stone);
  sign('DOWNTOWN',0,9.58,1.46,9.57,1.56,'#c9a380','#782e18');
  sign(k.at(-1),-4.61,2.46,1.46,.95,1.32,stone,ink);
  p(0,4.29,2.08,10.62,.29,4.21,ink);
  for(const a of [-1,1])p(a*4.48,5.89,2.74,.049,4.74,.07,grey,0,'box',0,-.63);
  for(let j=-3;j<=3;j++)q(j*1.36,4.11,3.24,.55,.05,.32,'#ffce8a',0,'lit');
 }
 function hospital(){
  const cladding='#d8d4ca',metal='#818388',rise=3.21;
  walk(6.8,W);
  p(0,H/2,.36,W,H,.6,cladding);
  for(let j=0;j<7;j++){
   const y=8.13+j*rise;
   p(-6.66,y,.71,34.52,1.55,.16,'#786f65');
   for(let i=0;i<22;i++){
    const x=i*1.54-22.82;
    glass(x,y,.88,1.36,1.27,i,j);
    if(i%3===0)p(x+.79,y,1,.23,1.56,.51,cladding);
   }
   for(const s of [-1,1])p(-6.66,y+s*.81,.87,34.55,.11,.61,cladding);
   p(-6.66,y+1.49,.69,34.55,.037,.061,metal);
  }
  for(let j=0;j<15;j++)p(j*2.34-23.49,17.6,.696,.037,22.61,.05,metal);
  p(13.4,H*.51,1.03,8.48,H*1.015,1.68,metal);
  for(let i=0;i<5;i++)for(let j=0;j<16;j++)glass(10.48+i*1.44,6.82+j*1.465,1.945,1.394,1.42,i,j,['#28617d','#30718c','#346481'][(i+j)%3]);
  p(-3.5,3.23,1.5,40.74,6.46,2.92,'#5f6267');
  for(let j=0;j<2;j++)for(let i=0;i<11;i++){
   const x=i*3.43-21.8;
   if(j||Math.abs(x+5)>5)glass(x,1.66+3.11*j,3.066,2.64,1.14,i,j);
  }
  door(-5,3.14,8.5,3.75);p(-5,3.94,4.26,11.2,.36,4.45,ink);
  sign('OHIO HOSPITAL',-5,4.69,6.31,9.21,1.17,milk,'#a62833');
  for(let t=-2;t<=2;t++)p(15.65+t*3,H+1.21,.62,.095,4,.14,ink);
  sign('OHIO HOSPITAL',15.65,H+2.04,.92,15.7,1.97,'#f2e7d1','#a62833');
  p(20.54,H/2,.94,6.45,H,.52,ink);
  post(20.58,H/2,1.21,4.15,H,'#747474');
  for(let j=0;j<10;j++){
   const y=j*(H-.6)/9+.54;
   for(let t=0;t<14;t++){
    const a=Math.PI*((t+.5)/14-.5);
    p(20.59+3.04*Math.sin(a),y,1.28+3.04*Math.cos(a),.718,j%3===0?1.02:.74,.48,cladding,a);
   }
  }
  for(let t=0;t<5;t++)post(20.57+2.76*Math.sin(t*.71-1.42),H/2,1.28+2.76*Math.cos(t*.71-1.42),.18,H,metal);
  for(const x of [-21,-14.8,2.2,8.3,14.4])pot(x,5);
 }
 function karigari(){
  const lapis='#29649b',aqua='#5099b5',china='#e4e9df';
  walk(9,W);
  p(0,H/2,.36,W,H,.55,china);
  for(const d of [-1,1]){
   for(let t=0;t<5;t++){
    const x=d*(18.7+t*5.51);
    p(x,11.5,.74,4.84,22.3,.19,t%2?lapis:china);
    for(let r=0;r<6;r++)for(const i of [-1,1])glass(x+i*.93,2.46+r*3.76,.95,1.69,2.29,i+t,r);
    p(x,23.67,1.04,5.48,1.09,1.34,aqua);
   }
   p(d*31,12.46,1.15,1.42,25,1.11,lapis);
  }
  p(0,14,.78,32.22,20.91,.45,lapis);
  p(0,16.3,1.51,33.12,8.27,1.81,china);
  for(let i=-2;i<=2;i++){
   const x=i*6.45;
   for(let t=-1;t<=1;t++)for(let j=0;j<7;j++){
    const y=j<3?6.48+j*2:13.26+(j-3)*1.98;
    glass(x+t*1.929,y,j<3?1.13:2.51,1.875,1.908,t+i,j,['#18537a','#246492','#32698a','#255176'][(i+t+7*j+4)%4]);
   }
   p(x,22.24,1.23,5.49,2.87,.57,china);
   glass(x,22.26,1.57,3.46,1.46,i,8);
   p(x,22.97,1.76,3.72,.15,.93,aqua);
   door(x,.87,5.75,5.49);
  }
  for(let t=-3;t<=3;t++)p(t*5.31,2.74,1.57,.61,5.48,1.31,china);
  p(0,24,1,36,.94,2.26,lapis);
  sign('KARIGARI BHAWAN',0,20.8,2.61,18,1.67,'#184575',milk);
  for(const d of [-1,1])line(0,H+2,d*10,H,1,.22,.97,aqua);
  for(let t=-4;t<=4;t++){
   if(!t)continue;
   const x=t*8.4,z=6.2,h=6.56+.47*Math.sin(t*4);
   pot(x,z);q(x,h/2,z,.34,h,.34,'#73614a',0,'post');
   for(let j=0;j<11;j++){
    const a=j*2.4,r=1.24;
    q(x+r*Math.sin(a),h+(j%3)*.37,z+r*Math.cos(a),.78,.4,3,foliage[j%4],a,'leaf',0,(j%3-1)*.26);
    q(x+2.72*Math.sin(a),h-.43+(j%3)*.21,z+2.72*Math.cos(a),.66,.34,1.65,foliage[(j+1)%4],a,'leaf',0,.79);
   }
  }
 }
 function tower(){
  const F=m.floors,r=(H-4)/(F-1),panel=W/10,clay=['#bb997c','#cdb096','#bf906e','#a57e66'][+k.at(-1)-1];
  walk(5,W);
  p(0,H/2,.43,W,H,.71,milk);
  for(const s of [-1,1]){
   const x=panel*s*2.34;
   p(x,H*.5,.869,panel*1.8,H,.17,'#765d50');
   for(let f=1;f<F;f++){
    const y=4+(f-.5)*r;
    for(let j=0;j<4;j++){
     const u=[.41,1.03,3.64,4.52][j]*panel*s;
     glass(u,y,.923,j===0?.94:1.34,1.6,f,j+s);
     p(u,y+.89,1.122,j===0?1.41:2.14,.108,.71,milk);
    }
    for(let i=-1;i<=1;i++)glass(x+i*1.95,y,1.046,1.88,2.46,i,f);
    p(x,y-r*.473,1.76,panel*1.84,.21,2.13,clay);
    p(x,y-.46,2.71,panel*1.84,.091,.12,ink);
    p(x,y-1.24,2.71,panel*1.84,.35,.19,milk);
    for(let t=-3;t<=3;t++)p(x+t*panel*.25,y-.795,2.71,.049,.74,.065,ink);
    if(rand(f,s)%4===0){
     q(x+1,y-1.014,2.16,.71,.64,.59,'#a35836');
     q(x+1,y-.54,2.15,1.09,.93,.91,foliage[f%4],f,'leaf');
    }
    if(rand(f,s)%3===0){
     q(x-2.31,y+.81,1.41,1.08,.61,.57,'#dad6c9');
     q(x-2.31,y+.81,1.713,.79,.39,.046,'#838789');
    }
   }
   for(const i of [-1,1])p(x+i*panel*.92,H/2,1.65,.44,H,2.24,milk);
   p(x,H-.66,1.7,panel*2,.91,2.69,clay);
   p(s*panel*4.932,H/2,1.1,.55,H,1.34,clay);
   pot(s*6.6,3.7);pot(s*15,3.7);
  }
  for(let j=-4;j<=4;j++)p(j*panel,1.8,.873,panel-.56,3.42,.19,ink);
  door(0,1.06,4.56,3.48);p(0,3.94,2.02,8.2,.43,4.16,clay);
  sign('TOWER  '+k.at(-1),0,4.84,1.16,4.27,1.19,clay,milk);
  p(0,H-1.01,1.12,panel*2.8,2.42,1.16,clay);
  for(let t=-6;t<=6;t++)p(t*.71,H-1,1.8,.18,1.87,.56,milk);
 }
 if(k==='mishti')mishti();else if(k==='ohio')hospital();else if(k==='karigari')karigari();
 else if(k==='rosedale')plaza();else if(k.startsWith('mall'))mall();else tower();

 // Side returns are procedural. Keep each one in the actual polygon's tangent frame.
 for(const [i,w] of walls(b).entries()){
  if(i===m.edge||w.width<7)continue;
  const a=w.yaw-m.yaw,c=Math.cos(m.yaw),s=Math.sin(m.yaw);
  const u=(w.x-m.x)*c-(w.z-m.z)*s,v=(w.x-m.x)*s+(w.z-m.z)*c;
  const run=(x,y,z,dx,dy,dz,col,mat='box')=>q(u+x*Math.cos(a)+z*Math.sin(a),y,v+z*Math.cos(a)-x*Math.sin(a),dx,dy,dz,col,a,mat);
  run(0,H/2,.198,w.width-.11,H,.29,k==='mishti'?'#864636':k==='karigari'?'#d1e2ec':k.startsWith('mall')?'#d2b591':milk);
  const count=Math.max(1,Math.floor(w.width/4.48)),step=w.width/count,r=H/m.floors;
  for(let f=0;f<m.floors;f++){
   for(let j=0;j<count;j++){
    run((j+.5)*step-w.width/2,(f+.5)*r,.398,step*(m.floors>6?.36:.68),r*.5,.095,panes[rand(j,f)%6],rand(j,f)%8?'glass':'lit');
   }
   if(m.floors<7)run(0,(f+.81)*r,.497,w.width-.071,.19,.48,grey);
  }
 }
 flush();decor.flush();
 for(const o of group.children)if(o.userData.primitive==='lit'){
  const mat=keep(new T.MeshStandardMaterial({roughness:.26,emissive:'#ffbd72',emissiveIntensity:0}));
  o.material=mat;o.onBeforeRender=()=>{mat.emissiveIntensity=(scene.userData.lightLevel||0)*1.62};
 }
 return group;
}

// Limit work to nearby viewpoints. Centre of long footprints can be a block away.
export function boulevardIndex(models){
 return {around(p,limit){
  return models.map(b=>({b,r:Math.hypot(b.postcard.x-p.x,b.postcard.z-p.z)}))
   .filter(o=>o.r<180).sort((a,b)=>a.r-b.r).slice(0,limit===4?3:7).map(o=>o.b);
 }};
}
