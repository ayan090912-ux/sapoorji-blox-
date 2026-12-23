import {venues,minor,island,landmarks,stops,roads,footways,walk,outline,rides} from './layout.js';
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
 if(x>1122-r&&x<1197+r&&z>450-r&&z<466+r)return false;
 if(atApproach(x,z,r)||!inside(x,z)||distanceToLine(x,z,[...outline,outline[0]])<r+1||atBuilding(x,z,r+.5)||isWater(x,z)||pavement(x,z))return false;
 if(x>395-r&&x<1144+r&&Math.abs(z-342)<17+r)return false;
 if((Math.abs(x-706)<168+r&&z>573-r&&z<625+r)||(Math.abs(x-711)<25+r&&z>533-r&&z<638+r))return false;
 if(x>1159-r&&x<1205+r&&z>561-r&&z<607+r)return false;
 if(x>1225-r&&x<1265+r&&z>338-r&&z<372+r)return false;
 if(x>1176-r&&x<1204+r&&z>248-r&&z<272+r)return false;
 if(x>1161-r&&x<1189+r&&z>838-r&&z<862+r)return false;
 if(x>1234-r&&x<1262+r&&z>258-r&&z<282+r)return false;
 if((x>671-r&&x<749+r&&z>181-r&&z<291+r)||Math.hypot(x-1129,z-854)<46+r||Math.hypot(x-1000,z-819)<21+r||Math.hypot(x-635,z-541)<13+r)return false;
 return Math.hypot(x-island.x,z-island.z)>r+11&&!minor.some(a=>distanceToLine(x,z,a)<r+3.3)&&!roads.some((a,i)=>distanceToLine(x,z,a)<r+(i?5.65:25.5)) &&
 !footways.some(a=>distanceToLine(x,z,a)<r+3.2)&&distanceToLine(x,z,walk)>r+4 &&
 !landmarks.some(l=>Math.hypot(l.x-x,l.z-z)<r+6)&&!stops.some(l=>Math.hypot(l.x-x,l.z-z)<r+9);
}

export function grounds({borders,software,box,ball,part,cyl,tree,shadow,rand,block,bench,points,lighting,trunks}){
 const occupied=[],pockets=[];
 function free(x,z,r){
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
  const bloom=['#c9494e','#d98972','#deb548','#e8e0cf','#c4557a'][Math.floor(i/5)%5];
  ball(x,.30,z,1.16,.50+rand()*.22,1.10,i%3?'#3b6939':'#5d7e32');
  for(let k of [-1,1]){
   const y=.54+rand()*.12;
   ball(x+k*.22,y,z-k*.16,.24,.15,.26,k<0&&i%5===0?'#ebe1b6':bloom);
   if(i%2)ball(x+k*.22,y+.07,z-k*.16,.11,.06,.12,'#deb548')
  }
 }
 for(let {x,z,r} of courts)for(let k of [-1,1]){
  seat(x+k*r*.49,z+r*.63,Math.PI+k*.39);
  lighting.install(x+k*r*.78,z-r*.63);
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
   if(Math.sin(u*.46)>-.4)flowers(x,z,i);
   else ball(x,.34,z,1.18,.77+rand()*.27,1.04,k<0?'#8ba73b':'#96373e');
  }
  for(let u=554;u<=841;u+=2.72){
   if(Math.abs(u-711)<13||rand()<.34)continue;
   let z=station(u,path).z-side*1.5;
   while(Math.abs(z-596)>1&&!isWater(u,z))z-=.25*side;
   if(!isWater(u,z)||pavement(u,z+.31*side))continue;
   for(let j=-2;j<=2;j++){
    const h=.39+rand()*.56;
    part('ball',u+j*.17,h*.5,z+.21*side,.16,h,.21,j%2?'#708836':'#98ab43',0,.2,j*.21)
   }
   for(let j=0;j<3;j++){
    const x=u+rand()*1.7,v=z-side*(1.25+rand()*1.65);
    if(isWater(x,v)){cyl(x,.175,v,.76,.036,.56,'#487c4f');if(!j)ball(x,.315,v,.38,.3,.38,'#ffadb8')}
   }
  }
 }
 for(const [x,z] of [[692,620.6],[731,623.8],[744,623.9],[775,621],[688,579.7],[741,581.28],[756,613.9],[533,595],[863,594]]){
   if(!free(x,z,.55))continue;
   tree(x,z,1.09+rand()*.56,x%2===0);block(x,z,.37,.37)
 }
 for(const [x,z] of [[704,550.9],[718,550.9],[693,624],[748,622],[782,622],[796,625],[633,534]]){
  if(!free(x,z,.52))continue;
  cyl(x,.67,z,.78,1.26,.78,'#254d41');cyl(x,1.32,z,.87,.13,.87,'#162f29');
  cyl(x,1.15,z,.8,.11,.8,'#d1a24c');block(x,z,.68,.68)
 }
 // Curving roads get a mix of tall trees, palms, flowering trees and lower shrubs.
 lighting.streets();
 for(const p of lighting.fixtures){
  if(p.kind==='bridge'||p.z>575&&p.z<625&&p.x>530&&p.x<862)continue;
  const a=(p.rot||0)-Math.PI*.5;
  for(const k of [1,-1])for(let d of [4.7,9.2]){
   const x=p.x+Math.cos(a)*k*d+Math.sin(a)*k*1.2,z=p.z+Math.sin(a)*k*d-Math.cos(a)*k*1.2;
   if(!clearLot(x,z,.35)||lighting.occupied(x,z)||trunks.some(t=>Math.hypot(x-t.x,z-t.z)<5.75))continue;
   tree(x,z,.91+1.04*rand(),rand()<.14);
  }
 }
 function garden(x,z,r){
  if(!clearLot(x,z,r)||lighting.fixtures.some(p=>(p.x-x)**2+(p.z-z)**2<(r+1)**2)||pockets.some(p=>(p.x-x)**2+(p.z-z)**2<(r+p.r+4)**2)||trunks.some(p=>(p.x-x)**2+(p.z-z)**2<(r+1)**2))return;
  pockets.push({x,z,r});
  const a=rand()*6.283,s=Math.sin(a),c=Math.cos(a);
  cyl(x,.008,z,r*1.99,.052,r*1.89,'#73984b',-a);
  cyl(x,.037,z,r*1.9,.022,r*1.78,'#92ae57',-a);
  tree(x-c*r*.35,z-s*r*.35,.91+r*.11,rand()<.32);
  if(r>4.4){
   const u=x+c*r*.31,v=z+s*r*.31;
   seat(u,v,Math.PI/2-a,'Garden bench');
   if(r>5.6)lighting.install(x-s*r*.71,z+c*r*.71)
  }
  for(let i=0;i<11;i++){
   const t=a+1.39+i*.34,u=x+Math.cos(t)*r*.78,v=z+Math.sin(t)*r*.78;
   if(!software){
    const russet=i%3===2;
    borders.push({x:u,z:v,w:1.36,y:russet?.57:.47+rand()*.32,russet});
    if(!russet){rand();rand()}
   }else if(i%3===2)ball(u,.43,v,1.55,.93,1.52,'#8b3e3e');else flowers(u,v,i+pockets.length);
  }
 }
 for(let z of [537,558,584,607,620,663,703,495,454])for(let x=235;x<1110;x+=14)garden(x,z,3.3+rand()*3.3);
 for(let i=0;i<26000&&pockets.length<360;i++)garden(105+rand()*1168,49+rand()*992,2.8+rand()*4.6);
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
 // Small common play lawn with a swing frame, steps and a slide.
 cyl(635,.049,539,19,.084,9,'#deb985');
 for(let x of [628,634])for(let k of [-1,1])part('pole',x,1.9,539+k*.85,.2,4.28,.2,'#118579',0,-k*.44);
 box(631,3.83,539,6.45,.23,.22,'#e17d37');
 for(let x of [629.5,632.5]){
  for(let k of [-1,1])box(x+k*.58,2.36,539,.06,2.87,.06,'#586869');
  box(x,.93,539,1.44,.12,.7,'#c04c31')
 }
 for(let j=0;j<6;j++)box(639,.26+j*.4,536.5+j*.52,2.4,.39,.56,'#419794');
 box(639,2.37,539.6,2.43,.18,1.12,'#f8bc4a');
 for(let k of [-1,0,1])part('box',639+k*1.17,k?1.47:1.29,541.76,k?.16:2.28,k?.4:.16,4.15,k?'#d85339':'#f2aa32',0,.57)
}
