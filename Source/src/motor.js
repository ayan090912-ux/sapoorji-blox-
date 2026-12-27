import {coupe} from './transport.js';
import {finish} from './finishes.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Original local profiles in metres, front along +Z. Merge trim into the body
// and share each model. Wheel positions rotate in the vertex shader.
const cache=new Map();
const lamp='#fff6d7',red='#bb2621',dark='#171b20',rubber='#202025',rim='#c5c6c0',chrome='#a6b6b9',glass='#263842';
function shell(kind,paint){
 const key=kind+paint;if(cache.has(key))return cache.get(key);
 const pos=[],nrm=[],rgb=[],props=[],axes=[],index=[],c=new T.Color();
 const hatch=kind==='hatchback',truck=kind==='truck',pickup=kind==='pickup',bus=kind==='bus',taxi=kind==='taxi';
 const thar=kind==='thar',roxx=kind==='roxx';
 const suv=kind==='suv',van=kind==='van',auto=kind==='auto',utility=suv||van||auto||hatch;
 const offset=suv?.14:van?.38:auto?.32:0;
 const tCol=taxi?'#f5b700':paint;
 const apply=(geo,col,rough=.47,ax=null)=>{
  const a=geo.attributes.position,b=geo.attributes.normal,start=pos.length/3;c.set(col);
  const shine=col===lamp?1:col===red?2:col===glass?3:col===tCol?4:0;
  for(let i=0;i<a.count;i++){
   pos.push(a.getX(i),a.getY(i),a.getZ(i));nrm.push(b.getX(i),b.getY(i),b.getZ(i));
   rgb.push(c.r,c.g,c.b);props.push(rough,shine);axes.push(ax?.[0]||0,ax?.[1]||0)
  }
  if(geo.index)for(const i of geo.index.array)index.push(i+start);
  else for(let i=0;i<a.count;i++)index.push(start+i);
  geo.dispose()
 };
 function block(x,y,z,w,h,d,col,round=0,rx=0,ry=0,rz=0,ax){
  const g=round?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d);
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);apply(g,col,col===rim?.24:.46,ax)
 }
 function tube(x,y,z,r,len,col,ax){
  const g=new T.CylinderGeometry(r,r,len,24).rotateZ(Math.PI/2).translate(x,y,z);
  apply(g,col,col===rubber?.88:.3,ax)
 }
 function skin(rows,col,rough){
  const points=[],idx=[];
  for(const [y,w,a,b,r] of rows){
   const start=points.length/3;
   for(const [X,Z,begin] of [[1,b,0],[-1,b,1],[-1,a,2],[1,a,3]]){
    for(let j=0;j<5;j++){
     const rad=(begin+j/4)*Math.PI*.5;
     points.push((w-r)*X+r*Math.cos(rad),y,Z+(Z===b?-r:r)+r*Math.sin(rad))
    }
   }
   if(start)for(let j=0;j<20;j++){
    const i=start+j,k=start+(j+1)%20;idx.push(i-20,i,k,k,k-20,i-20)
   }
  }
  const last=points.length/3-20;
  for(let i=1;i<19;i++)idx.push(0,i,i+1,last,last+i+1,last+i);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();apply(g,col,rough)
 }
 // Iconic Mahindra Thar (3-Door) & Mahindra Thar Roxx (5-Door)
 if(thar||roxx){
  const L=roxx?2.48:2.18,rear=-L+.18,front=L-.08,wb=roxx?1.52:1.28;
  // Ladder-frame chassis & high ground clearance underbody
  block(0,.44,0,1.62,.24,L*1.86,dark,.03);
  // Boxy lower body tub
  block(0,.90,-.04,1.94,.80,L*1.84,paint,.06);
  // Sculpted flat clamshell hood with power bulge
  block(0,1.30,front-.58,1.72,.14,1.18,paint,.05);
  block(0,1.38,front-.54,1.02,.07,.86,paint,.03);
  // Iconic matte black hardtop cabin (5-door Roxx stretches further back!)
  const cabLen=roxx?2.78:2.24,cabZ=roxx?-.54:-.64;
  block(0,1.66,cabZ,1.88,.84,cabLen,dark,.06);
  // Roof panel + subtle drip rails
  block(0,2.08,cabZ,1.84,.12,cabLen-.06,roxx?paint:dark,.04);
  // Flat vertical windscreen glass + side windows
  block(0,1.64,cabZ+cabLen/2+.02,1.66,.60,.08,glass,.02,-.14);
  block(0,1.66,cabZ-cabLen/2-.01,1.52,.52,.06,glass,.02);
  for(const k of [-1,1]){
   // Side windows (2 panes on Thar, 3 panes on 5-door Thar Roxx!)
   if(roxx){
    block(k*.945,1.66,.22,.05,.52,.86,glass,.01);
    block(k*.945,1.66,-.74,.05,.52,.82,glass,.01);
    block(k*.945,1.66,-1.56,.05,.46,.56,glass,.01);
    // Roof rails on Thar Roxx
    block(k*.74,2.17,cabZ,.07,.06,cabLen-.45,chrome,.02);
   // Hindustan Ambassador Yellow Taxi (matching Kolkata_digital-Twin model_vehicles.py)
 }else if(taxi){
  block(0,.46,0,1.70,.48,4.25,'#f5b700',.08);
  block(0,.68,1.25,1.62,.28,1.45,'#f5b700',.07);
  block(0,.65,-1.35,1.60,.26,1.25,'#f5b700',.07);
  block(0,.98,-.08,1.50,.58,2.10,glass,.06);
  block(0,1.30,-.08,1.46,.12,1.95,'#f5b700',.05);
  block(0,1.42,.15,.60,.14,.25,'#f4f4f0',.02); // TAXI roof board
  block(0,.42,2.14,1.72,.18,.10,chrome,.03);
  block(0,.42,-2.14,1.72,.18,.10,chrome,.03);
  block(0,.58,2.05,1.10,.22,.08,chrome,.02);
  for(const k of [-1,1]){
   block(k*.62,.62,2.07,.24,.20,.08,lamp,.04);
   block(k*.62,.60,-2.07,.20,.22,.08,red,.03);
   for(const wz of [-1.22,1.22]){
    const axis=[.28,wz];
    tube(k*.80,.28,wz,.28,.22,rubber,axis);
    tube(k*.92,.28,wz,.14,.04,chrome,axis);
   }
  }
 }else{
    block(k*.945,1.66,-.02,.05,.52,.94,glass,.01);
    block(k*.945,1.66,-1.12,.05,.48,.92,glass,.01);
   }
   // Signature chunky matte black flared wheel arches
   for(const wz of [-wb,wb]){
    block(k*1.04,.86,wz,.26,.54,1.06,dark,.06);
    block(k*.96,.48,wz,.36,.08,.96,dark);
    // Big rugged all-terrain wheels & 5-spoke alloys
    const axis=[.46,wz];
    tube(k*.94,.46,wz,.46,.34,rubber,axis);
    tube(k*1.11,.46,wz,.28,.04,rim,axis);
    tube(k*1.13,.46,wz,.22,.03,dark,axis);
    for(let j=0;j<5;j++){
     const a=j*Math.PI*2/5;
     block(k*1.15,.46+.11*Math.cos(a),wz+.11*Math.sin(a),.025,.20,.065,rim,0,a,0,0,axis);
    }
    tube(k*1.15,.46,wz,.07,.05,chrome,axis);
   }
   // Side running boards / foot steps
   block(k*1.03,.42,0,.22,.07,wb*1.42,dark,.02);
   // Boxy side mirrors & door handles
   block(k*1.12,1.42,.56,.26,.22,.16,dark,.04);
   block(k*1.01,1.06,.06,.04,.06,.20,dark);
   if(roxx)block(k*1.01,1.06,-.88,.04,.06,.20,dark);
   // Iconic Round LED DRL headlamps
   const hl=new T.CylinderGeometry(.17,.17,.10,20).rotateX(Math.PI/2).translate(k*.62,1.06,front+.01);
   apply(hl,lamp,.2);
   const ring=new T.TorusGeometry(.18,.025,8,20).translate(k*.62,1.06,front+.05);
   apply(ring,chrome,.2);
   // Fender turn indicator
   block(k*.98,1.08,front-.16,.14,.09,.08,'#ff9a2e',.02);
   // Square vertical LED tail lamps
   block(k*.88,.96,rear-.06,.18,.34,.08,red,.02);
  }
  // Iconic heavy off-road front & rear bumpers
  block(0,.54,front+.06,2.14,.28,.30,dark,.05);
  block(0,.54,rear-.12,2.10,.26,.26,dark,.05);
  // Signature Mahindra 7-slot vertical slatted front grille
  block(0,1.05,front-.01,1.06,.42,.08,dark,.02);
  for(let j=-3;j<=3;j++){
   block(j*.13,1.05,front+.04,.065,.34,.05,roxx?chrome:'#2b3036',.01);
  }
  // Front & Rear number plates (WB — West Bengal Kolkata style!)
  block(0,.56,front+.22,.60,.14,.03,'#f0efe5',.01);
  block(0,.56,rear-.26,.60,.14,.03,'#f0efe5',.01);
  // Iconic Tailgate-mounted Full-Size Spare Wheel!
  const spare=new T.CylinderGeometry(.43,.43,.28,22).rotateX(Math.PI/2).translate(0,1.08,rear-.26);
  apply(spare,rubber,.88);
  const spareRim=new T.CylinderGeometry(.25,.25,.31,18).rotateX(Math.PI/2).translate(0,1.08,rear-.27);
  apply(spareRim,rim,.25);
 }else if(truck||pickup){
  const roof=truck?2.51:1.93;
  block(0,.392,0,1.69,.28,5.09,dark,.035);
  skin([[.47,.93,-.25,2.536,.13],[.66,1.04,-.3,2.57,.146],[1.05,1.046,-.271,2.52,.151],[1.18,.987,-.25,2.38,.113]],paint,.28);
  skin([[1.16,.975,-.258,truck?2.386:1.88,.13],[roof-.09,.877,-.19,truck?2.121:1.24,.16]],glass,.14);
  block(0,roof,-.035+(truck?1:.55),1.89,.162,truck?2.39:1.55,paint,.079);
  block(0,.56,2.584,2.08,.249,.19,dark,.06);
  block(0,.91,2.56,1.14,.43,.075,dark,.03);
  for(let j=0;j<4;j++)block(0,.75+j*.1,2.61,1.08,.022,.03,chrome);
  if(truck){
   block(0,1.76,-1.52,2.096,2.22,2.57,'#dad8cd',.054);
   for(let j=0;j<10;j++)block(0,.89+j*.184,-2.821,2.04,.025,.04,chrome);
   block(0,1.25,-1.52,2.12,.22,2.67,paint);
  // Hindustan Ambassador Yellow Taxi (matching Kolkata_digital-Twin model_vehicles.py)
 }else if(taxi){
  block(0,.46,0,1.70,.48,4.25,'#f5b700',.08);
  block(0,.68,1.25,1.62,.28,1.45,'#f5b700',.07);
  block(0,.65,-1.35,1.60,.26,1.25,'#f5b700',.07);
  block(0,.98,-.08,1.50,.58,2.10,glass,.06);
  block(0,1.30,-.08,1.46,.12,1.95,'#f5b700',.05);
  block(0,1.42,.15,.60,.14,.25,'#f4f4f0',.02); // TAXI roof board
  block(0,.42,2.14,1.72,.18,.10,chrome,.03);
  block(0,.42,-2.14,1.72,.18,.10,chrome,.03);
  block(0,.58,2.05,1.10,.22,.08,chrome,.02);
  for(const k of [-1,1]){
   block(k*.62,.62,2.07,.24,.20,.08,lamp,.04);
   block(k*.62,.60,-2.07,.20,.22,.08,red,.03);
   for(const wz of [-1.22,1.22]){
    const axis=[.28,wz];
    tube(k*.80,.28,wz,.28,.22,rubber,axis);
    tube(k*.92,.28,wz,.14,.04,chrome,axis);
   }
  }
 }else{
   block(0,.71,-1.49,2.065,.26,2.52,dark,.04);
   block(0,1.014,-2.664,2.058,.59,.144,paint,.066);
   block(0,1.176,-2.741,.392,.082,.03,dark,.015);
   block(0,1.77,-.39,1.77,.12,.122,chrome,.04);
  }
  block(0,.57,-2.71,2.135,.219,.167,dark,.025);
  block(0,.574,-2.804,.66,.15,.04,'#efd489',.01);
  for(const k of [-1,1]){
   if(truck){
    for(let j=0;j<14;j++)block(k*1.052,1.74,-.33-.18*j,.044,2.107,.026,chrome);
    block(k*.563,1.752,-2.864,.049,2.13,.048,chrome);
   // Hindustan Ambassador Yellow Taxi (matching Kolkata_digital-Twin model_vehicles.py)
 }else if(taxi){
  block(0,.46,0,1.70,.48,4.25,'#f5b700',.08);
  block(0,.68,1.25,1.62,.28,1.45,'#f5b700',.07);
  block(0,.65,-1.35,1.60,.26,1.25,'#f5b700',.07);
  block(0,.98,-.08,1.50,.58,2.10,glass,.06);
  block(0,1.30,-.08,1.46,.12,1.95,'#f5b700',.05);
  block(0,1.42,.15,.60,.14,.25,'#f4f4f0',.02); // TAXI roof board
  block(0,.42,2.14,1.72,.18,.10,chrome,.03);
  block(0,.42,-2.14,1.72,.18,.10,chrome,.03);
  block(0,.58,2.05,1.10,.22,.08,chrome,.02);
  for(const k of [-1,1]){
   block(k*.62,.62,2.07,.24,.20,.08,lamp,.04);
   block(k*.62,.60,-2.07,.20,.22,.08,red,.03);
   for(const wz of [-1.22,1.22]){
    const axis=[.28,wz];
    tube(k*.80,.28,wz,.28,.22,rubber,axis);
    tube(k*.92,.28,wz,.14,.04,chrome,axis);
   }
  }
 }else{
    block(k*.96,1.026,-1.47,.18,.58,2.48,paint,.056);
    block(k*.96,1.328,-1.47,.18,.039,2.48,dark,.015);
    block(k*.831,1.475,-.39,.102,.64,.12,chrome,.039);
   }
   block(k*.871,.95,-2.767,.209,.44,.081,red,.027);
   block(k*.871,.901,-2.816,.205,.046,.026,lamp);
   block(k*.791,.992,2.521,.377,.179,.125,lamp,.04);
   block(k*.918,(roof+1.15)*.5,-.176,.154,roof-1.1,.176,paint,.044);
   block(k*.9,(roof+1.15)*.5,truck?2.23:1.53,.144,truck?1.41:1.015,.122,paint,.034,truck?-.2:-.692);
   block(k*1.1,1.39,1.47,.29,.219,.179,paint,.058);
   block(k*1.054,1.05,.046,.036,.061,.213,chrome);
   for(const z of (truck?[-2.137,-1.13,1.72]:[-1.77,1.72])){
    const axis=[.466,z];
    tube(k*.98,.466,z,.469,.34,rubber,axis);
    tube(k*1.153,.466,z,.316,.04,chrome,axis);
    tube(k*1.177,.466,z,.263,.03,dark,axis);
    for(let j=0;j<6;j++){
     const a=j*Math.PI/3;
     block(k*1.196,.466+.13*Math.cos(a),z+.13*Math.sin(a),.023,.224,.072,rim,0,a,0,0,axis);
    }
    tube(k*1.194,.466,z,.097,.062,chrome,axis);
   }
  }
 // Iconic Kolkata City Bus (WBTC AC-12 White-Blue & KB-22 Blue-Yellow)
 }else if(bus){
  const isKolkataBlue=paint==='#2476b5';
  const beltCol=isKolkataBlue?'#edb722':'#1b6db2';
  const roofCol='#f0f3f5';
  // Heavy chassis frame, bumpers & lower skirt panels
  block(0,.44,0,1.92,.26,7.40,dark,.03);
  block(0,.78,0,2.28,.54,7.58,paint,.06);
  // Signature Kolkata horizontal route belt & upper pier mullions
  block(0,1.18,0,2.31,.28,7.60,beltCol,.04);
  block(0,2.05,0,2.24,1.22,7.52,paint,.06);
  // Swept white coach roof + rooftop AC chiller pod (height max < 2.94m for geometry budget)
  block(0,2.68,0,2.26,.16,7.56,roofCol,.07);
  if(!isKolkataBlue){
   block(0,2.83,-.25,1.54,.16,2.85,'#dce2e6',.05);
   block(0,2.85,-.25,1.26,.08,2.45,dark,.02);
  // Hindustan Ambassador Yellow Taxi (matching Kolkata_digital-Twin model_vehicles.py)
 }else if(taxi){
  block(0,.46,0,1.70,.48,4.25,'#f5b700',.08);
  block(0,.68,1.25,1.62,.28,1.45,'#f5b700',.07);
  block(0,.65,-1.35,1.60,.26,1.25,'#f5b700',.07);
  block(0,.98,-.08,1.50,.58,2.10,glass,.06);
  block(0,1.30,-.08,1.46,.12,1.95,'#f5b700',.05);
  block(0,1.42,.15,.60,.14,.25,'#f4f4f0',.02); // TAXI roof board
  block(0,.42,2.14,1.72,.18,.10,chrome,.03);
  block(0,.42,-2.14,1.72,.18,.10,chrome,.03);
  block(0,.58,2.05,1.10,.22,.08,chrome,.02);
  for(const k of [-1,1]){
   block(k*.62,.62,2.07,.24,.20,.08,lamp,.04);
   block(k*.62,.60,-2.07,.20,.22,.08,red,.03);
   for(const wz of [-1.22,1.22]){
    const axis=[.28,wz];
    tube(k*.80,.28,wz,.28,.22,rubber,axis);
    tube(k*.92,.28,wz,.14,.04,chrome,axis);
   }
  }
 }else{
   for(const rz of [-1.4,1.2])block(0,2.78,rz,1.02,.07,.86,'#cfd6da',.02);
  }
  // Panoramic front windscreen & glowing route destination header board
  block(0,1.96,3.77,2.02,.98,.08,glass,.03,-.04);
  block(0,2.52,3.77,1.46,.16,.07,dark,.02);
  block(0,2.52,3.80,1.32,.11,.03,lamp);
  // Front slatted grille, dual headlamps, amber turn signals & yellow WB plate
  block(0,.88,3.80,1.32,.36,.06,dark,.02);
  for(let j=0;j<3;j++)block(0,.77+j*.10,3.84,1.24,.025,.02,chrome);
  block(0,.56,3.82,2.30,.24,.18,dark,.05);
  block(0,.58,-3.82,2.30,.24,.18,dark,.05);
  block(0,.57,3.92,.64,.14,.03,'#f2c42a',.01);
  block(0,.59,-3.92,.64,.14,.03,'#f2c42a',.01);
  block(0,2.02,-3.77,1.62,.62,.06,glass,.02);
  for(const k of [-1,1]){
   block(k*.86,.90,3.80,.36,.18,.08,lamp,.03);
   block(k*1.04,.90,3.79,.12,.14,.06,'#ff9a2e',.02);
   block(k*.94,1.02,-3.80,.20,.44,.08,red,.03);
   block(k*.94,1.32,-3.80,.18,.12,.06,'#ff9a2e',.02);
   // Continuous multi-pane side passenger windows + dark window mullions
   for(let b=0;b<5;b++){
    const wz=2.18-b*1.12;
    block(k*1.135,1.88,wz,.05,.78,.94,glass,.02);
    block(k*1.145,1.88,wz+.51,.05,.86,.08,dark,.01);
    if(isKolkataBlue)block(k*1.165,1.76,wz,.02,.03,.92,chrome);
   }
   // Curb-side folding front/rear passenger doors on left (+X) & right (-X) faces
   if(k===1){
    for(const dz of [2.95,-1.95]){
     block(k*1.135,1.36,dz,.06,1.88,.84,dark,.02);
     block(k*1.15,1.68,dz,.04,.96,.68,glass,.01);
    }
   }
   // Extended bus wing mirrors
   block(k*1.26,2.10,3.52,.22,.28,.12,dark,.03);
   block(k*1.18,2.14,3.56,.22,.05,.18,chrome);
   // Heavy coach axles & 6-lug wheels (r=.52)
   for(const wz of [-2.25,2.25]){
    const axis=[.52,wz];
    block(k*1.13,.96,wz,.12,.22,1.16,dark,.03);
    tube(k*1.04,.52,wz,.52,.36,rubber,axis);
    tube(k*1.22,.52,wz,.33,.04,rim,axis);
    tube(k*1.24,.52,wz,.26,.03,dark,axis);
    for(let j=0;j<6;j++){
     const a=j*Math.PI/3;
     block(k*1.25,.52+.14*Math.cos(a),wz+.14*Math.sin(a),.025,.24,.07,rim,0,a,0,0,axis);
    }
    tube(k*1.25,.52,wz,.09,.05,chrome,axis);
   }
  }
 // Hindustan Ambassador Yellow Taxi (matching Kolkata_digital-Twin model_vehicles.py)
 }else if(taxi){
  block(0,.46,0,1.70,.48,4.25,'#f5b700',.08);
  block(0,.68,1.25,1.62,.28,1.45,'#f5b700',.07);
  block(0,.65,-1.35,1.60,.26,1.25,'#f5b700',.07);
  block(0,.98,-.08,1.50,.58,2.10,glass,.06);
  block(0,1.30,-.08,1.46,.12,1.95,'#f5b700',.05);
  block(0,1.42,.15,.60,.14,.25,'#f4f4f0',.02); // TAXI roof board
  block(0,.42,2.14,1.72,.18,.10,chrome,.03);
  block(0,.42,-2.14,1.72,.18,.10,chrome,.03);
  block(0,.58,2.05,1.10,.22,.08,chrome,.02);
  for(const k of [-1,1]){
   block(k*.62,.62,2.07,.24,.20,.08,lamp,.04);
   block(k*.62,.60,-2.07,.20,.22,.08,red,.03);
   for(const wz of [-1.22,1.22]){
    const axis=[.28,wz];
    tube(k*.80,.28,wz,.28,.22,rubber,axis);
    tube(k*.92,.28,wz,.14,.04,chrome,axis);
   }
  }
 }else{
 const tail=utility?-2.01:-1.64,topRear=utility?-1.79:-.986,wind=van||auto?1.78:1.32,nose=van||auto?1.43:.58;
 const belt=.976+offset*.51,top=1.486+offset;
 skin([[.156,.772,-2.02,2.03,.27],[.24,.916,-2.16,2.169,.228],[.43,.95,-2.19,2.22,.245],[.704,.94,-2.171,2.206,.26],[.832,.921,-2.16,2.118,.251],[belt,.872,-2.053,wind,.167]],paint,.28);
 skin([[belt-.058,.865,tail-.121,wind+.058,.144],[belt+.091,.847,tail+.021,wind-.081,.14],[top-.06,.739,topRear,nose,.191],[top,.652,topRear+.064,nose-.018,.129]],glass,.16);
 skin([[top-.053,.741,topRear-.06,nose+.056,.167],[top+.012,.73,topRear-.091,nose+.018,.156],[top+.075,.61,topRear+.048,nose-.132,.25]],auto?'#e6b644':paint,.29);
 block(0,.235,0,1.885,.124,4.31,dark,.059);
 block(0,.54,2.216,1.09,.323,.046,dark,.034);
 for(let j=0;j<5;j++)block(0,.428+.052*j,2.249,1.039,.012,.016,j===4?chrome:'#333940');
 block(0,.735,2.211,1.14,.029,.031,chrome);
 block(0,.321,2.17,1.63,.089,.073,dark,.034);
 block(0,.316,-2.175,1.54,.133,.059,dark,.026);
 block(0,.771,-2.172,1.41,.041,.038,chrome);
 for(const side of [-1,1]){
  const z=side>0?2.262:-2.213;
  block(0,side>0?.446:.605,z,.585,.134,.035,side>0?'#e4e3d5':'#eedaa2',.016);
  for(let i=-3;i<=3;i++)block(i*.061,side>0?.451:.61,z+.02*side,.025,.056,.008,dark);
  block(side*.71,.734,2.134,.49,.183,.112,dark,.04,-.17,.42*side);
  block(side*.71,.737,2.15,.447,.127,.117,lamp,.035,-.17,.42*side);
  block(side*.71,.74,2.199,.412,.014,.021,chrome,0,-.17,.42*side);
  block(side*.73,.687,2.193,.366,.028,.048,chrome,.01,0,.34*side);
  block(side*.751,.722,-2.13,.381,.19,.103,red,.041,0,-side*.37);
  block(side*.746,.711,-2.172,.33,.04,.054,lamp,0,0,-side*.37);
  block(side*.814,.479,2.155,.11,.057,.095,lamp,.024);
  block(side*.966,belt+.131,wind-.289,.267,.128,.213,paint,.063);
  block(side*.997,belt+.135,wind-.388,.186,.081,.029,glass,.014);
  block(side*.914,.265,0,.061,.111,2.17,dark);
  block(side*.888,belt-.067,(tail+wind)/2,.04,.033,wind-tail,chrome);
  block(side*.804,(top+belt)/2,-.271,.061,top-belt+.01,.139,dark,0,0,0,side*.23);
  for(const [start,end] of [[tail,topRear],[wind,nose]]){
   const delta=end-start,dy=top-belt;
   block(side*.763,belt+dy*.5,(start+end)*.5,.082,Math.hypot(delta,dy),.089,paint,.024,Math.atan2(delta,dy),0,side*.178)
  }
  if(suv||van)block(side*.58,top+.118,-.507,.079,.069,2.15,chrome,.03);
  if(van)block(side*.841,belt+.318,-1.226,.067,.702,1.42,paint,.029);
  for(const j of [-1,1]){
   block(side*.923,belt-.174,j*.56-.511,.059,.036,.197,chrome,.013);
   const z=j*1.394,y=.364,axis=[y,z];
   tube(.941*side,y,z,.399,.064,dark);
   tube(.911*side,y,z,.359,.238,rubber,axis);
   tube(1.033*side,y,z,.246,.014,'#969a98',axis);tube(1.043*side,y,z,.226,.014,'#34373a',axis);
   for(let k=0;k<7;k++){
    const a=k*Math.PI*2/7;
    block(side*1.055,y+.123*Math.cos(a),z+.123*Math.sin(a),.021,.201,.047,rim,0,a,0,0,axis)
   }
   tube(1.062*side,y,z,.069,.039,chrome,axis)
  }
  block(side*.853,belt-.043,wind-.054,.047,.11,.27,dark,.02);
  for(const zz of [-1.024,-.265,.99])block(side*.937,.635,zz,.008,.446,.009,'#485052');
 }
 if(hatch||suv){
   block(0,top+.054,-1.91,1.57,.084,.402,paint,.037);
   block(0,top+.017,-2.11,.771,.029,.022,red);
   block(0,belt+.026,-2.148,1.502,.061,.047,dark,.014);
   block(0,.704,-2.19,1.547,.04,.024,red);
   block(0,.72,-2.225,.151,.078,.038,chrome,.017);
   for(const k of [-1,1]){
    block(k*.66,.263,-2.206,.243,.093,.081,chrome,.037);
    block(k*.66,.26,-2.241,.191,.066,.025,dark,.015);
   }
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,a,size] of [['position',pos,3],['normal',nrm,3],['color',rgb,3],['finish',props,2],['axle',axes,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,size));
 g.setIndex(index);g.computeBoundingSphere();cache.set(key,g);return g
}
const shader=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,envMap:finish('lighting'),envMapIntensity:.71});
shader.onBeforeCompile=function(s){
 s.vertexShader='attribute vec2 finish,axle; varying vec2 coat; uniform float rollAngle,steering;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
  #include <beginnormal_vertex>
  coat=finish;
  float angle=0.;
  #ifndef USE_INSTANCING
    angle=rollAngle*step(.01,axle.x);
  #endif
  mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  objectNormal.yz=spin*objectNormal.yz;
  float turn=steering*step(.01,axle.y);
  mat2 yawWheel=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
  objectNormal.xz=yawWheel*objectNormal.xz;
 `).replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.yz=axle+spin*(transformed.yz-axle);
  vec2 hub=vec2(sign(position.x)*(axle.x>.50?1.04:axle.x>.42?.98:.911),axle.y);
  transformed.xz=hub+yawWheel*(transformed.xz-hub);
 `);
 s.uniforms.steering={value:0};s.uniforms.brake={value:0};s.uniforms.rollAngle={value:0};s.uniforms.darkness={value:0};
 s.fragmentShader='varying vec2 coat; uniform float darkness,brake;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=coat.x;').replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  float tag=coat.y;
  if(tag==1.)totalEmissiveRadiance+=vec3(1.,.87,.62)*(.21+1.92*darkness);
  if(tag==2.)totalEmissiveRadiance+=vec3(.45,.02,.006)*(.59+darkness+brake*4.);
  if(tag>2.5){
    vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float towers=fract(atan(r.z,r.x)*5.5);
    float roof=.08+.22*fract(sin(floor(atan(r.z,r.x)*5.5)*36.9)*783.);
    float sky=smoothstep(roof-.055,roof+.04,r.y);
    float glint=smoothstep(.16,.25,towers)*(1.-smoothstep(.64,.76,towers));
    float windows=glint*step(.62,fract(r.y*47.))*(1.-sky)*step(0.,r.y);
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    float glass=1.-step(3.5,tag);
    totalEmissiveRadiance+=mix(vec3(.043,.045,.037),vec3(.48,.62,.72),sky)*(.084+edge*.37+glass*.179)*(1.-.78*darkness);
    totalEmissiveRadiance+=vec3(.94,.68,.38)*windows*glass*(.03+.087*darkness);
  }
 `);
 this.userData.program=s
};
function attach(mesh){
 mesh.receiveShadow=true;
 mesh.onBeforeRender=(renderer,scene,cam,g,mat)=>{
  const u=mat.userData.program?.uniforms;
  mat.envMapIntensity=.78-.64*(scene.userData.lightLevel||0);
  if(u){u.brake.value=mesh.userData.brake||0;u.steering.value=mesh.userData.steer||0;u.darkness.value=scene.userData.lightLevel||0;u.rollAngle.value=mesh.userData.roll||0;mat.uniformsNeedUpdate=true}
 }
}
const contact=new T.MeshBasicMaterial({color:'#101317',transparent:true,opacity:.48,depthWrite:false});
contact.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 uvFoot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nuvFoot=uv-.5;');
 s.fragmentShader='varying vec2 uvFoot;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.32,.5,max(abs(uvFoot.x),abs(uvFoot.y)));')
};
const shadow=new T.PlaneGeometry(2.82,5.72).rotateX(-Math.PI/2);
export function motor(scene,kind,paint,hero=false){
 if(hero&&kind==='car')return coupe(scene,paint,new T.Mesh(shadow,contact));
 const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,envMap:finish('lighting'),envMapIntensity:.71});
 body.onBeforeCompile=shader.onBeforeCompile;
 const g=new T.Group(),m=new T.Mesh(shell(kind,paint),body),base=new T.Mesh(shadow,contact);
 attach(m);base.position.y=.027;g.add(m,base);scene.add(g);
 if(kind==='auto')g.scale.set(.81,1,.77);
 if(kind==='hatchback')g.scale.set(1,1.022,.894);
 if(kind==='pickup'||kind==='truck')base.scale.set(1.19,1,1.31);
 if(kind==='bus')base.scale.set(1.24,1,1.62);
 g.userData.control=(steer,brake)=>{m.userData.steer=steer*.37;m.userData.brake=brake?1:0};
 g.userData.roll=distance=>{m.userData.roll=distance/(kind==='bus'?.52:(kind==='pickup'||kind==='truck')?.466:.359)};
 return g
}
export function parkCars(scene,locations){
 const byCell=new Map(),dummy=new T.Object3D();
 for(const item of locations){
  const key=item.color+Math.floor(item.x/310);
  if(!byCell.has(key))byCell.set(key,[]);byCell.get(key).push(item)
 }
 for(const list of byCell.values()){
  const kind=list[0].x%5<1?'roxx':list[0].x%4<1?'thar':list[0].x%3<1?'suv':'car';
  const g=shell(kind,list[0].color);
  const bodyMesh=new T.InstancedMesh(g,shader,list.length);attach(bodyMesh);
  const shadowMesh=new T.InstancedMesh(shadow,contact,list.length);
  list.forEach((item,i)=>{
   const {x,y,z,a}=item;
   item.kind=kind;item.mesh=bodyMesh;item.shadowMesh=shadowMesh;item.slot=i;
   dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.updateMatrix();bodyMesh.setMatrixAt(i,dummy.matrix);
   dummy.position.set(x,y+.025,z);dummy.updateMatrix();shadowMesh.setMatrixAt(i,dummy.matrix);
  });
  for(const m of [bodyMesh,shadowMesh]){m.computeBoundingSphere();m.userData.cell=true;scene.add(m)}
 }
}
