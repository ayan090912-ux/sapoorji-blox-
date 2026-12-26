import {venues,minor,island,landmarks,stops,roads,footways,walk,outline,rides,laneHalfWidth} from './layout.js';
import {isWater,atBuilding,atApproach} from './garden.js';
import {south,north,courts,station,pavement} from './pond.js';

function distanceToLine(x,z,arr){
 let result=Infinity;
 for(let i=1;i<arr.length;i++){
  const [a,b]=arr[i-1],dx=arr[i][0]-a,dz=arr[i][1]-b;
  const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  result=Math.min(result,(x-a-dx*u)**2+(z-b-dz*u)**2);
 }
 return Math.sqrt(result)
}
function inside(x,z){
 let ok=false;
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const [a,b]=outline[i],[c,d]=outline[j];
  if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok
 }
 return ok
}
export function clearLot(x,z,r){
 if(venues.some(p=>Math.hypot(x-p.x,z-p.z+4)<r+13))return false;
 if(x>1134-r&&x<1215+r&&z>450-r&&z<466+r)return false;
 if(atApproach(x,z,r)||!inside(x,z)||distanceToLine(x,z,[...outline,outline[0]])<r+1||atBuilding(x,z,r+.5)||isWater(x,z)||pavement(x,z))return false;
 if(x>401-r&&x<1138+r&&Math.abs(z-338)<16+r)return false;
 if((Math.abs(x-706)<168+r&&z>558-r&&z<606+r)||(Math.abs(x-711)<25+r&&z>522-r&&z<614+r))return false;
 if(x>1170-r&&x<1214+r&&z>532-r&&z<576+r)return false;
 if(x>1240-r&&x<1272+r&&z>450-r&&z<476+r)return false;
 if(x>1225-r&&x<1265+r&&z>338-r&&z<372+r)return false;
 if(x>1176-r&&x<1204+r&&z>248-r&&z<272+r)return false;
 if(x>1126-r&&x<1238+r&&z>816-r&&z<878+r)return false;
 if(x>1234-r&&x<1262+r&&z>258-r&&z<282+r)return false;
 if((x>670-r&&x<762+r&&z>152-r&&z<276+r)||Math.hypot(x-1156,z-845)<38+r||Math.hypot(x-1006,z-785)<18+r||Math.hypot(x-976,z-814)<18+r||Math.hypot(x-1270,z-898)<24+r)return false;
 return Math.hypot(x-island.x,z-island.z)>r+11&&!minor.some((a,m)=>distanceToLine(x,z,a)<r+laneHalfWidth(m)+1.0)&&!roads.some((a,i)=>distanceToLine(x,z,a)<r+(i?7.6:25.5)) &&
 !footways.some(a=>distanceToLine(x,z,a)<r+3.2)&&distanceToLine(x,z,walk)>r+4 &&
 !landmarks.some(l=>Math.hypot(l.x-x,l.z-z)<r+6)&&!stops.some(l=>Math.hypot(l.x-x,l.z-z)<r+9);
}

export function grounds({borders,software,box,ball,part,cyl,tree,shadow,rand,block,bench,points,lighting,trunks}){
 const occupied=[],pockets=[];
 function free(x,z,r){
  if((z>562-r&&z<575+r&&x>455&&x<915)||minor.some((a,m)=>distanceToLine(x,z,a)<laneHalfWidth(m)+r+.55))return false;
  if(atBuilding(x,z,r+.05)||pavement(x,z)||isWater(x,z))return false;
  if(occupied.some(p=>(p.x-x)**2+(p.z-z)**2<(r+p.r)**2)||lighting.fixtures.some(p=>(p.x-x)**2+(p.z-z)**2<(r+.52)**2))return false;
  if(trunks.some(p=>(p.x-x)**2+(p.z-z)**2<(r+.55)**2))return false;
  for(let [u,v] of [[x-r,z],[x+r,z],[x,z+r],[x,z-r]])if(pavement(u,v)||isWater(u,v))return false;
  return true
 }
 function seat(x,z,a,name='Pond bench'){
  box(x,.065,z,3.48,.122,2.02,'#dba77e',a);
  bench(x,z,a);points.push({x,z,angle:a,type:'bench',name,description:name==='Pond bench'?'Take a seat overlooking the pond.':'Sit in the shade.'});
  occupied.push({x,z,r:1.64})
 }
 function flowers(x,z,i){
  ball(x,.26,z,.88,.44+rand()*.14,.86,i%3?'#3b6431':'#4e7438');
 }
 for(let {x,z,r} of courts)for(let k of [-1,1]){
  seat(x+k*r*.49,z+r*.63,Math.PI+k*.39);
  lighting.install(x+k*r*.80,z-r*.74);
  for(let j=0;j<8;j++){
   const a=.57+j*.092;
   flowers(x+k*Math.cos(a)*(r+.53),z+Math.sin(a)*(r+.53),j);
  }
 }
 for(const path of [north,south]){
  const side=path===north?-1:1;
  // Benches and lamps alternate. Slide stations when a concrete apron pinches the promenade.
  for(let u=547;u<855;u+=9.4){
   if(Math.abs(u-711)<7)continue;
   for(let k of [1,-1,1.52,-1.52]){
    const {x,z}=station(u,path,Math.sign(k)*(station(u,path).w+.78*Math.abs(k)));
    if(!free(x,z,.28))continue;
    lighting.install(x,z);break
   }
  }
  const benches=side===1?[548,563,581,600,618,633,640,675,691,699,723,731,745,754,778,790,808,823,842,850]:[545,554,601,615,632,647,663,681,694,699,723,730,744,763,781,793,846,853];
  for(let u of benches)for(let shift of [0,2,-2,4]){
   let v=u+shift;
   const {x,z,a}=station(v,path,side*(station(v,path).w+1.08));
   if(!free(x,z,.68)||!free(x-1.32,z-1.32*Math.sin(a),.43)||!free(x+1.32,z+1.32*Math.sin(a),.43))continue;
   seat(x,z,(side===1?Math.PI:0)-a);break
  }
  for(let u=545;u<856;u+=6.6+rand()*3.2){
   if(Math.abs(u-711)<16)continue;
   for(const k of [side,-side,side*1.55]){
    let {x,z}=station(u,path,Math.sign(k)*(station(u,path).w+Math.abs(k)*(1.68+rand())));
    if(!free(x,z,.6))continue;
    tree(x,z,.96+rand()*.94,rand()<.3);block(x,z,.38,.38);occupied.push({x,z,r:.75});break
   }
  }
  for(const k of [-1,1])for(let u=546,i=0;u<851;u+=.76,i++){
   if(Math.abs(u-711)<10||Math.sin(u*.38+k)*.46+Math.sin(u*.19+k)<-.46)continue;
   let {x,z}=station(u,path,k*(station(u,path).w+.73));
   if(!free(x,z,.51))continue;
   flowers(x,z,i);
  }
  for(let u=554;u<=841;u+=3.2){
   if(Math.abs(u-711)<13||rand()<.42)continue;
   let z=station(u,path).z-side*1.5;
   while(Math.abs(z-586.2)>1&&(side<0?z<591:z>581)&&!isWater(u,z))z-=.25*side;
   if(!isWater(u,z)||pavement(u,z+.31*side))continue;
   for(let j=0;j<2;j++){
    const x=u+rand()*1.7,v=z-side*(1.25+rand()*1.65);
    if(isWater(x,v))cyl(x,.175,v,.68,.03,.52,'#466f42');
   }
  }
  // Low stone garden bollard foot-lights along the pond hedge beds (glow warm amber at dusk/night)
  for(let u=551,i=0;u<=843;u+=17.5,i++){
   if(Math.abs(u-711)<12)continue;
   const k=i%2?1:-1;
   const {x,z}=station(u,path,k*(station(u,path).w+.85));
   if(!free(x,z,.32))continue;
   box(x,.29,z,.26,.58,.26,'#ded8c6');
   box(x,.63,z,.22,.13,.22,'#ffe5a2');
   box(x,.74,z,.40,.08,.40,'#cfc8b6');
   box(x,.80,z,.24,.05,.24,'#c2baa8');
   occupied.push({x,z,r:.42});
  }
 }
 // Characteristic cream-yellow utility / pump-house kiosks along clear park roadside edges
 for(const [kx,kz] of [[656,560.0],[792,560.0],[646,598.5]]){
  if(!free(kx,kz,2.2)||!clearLot(kx,kz,2.2))continue;
  box(kx,.24,kz,3.8,.48,2.6,'#625e56');
  box(kx,1.42,kz,3.6,1.95,2.4,'#dfd09e');
  box(kx,2.48,kz,4.15,.18,2.95,'#bdb6a5');
  box(kx,1.52,kz+1.22,1.15,.72,.08,'#3a4144');
  box(kx,1.25,kz-1.22,.92,1.65,.08,'#4f5452');
  block(kx,kz,3.7,2.5);occupied.push({x:kx,z:kz,r:2.6});
 }
 for(const [x,z] of [[692,600.6],[731,602.8],[744,602.9],[775,601],[688,574.6],[741,574.6],[756,593.9],[533,584],[863,584]]){
   if(!free(x,z,.55))continue;
   tree(x,z,1.09+rand()*.56,x%2===0);block(x,z,.37,.37)
 }
 for(const [x,z] of [[704,540.9],[718,540.9],[693,603],[748,602],[782,602],[796,604],[633,522]]){
  if(!free(x,z,.52))continue;
  cyl(x,.67,z,.78,1.26,.78,'#254d41');cyl(x,1.32,z,.87,.13,.87,'#162f29');
  cyl(x,1.15,z,.8,.11,.8,'#d1a24c');block(x,z,.68,.68)
 }
 // Curving roads get a mix of tall trees, palms, flowering trees and lower shrubs.
 lighting.streets();
 for(const p of lighting.fixtures){
  if(p.kind==='bridge'||p.z>560&&p.z<608&&p.x>530&&p.x<862)continue;
  const a=(p.rot||0)-Math.PI*.5;
  for(const k of [1,-1])for(let d of [4.7,9.2]){
   const x=p.x+Math.cos(a)*k*d+Math.sin(a)*k*1.2,z=p.z+Math.sin(a)*k*d-Math.cos(a)*k*1.2;
   if(!clearLot(x,z,.35)||lighting.occupied(x,z)||trunks.some(t=>Math.hypot(x-t.x,z-t.z)<5.75))continue;
   tree(x,z,.91+1.04*rand(),rand()<.18,p.x>1260||Math.hypot(p.x-1154,p.z-582)<24);
  }
 }
 function garden(x,z,r,flower=false){
  if(!clearLot(x,z,r)||lighting.fixtures.some(p=>(p.x-x)**2+(p.z-z)**2<(r+1)**2)||pockets.some(p=>(p.x-x)**2+(p.z-z)**2<(r+p.r+4)**2)||trunks.some(p=>(p.x-x)**2+(p.z-z)**2<(r+1)**2))return;
  pockets.push({x,z,r});
  const a=rand()*6.283,s=Math.sin(a),c=Math.cos(a);
  // Natural flush turf pockets without raised protruding disc mounds
  tree(x-c*r*.35,z-s*r*.35,.91+r*.11,flower||rand()<.34);
  if(r>4.4){
   const u=x+c*r*.31,v=z+s*r*.31;
   seat(u,v,Math.PI/2-a,'Garden bench');
   if(r>5.6)lighting.install(x-s*r*.71,z+c*r*.71)
  }
  for(let i=0;i<11;i+=3){
   const t=a+1.39+i*.34,u=x+Math.cos(t)*r*.78,v=z+Math.sin(t)*r*.78;
   if(!software){
    const russet=i%6===3;
    borders.push({x:u,z:v,w:1.15,y:russet?.42:.38+rand()*.18,russet});
   }else if(i%6===3)ball(u,.32,v,1.15,.64,1.10,'#6b3b34');else flowers(u,v,i+pockets.length);
  }
 }
 // Seed authentic Shapoorji green parks: SW Green Park, A-Block Children's Park, Pond/Crescent lawns, E-Block canal belt, Club lawn
 for(let z=710;z<=776;z+=14)for(let x=285;x<=445;x+=15)garden(x,z,3.8+rand()*2.4,rand()<.42);
 for(let z=820;z<=858;z+=13)for(let x=1132;x<=1215;x+=14)garden(x,z,3.5+rand()*2.2,true);
 for(let z=175;z<=355;z+=18)for(let x=95;x<=142;x+=16)garden(x,z,3.4+rand()*2.4);
 for(let z of [537,564,615,638,663,703,486,449])for(let x=235;x<1110;x+=14)garden(x,z,3.3+rand()*3.3);
 for(let i=0;i<26000&&pockets.length<360;i++)garden(105+rand()*1168,49+rand()*960,2.8+rand()*4.6);
 return pockets
}
export function kiosks({box,cyl,part,ball,bench,block,points,lighting}){
 for(let {x,z,front:s,paint,kind,name} of stops){
  const B=(u,y,v,w,h,d,c)=>box(x+u,y,z+s*v,w,h,d,c);
  const seat=(u,v,a,n)=>{bench(x+u,z+s*v,a);points.push({x:x+u,z:z+s*v,angle:a,name:n,type:'bench',description:'Rest here for a moment.'})};
  B(0,.058,1.3,14,.19,7.8,'#d8c9aa');
  if(kind==='smoking'){
   for(let k of [-1,1]){seat(k*2,-1.4,0,'Smoking area bench');lighting.install(x+k*5,z+2)}
   // Raised signboard on twin steel posts so the backrest never overlaps the text
   for(const px of [-1.45,1.45])B(px,1.25,-2.0,.10,2.5,.10,'#2b3432');
   B(0,2.35,-2,3.7,.74,.16,'#264d42');continue
  }
  block(x,z,7.9,4.3);
  B(0,1.61,-1.96,7.9,3,.32,paint);
  B(0,.86,1.68,7.72,1.43,1,paint);B(0,1.6,1.7,8,.14,1.4,'#e4b784');
  B(0,3.98,2.18,6.05,1.04,.23,'#5b3827');
  B(0,3.56,0,8.6,.29,5.05,'#644132');
  for(let k of [-1,1]){
   B(k*3.84,1.86,0,.23,3.28,4.07,'#94512e');
   B(k*3.63,1.93,2,.23,3.57,.24,'#613a2b');
   seat(k*5.57,2,-k*Math.PI/2,name+' bench');lighting.install(x+k*6.4,z+s*4.55);
   B(0,2.21+k*.53,-1.51,6.8,.13,.68,'#ddac74');
   for(let j=0;j<8;j++)cyl(x-2.87+j*.8,2.46+k*.53,z-s*1.51,.32,.38,.32,['#f1c756','#648b7a','#fff4d3','#9e4127'][j%4]);
   B(0,1+k*.43,2.198,7.77,.06,.058,'#ffde9b')
  }
  for(let j=-6;j<=6;j++){
   const c=j%2?paint:'#fff1ce';part('box',x+j*.66,3.58,z+s*2.59,.662,.16,1.99,c,0,s*.27);
   B(j*.66,3.16,3.5,.66,.35,.1,c);
   if(j%2===0)ball(x+j*.65,2.87,z+s*3.42,.19,.22,.2,'#ffe5a2')
  }
  if(name==='Cake counter'){
   for(const u of [-3.2,0,3.2])B(u,2.15,1.81,.045,.99,.82,'#e7ddd2');
   B(0,2.66,1.81,6.51,.085,.94,'#fce3ad');
   for(let j=-2;j<=2;j++){
    const X=x+j*1.22,Z=z+s*1.78;
    cyl(X,1.73,Z,.91,.09,.91,'#fff2e2');
    cyl(X,1.97,Z,.8,.4,.8,j%2?'#74381f':'#ffc897');
    cyl(X,2.19,Z,.84,.09,.84,j%2?'#53261a':'#fff5d6');
    for(let k of [-1,0,1])ball(X+k*.204,2.28,Z+.084*k*k,.16,.145,.16,'#9e1220')
   }
   continue
  }
  cyl(x-2.36,2.07,z+s*1.6,.84,.82,.84,'#abb3af');cyl(x-2.36,2.49,z+s*1.6,.93,.1,.93,'#414846');
  for(let j=-2;j<=2;j++)cyl(x+j*.38,1.83,z+s*1.92,.32,.35,.32,'#c9693a');
  for(let j=0;j<8;j++)ball(x+1.5+(j%4)*.39,1.84+Math.floor(j/4)*.23,z+s*1.72,.47,.39,.47,j%3?'#fcb044':'#bd682c');
 }
}
