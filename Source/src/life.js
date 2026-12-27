import * as T from 'three';
import {newtownTrafficSegments,NEWTOWN_BOUNDS} from './newtown.js';
import {makeAvatar,skinTones} from './avatar.js';
import {station,north,south} from './pond.js';
import {rides,roads,minor,island,crossings,roadHalfWidth,laneHalfWidth} from './layout.js';
import {isTwoWheeler,isCycleKind,specOf} from './vehicles.js';
import {testCircleCircle,testOBBOBB,resolveImpulse} from './physics.js';
const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(.5,.5,1,12);
const materials=new Map();
function piece(group,c,x,y,z,w,h,d,geo=cube,a=0,b=0){
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.1}));
 const m=new T.Mesh(geo,materials.get(c));m.position.set(x,y,z);m.rotation.set(a,0,b);m.scale.set(w,h,d);group.add(m);return m
}
import {twoWheeler} from './transport.js';
import {motor} from './motor.js';
function model(scene,kind,color,software,hero){
 if(!software&&isTwoWheeler(kind))return twoWheeler(scene,kind,color);
 if(!software&&['car','suv','thar','roxx','van','auto','taxi','pickup','truck','hatchback','bus'].includes(kind))return motor(scene,kind,color,hero);
 return vehicle(scene,kind,color)
}
function vehicle(scene,kind,color){
 const g=new T.Group();scene.add(g);
 const B=(...v)=>piece(g,...v),steel='#364548',cream='#fff2cb',glass='#284052',dark='#1e242b',red='#c9342c';
 if(isTwoWheeler(kind)){
  const cycle=isCycleKind(kind),mtb=kind==='mtb',cargo=kind==='delivery_cycle';
  const sport=kind==='sportbike',scooter=kind==='scooter',commuter=kind==='commuter_bike'||kind==='bike';
  const tireR=mtb?.98:sport?.92:scooter?.72:.90;
  const tireW=mtb?.25:sport?.26:scooter?.22:.15;
  const wheelZ=sport?.94:scooter?.72:.84;
  for(let k of [-1,1]){
   B('#1d2228',0,tireR*.52,k*wheelZ,tireR,tireW,tireR,drum,0,Math.PI/2);
   B('#c2c5bd',0,tireR*.52,k*wheelZ,tireR*.68,tireW+.015,tireR*.68,drum,0,Math.PI/2);
   B('#596064',0,tireR*.52,k*wheelZ,tireR*.4,tireW+.025,tireR*.4,drum,0,Math.PI/2);
   B(color,0,.78,k*.42,cycle?.08:.12,cycle?.09:.13,1.12,cube,k*.54);
  }
  B(color,0,1.08,.12,cycle?.09:.16,cycle?.09:.14,1.22);
  B(dark,0,1.14,-.28,cycle?.34:.52,.16,.66); // seat
  B(steel,0,1.02,.68,.11,1.12,.11,cube,-.22); // fork
  B(steel,0,1.58,.54,mtb?1.32:1.08,.11,.13); // handlebars
  if(cycle&&!mtb&&!cargo){
   // City cycle front woven basket
   B('#8f6942',0,1.32,.86,.56,.34,.38);
  }
  if(cargo){
   // Delivery cycle insulated cargo box + heavy rack
   B('#f0f2f5',0,1.52,-.78,.96,.82,.92);
   B(color,0,1.54,-.78,.99,.18,.95);
   B('#2a3136',0,1.06,-.78,.94,.1,1.05);
  }
  if(scooter){
   // Step-through scooter apron & rear body panel
   B(color,0,.92,.56,.68,.86,.44);
   B(cream,0,1.24,.82,.42,.22,.08);
   B(dark,0,.56,0,.58,.14,.88); // floorboard
   B(color,0,.88,-.54,.72,.52,.86);
   B(red,0,.92,-1.0,.42,.16,.07);
  }else if(sport){
   // Aggressive sportbike fairing, windscreen & swept exhaust
   B(color,0,1.02,.46,.76,.74,.96);
   B(glass,0,1.44,.76,.56,.34,.42,cube,.45);
   B(cream,0,1.08,.96,.48,.18,.08);
   B('#f5f7fa',0,1.22,.1,.62,.38,.78); // fuel tank
   B(color,0,1.08,-.74,.48,.28,.86,cube,-.22); // sharp tail
   B('#a6adb2',.38,.66,-.62,.14,.16,.88,cube,-.18); // exhaust
   B(red,0,1.12,-1.16,.32,.1,.06);
  }else if(commuter){
   // Upright commuter motorcycle
   B(color,0,1.18,.2,.54,.36,.78); // fuel tank
   B(steel,0,.78,-.05,.46,.42,.62); // engine block
   B(cream,0,1.22,.78,.36,.32,.16,drum,Math.PI/2,0); // round headlight
   B('#a6adb2',.36,.58,-.48,.12,.12,1.1); // chrome exhaust
   B(red,0,1.06,-.96,.28,.14,.06);
  }
 }else if(kind==='pickup'){
  // Rugged Pickup Truck: tall cab + open cargo bed + roll-bar + bull-bar
  B(dark,0,.56,0,2.52,.36,5.55); // heavy chassis
  B(color,0,1.06,1.25,2.58,.96,2.85); // front hood + cab lower
  B(glass,0,1.94,.76,2.34,.88,1.85); // cab greenhouse
  B(color,0,2.42,.74,2.42,.18,1.96); // cab roof
  // Open cargo bed (floor + side walls + tailgate)
  B(dark,0,.82,-1.52,2.52,.18,2.55); // bed floor
  B(color,1.18,1.22,-1.52,.22,.78,2.58); // right bed rail
  B(color,-1.18,1.22,-1.52,.22,.78,2.58); // left bed rail
  B(color,0,1.22,-2.72,2.56,.78,.22); // tailgate
  // Roll-bar & bull-bar
  B(steel,.95,1.92,-.36,.12,.92,.12);
  B(steel,-.95,1.92,-.36,.12,.92,.12);
  B(steel,0,2.36,-.36,2.0,.12,.12);
  B(steel,0,.82,2.82,2.32,.34,.22);
  for(let k of [-1,1]){
   B(dark,k*1.26,.58,1.72,1.16,.48,1.16,drum,0,Math.PI/2);
   B('#c8ccc4',k*1.26,.58,1.72,.64,.52,.64,drum,0,Math.PI/2);
   B(dark,k*1.26,.58,-1.68,1.16,.48,1.16,drum,0,Math.PI/2);
   B('#c8ccc4',k*1.26,.58,-1.68,.64,.52,.64,drum,0,Math.PI/2);
   B(cream,k*.86,1.14,2.72,.52,.28,.12);
   B(red,k*.92,1.18,-2.84,.42,.26,.1);
  }
 }else if(kind==='truck'){
  // Normal Heavy Cargo Truck: elevated cab + large enclosed cargo box + dual rear axle
  B(dark,0,.62,0,2.74,.42,7.35); // frame rail
  // Forward cab
  B(color,0,1.42,2.35,2.68,1.52,2.22);
  B(glass,0,2.14,2.72,2.46,.92,1.42);
  B(color,0,2.76,2.32,2.72,.28,2.26);
  B(dark,0,1.12,3.52,2.3,.54,.18); // grille
  B('#b7bdc2',0,.62,3.58,2.76,.34,.26); // heavy bumper
  // Large cargo container box
  B('#eceae2',0,2.26,-1.18,2.86,2.88,4.68);
  B(color,0,2.26,-1.18,2.9,.38,4.7); // side stripe
  B('#9ea6aa',0,.86,-1.18,2.88,.2,4.72); // bed sill
  // Rear cargo doors
  B('#c9cfd1',0,2.26,-3.54,2.76,2.72,.12);
  B(steel,.0,2.26,-3.62,.08,2.68,.06);
  // Roof clearance lights
  for(const ox of [-.9,0,.9])B('#ffaa2b',ox,3.78,-1.18,.18,.12,4.62);
  for(let k of [-1,1]){
   B(dark,k*1.32,.62,2.48,1.22,.5,1.22,drum,0,Math.PI/2);
   B('#c8ccc4',k*1.32,.62,2.48,.66,.54,.66,drum,0,Math.PI/2);
   // Dual rear axles
   for(const rz of [-1.2,-2.52]){
    B(dark,k*1.34,.62,rz,1.22,.62,1.22,drum,0,Math.PI/2);
    B('#c8ccc4',k*1.34,.62,rz,.66,.66,.66,drum,0,Math.PI/2);
   }
   B(cream,k*.92,1.02,3.56,.52,.28,.12);
   B(red,k*1.04,.96,-3.6,.46,.22,.1);
   B(steel,k*1.52,2.1,2.82,.14,.58,.24); // tall truck mirror
  }
 }else if(kind==='hatchback'){
  // Compact sporty hatchback
  B(color,0,.78,0,2.32,.92,3.96);
  B(glass,0,1.56,-.32,2.08,.76,2.52);
  B(color,0,1.98,-.36,2.14,.16,2.62);
  B(dark,0,2.06,-1.68,2.08,.12,.38); // rear roof spoiler
  for(let k of [-1,1]){
   for(let j of [-1,1])B(dark,k*1.12,.48,j*1.28,.94,.38,.94,drum,0,Math.PI/2);
   B(cream,k*.74,.96,2.0,.52,.24,.1);
   B(red,k*.74,1.02,-2.0,.46,.26,.1);
  }
 }else{
  const auto=kind==='auto',van=kind==='van',suv=kind==='suv'||kind==='thar'||kind==='roxx';
  B(color,0,.87,0,2.56,1.06,4.99);
  B(glass,0,1.84,-.24,2.31,.97,van?4.3:3.18);
  B(auto?'#ecc54c':color,0,2.36,-.24,2.37,.17,van?4.45:3.28);
  if(van)B('#e2e5de',0,1.95,-1.01,2.45,1.31,2.87);
  if(auto)B('#f9ba36',0,1.18,0,2.59,.24,5);
  for(let k of [-1,1]){
   for(let j of [-1,1])B('#202b30',k*1.19,.52,j*1.52,1.02,.42,1.02,drum,0,Math.PI/2);
   B('#293134',k*.98,.39,-1.52,.52,.61,.81);
   B(color,k*1.17,1.86,-.23,.11,1,.18);B('#fff1b7',k*.81,1.06,2.53,.61,.32,.1);
   B('#b6362e',k*.81,1.1,-2.53,.55,.28,.1);B(steel,k*1.35,1.62,1.12,.31,.18,.15);
   if(suv)B(steel,k*.89,2.49,-.18,.12,.14,2.81)
  }
  B(steel,0,.47,-2.515,2.45,.17,.14);
  B(steel,0,1.31,-2.51,2.51,.053,.075);
  B(steel,0,1.87,-1.86,.067,.86,.09);
  B(steel,0,.86,2.51,.83,.4,.1);B(cream,0,.77,-2.51,.61,.18,.06);
  if(!auto&&!van&&!suv)g.scale.y=.8;
  if(auto)g.scale.set(.8,1,.76)
 }
 return g
}
// Riding uses the same camera-relative joystick as walking. Keep motor traffic on paving.
const drives=[
 ...roads.slice(1).flatMap((road,ri)=>road.slice(1).map(([X,Z],i)=>{const [x,z]=road[i],dx=X-x,dz=Z-z;return {x,z,dx,dz,len2:dx*dx+dz*dz,hw:roadHalfWidth(ri+1)}})),
 ...minor.flatMap((road,j)=>road.slice(1).map(([X,Z],i)=>{const [x,z]=road[i],dx=X-x,dz=Z-z;return {x,z,dx,dz,len2:dx*dx+dz*dz,hw:laneHalfWidth(j)}})),
];
export function onStreet(x,z,car=false){
 if(x>94&&x<1323&&Math.abs(z-420)>(car?5:4)&&Math.abs(z-420)<(car?19:20))return true;
 const ring=Math.hypot(x-island.x,z-island.z);
 if(ring<10)return ring>(car?5.6:4.8)&&ring<(car?8.6:9.3);
 if(Math.abs(z-420)<16&&crossings.some(k=>Math.abs(x-k)<(car?2.9:4)))return true;
 for(const {x:u,z:v,dx,dz,len2,hw} of drives){
  const r=Math.max(1.2,hw-(car?0.75:0));
  if(Math.abs(x-u-dx*.5)>Math.abs(dx)*.5+r+1||Math.abs(z-v-dz*.5)>Math.abs(dz)*.5+r+1)continue;
  const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/len2));
  if((u+t*dx-x)**2+(v+t*dz-z)**2<r*r)return true
 }
 return false
}
export function life(scene,world,coarse){
 const create=(kind,color,hero)=>model(scene,kind,color,world.software,hero);
 const fleetColors=['#2a8f88','#c54835','#fcce6b','#f79638','#4775af','#34495e','#c0392b','#f3f4f6','#27ae60','#e67e22','#1d6f5c','#d93025','#2c3e50','#8e44ad','#2980b9','#e89e2e'];
 const fleet=rides.map((v,i)=>{
  const sp=specOf(v.ride);
  const root=create(v.ride,v.color||(v.ride==='car'?'#9c2833':fleetColors[i%fleetColors.length]),true);
  const ang=v.angle!==undefined?v.angle:(!isTwoWheeler(v.ride)?-Math.PI/2:0);
  root.position.set(v.x,.11,v.z);root.rotation.y=ang;
  const point={
   ...v,root,type:'ride',
   mass:sp.mass,halfW:sp.halfW,halfL:sp.halfL,restitution:sp.restitution,friction:.34,
   vx:0,vz:0,angVel:0,angle:ang,
  };
  world.points.push(point);return point
 });
 const strangerNames=['Rohan','Ananya','Kabir','Zoya','Vikram','Meera','Arjun','Sana','Dev','Tara','Ishaan','Riya','Nikhil','Aditi','Karan','Pooja','Siddharth','Neha','Aryan','Diya'];
 const walkers=Array.from({length:coarse?16:22},(_,i)=>{
  const color=['#a65a43','#49776c','#cf985b','#6779a1','#814759','#594956','#e7e3d6'][i%7],tone=skinTones[i%5],style=[0,1,4,3,2,5,7,0][i%8];
  const a=makeAvatar(scene,color,tone,style);
  if(!world.software)a.dress(color,style,tone,{gender:i%2?'female':'male',body:i%3,outfit:[3,4,2,0,1][i%5],pantColor:['#31333b','#314064','#695e52'][i%3],eyewear:i%6===2?1:0});
  a.root.scale.setScalar(i===5||i===6?.69:.92);
  a.strangerName=strangerNames[i%strangerNames.length];
  a.strangerId='npc-'+i;
  a.phys={x:0,z:0,ox:0,oz:0,vx:0,vz:0,mass:i===5||i===6?48:72,radius:i===5||i===6?.36:.46,restitution:.25,friction:.24,stumble:0,stX:0,stZ:0};
  return a
 });
 const cyclists=[create('cycle','#2c635d'),create('cycle','#e38f37')];
 const trafficTypes=['auto','thar','roxx','suv','car','van','pickup','truck','bus','hatchback','sportbike','scooter'];
 const trafficColors=['#236650','#9baebb','#d34c37','#e9e1d6','#3b6e8c','#d8dde2','#2c786c','#c0392b','#d3a33a'];
 const traffic=Array.from({length:36},(_,i)=>{
  const kind=trafficTypes[i%trafficTypes.length];
  const color=kind==='bus'?(i%2?'#2476b5':'#f2f5f8'):trafficColors[i%trafficColors.length];
  const sp=specOf(kind),dir=i%2?-1:1;
  return {
   kind,color,g:create(kind,color),
   speed:8,x:99+i*33.6,z:i%2?431:409,laneZ:i%2?431:409,dir,
   angle:dir*Math.PI/2,
   mass:sp.mass,halfW:sp.halfW,halfL:sp.halfL,restitution:sp.restitution,friction:.36,
   vx:dir*8,vz:0,angVel:0,hitYaw:0,hitTimer:0,
  };
 });
 // 14 live ambient city traffic cars/buses/autos streamed dynamically along nearby New Town MAR & AA-I/II/III arteries
 const cityTraffic=coarse?[]:Array.from({length:14},(_,i)=>{
  const kind=trafficTypes[(i*3)%trafficTypes.length];
  const color=kind==='bus'?(i%2?'#2476b5':'#f2f5f8'):trafficColors[(i*5)%trafficColors.length];
  const sp=specOf(kind);
  const g=create(kind,color);
  g.visible=false;
  return {kind,color,g,seg:null,f:0,dir:i%2?1:-1,x:0,z:0,angle:0,speed:10+i%5,mass:sp.mass,halfW:sp.halfW,halfL:sp.halfL,restitution:sp.restitution,friction:.36,vx:0,vz:0};
 });
 const flock=Array.from({length:7},(_,i)=>{
  let bird=new T.Group();scene.add(bird);
  for(let j of [-1,1])piece(bird,'#364641',j*.47,0,0,1,.071,.33);
  return bird
 });
 const remoteVehicles=new Map();
 function peers(remote){
   for(const [key,r] of remote){
    let v=remoteVehicles.get(key);
    if(v&&v.name!==r.ride){scene.remove(v);remoteVehicles.delete(key);v=null}
    if(!r.ride)continue;
    if(!v){v=create(r.ride,'#f4b746');v.name=r.ride;remoteVehicles.set(key,v)}
    v.position.copy(r.avatar.root.position);v.rotation.y=r.avatar.root.rotation.y
   }
   for(const [key,v] of remoteVehicles)if(!remote.has(key)){scene.remove(v);remoteVehicles.delete(key)}
 }
 function tick(p,t,dt,phase,remote,racer=null){
  peers(remote);
  for(const f of fleet){
   const m=f.root,u=m.userData;
   // Integrate parked-vehicle sliding & yaw recoil after a collision
   if(Math.hypot(f.vx,f.vz)>.04||Math.abs(f.angVel)>.01){
    const nx=f.x+f.vx*dt,nz=f.z+f.vz*dt;
    if(nx>NEWTOWN_BOUNDS.minX+20&&nx<NEWTOWN_BOUNDS.maxX-20&&nz>NEWTOWN_BOUNDS.minZ+20&&nz<NEWTOWN_BOUNDS.maxZ-20){f.x=nx;f.z=nz;}
    else{f.vx*=-.3;f.vz*=-.3;}
    f.angle=(f.angle??m.rotation.y)+f.angVel*dt;
    const damp=Math.exp(-5.8*dt);
    f.vx*=damp;f.vz*=damp;f.angVel*=Math.exp(-6.5*dt);
    if(Math.hypot(f.vx,f.vz)<.04){f.vx=0;f.vz=0;}
    if(Math.abs(f.angVel)<.01)f.angVel=0;
    m.position.set(f.x,.11,f.z);m.rotation.y=f.angle;
   }
   m.visible=!racer||f===racer||f.z<424||f.z>439||f.x<340||f.x>1025;
   if(!u.roll)continue;
   u.travel=(u.travel||0)+(m.position.x-(u.prevX??m.position.x))*Math.sin(m.rotation.y)+(m.position.z-(u.prevZ??m.position.z))*Math.cos(m.rotation.y);
   u.prevX=m.position.x;u.prevZ=m.position.z;u.roll(u.travel)
  }
  const daylight=phase!=='night';
  for(let i=0;i<walkers.length;i++){
   const w=walkers[i],r=i%4,d=i%2?1:-1,ph=w.phys;
   let x,z,angle,atRest=false;
   if(i===0||i===1){
    const k=(t*(i===1?3.84:2.24)+i*38+15)%128;
    x=711+(i===1?.89:-.89);z=551+Math.min(k,128-k);angle=k>64?Math.PI:0
   }else if(i>=11&&i<=14){
    const travel=(t*(i===12?3.19:1.62)+[0,59,110,159][i-11])%320;
    x=755+Math.min(travel,320-travel);z=342+(i%2?1:-1)*1.53;
    angle=travel<160?Math.PI/2:-Math.PI/2;
   }else if(i===5||i===6){
    x=635+Math.sin(t*.86+i)*1.15;z=541+Math.cos(t*.86+i)*1.36;angle=t*.86+i+Math.PI/2
   }else if(i===2||i===3){
    x=721.7+i%2*2.2;z=542.65;atRest=true;angle=(i===2?1:-1)*1.35
   }else if(i===4){
    const q=world.points.find(q=>q.name==='Pond bench'&&q.x>736);
    x=q.x;z=q.z;angle=q.angle;atRest=true
   }else if(i===7||i===8){
    x=711+101*Math.sin(t*.068+i);z=548+(i===7?-1:1);angle=Math.cos(t*.068+i)>0?Math.PI/2:-Math.PI/2
   }else{
    let u=547+(i*67+t*(2.16+r*.58))%610,dir=u>852?-1:1;if(dir<0)u=1704-u;
    const q=station(u,r<2?north:south,d*.38);x=q.x;z=q.z;angle=Math.PI/2*dir-q.a
   }
   // Apply dynamic knockback displacement + smooth spring recovery to route
   if(i!==4){
    ph.ox+=ph.vx*dt;ph.oz+=ph.vz*dt;
    const damp=Math.exp(-5.5*dt);
    ph.vx*=damp;ph.vz*=damp;
    const rec=Math.exp(-1.4*dt);
    ph.ox*=rec;ph.oz*=rec;
    const mag=Math.hypot(ph.ox,ph.oz);
    if(mag>6){ph.ox*=6/mag;ph.oz*=6/mag;}
   }else{ph.ox=ph.oz=ph.vx=ph.vz=0;}
   ph.x=x+ph.ox;ph.z=z+ph.oz;
   ph.stumble=Math.max(0,ph.stumble-dt*2.4);
   w.root.visible=(daylight||i%3===0)&&Math.hypot(ph.x-p.x,ph.z-p.z)<78;
   const cycle=i===7||i===8;
   if(cycle){
    const c=cyclists[i-7];c.visible=w.root.visible;c.userData.roll?.(t*4);c.position.set(ph.x,.09,ph.z);c.rotation.y=angle
   }
   w.shadow.visible=w.root.visible;
   if(!w.root.visible)continue;
   w.root.position.set(ph.x,0,ph.z);w.root.rotation.y=angle;
   w.update(t*(i===1?1.26:.71)+i,!atRest,0,atRest&&i!==4&&Math.sin(t+i)>.89,i===4,'',cycle?'cycle':'',0,false,0,1,false,cycle?t*4:undefined,ph.stumble>0.15);
   if(w.body&&ph.stumble>0.01){w.body.rotation.x=ph.stX*ph.stumble;w.body.rotation.z=ph.stZ*ph.stumble;}
   else if(w.body){w.body.rotation.x=0;w.body.rotation.z=0;}
  }
  // Solid pedestrian-vs-pedestrian separation so two NPCs never walk straight through each other
  for(let i=0;i<walkers.length;i++){
   const a=walkers[i];if(!a.root.visible||i===4)continue;
   for(let j=i+1;j<walkers.length;j++){
    const b=walkers[j];if(!b.root.visible||j===4)continue;
    const hit=testCircleCircle(a.phys.x,a.phys.z,a.phys.radius,b.phys.x,b.phys.z,b.phys.radius);
    if(!hit)continue;
    const res=resolveImpulse(a.phys,b.phys,hit);
    if(res){
     a.phys.ox+=a.phys.x-a.root.position.x;a.phys.oz+=a.phys.z-a.root.position.z;
     b.phys.ox+=b.phys.x-b.root.position.x;b.phys.oz+=b.phys.z-b.root.position.z;
     a.root.position.set(a.phys.x,0,a.phys.z);b.root.position.set(b.phys.x,0,b.phys.z);
    }
   }
  }
  for(let i=0;i<traffic.length;i++){
   const v=traffic[i],{g,dir}=v;
   if(v.hitTimer>0){
    // Post-collision Newtonian free-slide physics before regaining lane control
    v.hitTimer=Math.max(0,v.hitTimer-dt);
    v.x=99+(v.x-99+v.vx*dt+1222)%1222;
    v.z+=v.vz*dt;
    v.hitYaw+=v.angVel*dt;
    v.angVel*=Math.exp(-5.2*dt);
    v.vx*=Math.exp(-2.8*dt);
    v.vz*=Math.exp(-3.4*dt);
    v.speed=Math.max(0,v.vx*dir);
   }else{
    const z=v.z;
    const front=(p.x-v.x)*dir;
    const stop=(front>-2&&front<9&&Math.abs(p.z-z)<3)||Array.from(remote.values()).some(r=>Math.abs(r.target.z-z)<3&&(r.target.x-v.x)*dir>0&&(r.target.x-v.x)*dir<9);
    const slow=[178,393,704,864,1116,1230].some(x=>Math.abs(x-v.x)<16);
    let gap=front>=0&&Math.abs(p.z-z)<3?front-6:Infinity;
    for(const other of traffic)if(other!==v&&other.dir===dir&&Math.abs(other.z-z)<3){
     const dx=((other.x-v.x)*dir+1222)%1222;
     gap=Math.min(gap,dx-7.5)
    }
    const target=stop?0:Math.min(slow?5.5:12,Math.sqrt(15*Math.max(0,gap)));
    v.speed+=T.MathUtils.clamp(target-v.speed,-dt*8,dt*3.4);
    const step=stop?0:Math.min(dt*v.speed,Math.max(0,gap));
    v.x=99+(v.x-99+dir*step+1222)%1222;
    // Gently pull back toward lane centerline & straight heading after a bump
    v.z+=(v.laneZ-v.z)*(1-Math.exp(-dt*1.6));
    v.hitYaw*=Math.exp(-dt*3.5);
    v.angVel=0;
    v.vx=dir*v.speed;
    v.vz=0;
    g.userData.control?.(0,stop||target<v.speed);
   }
   v.angle=dir*Math.PI/2+v.hitYaw;
   g.visible=!(racer&&dir<0)&&(daylight||i%3===0)&&Math.hypot(p.x-v.x,p.z-v.z)<160;
   g.userData.roll?.(v.x*dir);g.position.set(v.x,.09,v.z);g.rotation.y=v.angle
  }
  // Chain-reaction traffic-vs-traffic collisions whenever a bumped vehicle slides into another lane
  for(let i=0;i<traffic.length;i++){
   const a=traffic[i];if(a.hitTimer<=0)continue;
   for(let j=0;j<traffic.length;j++){
    if(i===j)continue;
    const b=traffic[j];if(Math.abs(a.x-b.x)>6.5||Math.abs(a.z-b.z)>6.5)continue;
    const hit=testOBBOBB(a.x,a.z,a.angle,a.halfW,a.halfL,b.x,b.z,b.angle,b.halfW,b.halfL);
    if(!hit)continue;
    const res=resolveImpulse(a,b,hit);
    if(res&&res.impactSpeed>.8){
     b.hitTimer=Math.max(b.hitTimer,Math.min(1.4,.4+res.impactSpeed*.08));
     a.hitTimer=Math.max(a.hitTimer,.35);
    }
   }
  }
  for(let i=0;i<flock.length;i++){
   const g=flock[i],a=t*.13+i*.085;
   g.visible=daylight;g.position.set(710+Math.cos(a)*(48+2*i),10+1.3*Math.sin(t+i)+i*.83,598+Math.sin(a)*18);
   g.rotation.y=-a;g.children.forEach((m,j)=>m.rotation.z=(j?1:-1)*(.14+.38*Math.sin(t*5+i)))
  }
  // Ambient New Town city road traffic outside Shukhobrishti core
  if(cityTraffic.length){
   const outside=p.x<20||p.x>1365||p.z<24||p.z>1060;
   if(!outside){for(const v of cityTraffic)v.g.visible=false}
   else{
    const segs=newtownTrafficSegments(p.x,p.z,460);
    for(let i=0;i<cityTraffic.length;i++){
     const v=cityTraffic[i];
     if(!segs.length){v.g.visible=false;continue}
     if(!v.seg||Math.hypot(v.x-p.x,v.z-p.z)>540){
      v.seg=segs[(i*7+Math.floor(t))%segs.length];v.f=(i*0.19)%1;
     }
     const s=v.seg,len=Math.hypot(s.bx-s.ax,s.bz-s.az)||1;
     const ux=(s.bx-s.ax)/len,uz=(s.bz-s.az)/len;
     const laneOff=(s.hw*.42)*v.dir;
     v.f+=(v.dir*v.speed*dt)/len;
     if(v.f>1||v.f<0){v.seg=segs[(i*13+Math.floor(t*3))%segs.length];v.f=v.dir>0?0:1}
     const sf=v.seg,slen=Math.hypot(sf.bx-sf.ax,sf.bz-sf.az)||1;
     const sx=(sf.bx-sf.ax)/slen,sz=(sf.bz-sf.az)/slen;
     v.x=sf.ax+(sf.bx-sf.ax)*v.f+(-sz)*laneOff;
     v.z=sf.az+(sf.bz-sf.az)*v.f+(sx)*laneOff;
     v.angle=Math.atan2(sx*v.dir,sz*v.dir);
     v.g.visible=Math.hypot(v.x-p.x,v.z-p.z)<240;
     if(v.g.visible){v.g.position.set(v.x,.09,v.z);v.g.rotation.y=v.angle;v.g.userData.roll?.(t*v.speed)}
    }
   }
  }
 }
 // Convert ANY moving traffic vehicle into a drivable ride on the spot (respawning a replacement far away!)
 function claimTraffic(v){
  const sp=specOf(v.kind);
  const root=v.g;
  const entry={
   name:sp.label+' #'+(fleet.length+1),ride:v.kind,x:v.x,z:v.z,root,type:'ride',
   mass:sp.mass,halfW:sp.halfW,halfL:sp.halfL,restitution:sp.restitution,friction:.34,
   vx:0,vz:0,angVel:0,angle:v.angle,
  };
  fleet.push(entry);
  world.points.push(entry);
  v.g=create(v.kind,v.color);
  v.x=99+((v.x-99+580)%1222);
  v.z=v.laneZ;v.hitYaw=0;v.hitTimer=0;v.angVel=0;v.speed=8;v.vx=v.dir*8;v.vz=0;
  return entry;
 }
 // Convert ANY static instanced boulevard parked car into a live drivable motor vehicle!
 function spawnParkedRide(item){
  if(!world.claimParked?.(item))return null;
  const kind=item.kind||'car',sp=specOf(kind);
  const root=create(kind,item.color,kind==='car');
  root.position.set(item.x,.11,item.z);root.rotation.y=item.a;
  const entry={
   name:sp.label+' #'+(fleet.length+1),ride:kind,x:item.x,z:item.z,root,type:'ride',
   mass:sp.mass,halfW:sp.halfW,halfL:sp.halfL,restitution:sp.restitution,friction:.34,
   vx:0,vz:0,angVel:0,angle:item.a,
  };
  fleet.push(entry);world.points.push(entry);
  return entry;
 }
 return {fleet,traffic,tick,walkers,claimTraffic,spawnParkedRide}
}
