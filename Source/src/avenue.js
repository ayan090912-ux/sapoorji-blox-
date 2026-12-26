import {buildings} from './layout.js';
// The paired Spriha rows face a six-unit pedestrian spine, not a motor road.
// All furniture lives outside the paving. Leave a cross path to every stilt apron.
export function avenue({parked,borders,software,box,ball,part,tree,shadow,block,install,bench,points,trunks,rand},signs){
 const walk=338;
 for(const b of buildings){
  if(b.t!==2||(Math.abs(b.z-310)>4&&Math.abs(b.z-366)>4))continue;
  const side=Math.sign(b.z-walk),x=b.x;
  const at=d=>walk+side*d;
  const bay=(u,y,v,w,h,d,c)=>box(x+u,y,at(v),w,h,d,c);
  const edge=Math.abs(b.z-walk)-b.d/2;
  bay(0,.073,(edge+3)/2,4.7,.11,edge-3,'#c7b393');
  for(let j=4;j<edge;j++)bay(0,.132,j,4.7,.012,.037,'#847965');
  for(const s of [-1,1])bay(s*2.24,.133,(edge+3)/2,.19,.013,edge-3,'#ede0c5');
  // Double-sided stone and brass finger boards face along the path.
  const X=x+side*-3.75,Z=at(4.87);
  box(X,.18,Z,.96,.36,2.86,'#484d47');
  box(X,1.23,Z,.55,2.27,2.58,'#c0aa86');
  box(X,2.42,Z,.74,.17,2.76,'#494c44');
  box(X,2.31,Z,.71,.055,2.62,'#ffe5a2');
  block(X,Z,.6,2.6);
  for(let k of [-1,1]){
   signs.push({b,x:X+k*.306,y:1.57,z:Z,w:2.29,h:1.19,c:0,s:-k,kind:'post'});
   box(X+k*.28,1.57,Z,.038,1.25,2.39,'#183735');
   for(let t=0;t<4;t++)box(X+k*.281,.43+t*.115,Z,.045,.05,2.55,'#887556');
  }
  for(const direction of [-1,1]){
   // Stilt parking. Wheels rest on the slab; the lift and through lane stay clear.
   if((Math.round(x+side*4)+direction)%4!==0){
    const u=direction*b.w*.363,v=edge+3.75;
    const paint=['#e2e1d9','#a94834','#476a78','#aeb5b2','#38454e'][Math.abs(Math.round(x+side+direction*2))%5];
    if(!software)parked.push({x:x+u,z:at(v),y:.185,a:side>0?Math.PI:0,color:paint});
    else{
    bay(u,.96,v,2.16,.87,4.46,paint);
    bay(u,1.6,v+.1,1.93,.65,2.8,'#2b414c');
    bay(u,1.95,v+.1,1.94,.12,2.83,paint);
    bay(u,.675,v-2.27,2.16,.18,.15,'#252e34');
    bay(u,.934,v-2.241,.83,.28,.06,'#354044');
    bay(u,.806,v-2.29,.52,.15,.045,'#f8f0cc');
    for(let k of [-1,1]){
     bay(u+k*.72,1.05,v-2.253,.54,.245,.07,'#efe8c7');
     bay(u+k*.96,1.6,v,.11,.65,.17,paint);
     for(let j of [-1,1]){
      part('pole',x+u+k*1.012,.606,at(v+j*1.41),.86,.24,.86,'#222e33',0,0,Math.PI/2);
      part('pole',x+u+k*1.145,.606,at(v+j*1.41),.46,.04,.46,'#a4a9a9',0,0,Math.PI/2);
     }
    }
    }
    block(x+u,at(v),2.29,4.54)
   }
   const seat=direction===side;
   if(seat){
    const xx=x+direction*5.05,v=at(4.12),angle=side===1?Math.PI:0;
    bay(direction*5.05,.056,4.29,4.7,.114,2.58,'#d7bd99');
    bench(xx,v,angle);points.push({x:xx,z:v,type:'bench',angle,name:'Courtyard bench'});
   }
   install(x+direction*9.57,at(3.74));
   install(x+direction*17.07,at(3.74));
   for(let j=0;j<3;j++){
    const t=x+direction*([6.15,12.1,18.52][j]+rand()*.85),z=at([9.5,6.03,9.09][j]+rand()*1.29);
    if(trunks.some(a=>Math.hypot(t-a.x,z-a.z)<3.9))continue;
    const sc=1.3+rand()*.57;
    if(j!==1){const flower=j===0&&direction===side||j===2&&rand()<.52;tree(t,z,flower?sc*.92:sc,flower);block(t,z,.37,.37);continue}
    // Royal palms: dark leaf bases, a ringed bole, and long curved pinnae.
    const h=sc*4.23;trunks.push({x:t,z,kind:3,s:sc});block(t,z,.41,.41);
    part('pole',t,h*.5,z,.45,h,.45,'#816850');shadow(t,z,5,4);
    for(let k=0;k<12;k++)part('pole',t,(.28+k*.052)*h,z,.47,.057,.47,'#594e3f');
    part('pole',t,h-.46,z,.59,1.55,.59,'#547039');
    for(let f=0;f<14;f++){
     const a=f*2.4+x,c=Math.cos(a),s=Math.sin(a),high=f%2;
     const L=2.89+rand()*1.06;
     for(let k=0;k<3;k++){
      const r=L*(k+.5)/3,y=h+(high?[.67,1.18,.96]:[.12,.05,-.65])[k];
      part('ball',t+c*r,y,z+s*r,L*.62,.31,k===2?.75:1.25,high?'#648d41':f%3?'#356747':'#4b793f',-a,0,(high?[.69,.14,-.47]:[.25,-.21,-.79])[k]);
     }
    }
   }
   // Paired low borders and asymmetrical drifts of flowering ixora.
   const start=seat?7.6:5.46,end=b.w*.5-.32;
   const len=end-start,mid=(start+end)*.5;
   bay(direction*mid,.147,3.22,len,.238,.29,'#ded0b1');
   bay(direction*mid,.12,4.28,len,.21,1.85,'#593e36');

   for(let j=start+.51;j<end;j+=1.07){
    const u=x+direction*j;
    if(!software){
     borders.push({x:u,z:at(4.74),w:1.61,y:.87+rand()*.22,tone:.85+rand()*.25});
     if(Math.abs(j-9.57)<.48||Math.abs(j-17.07)<.47)continue;
     borders.push({x:u,z:at(3.78),w:1.3,y:.55+.12*Math.sin(u),russet:j<12.8});
     for(let k=0;k<9;k++)rand();
     continue
    }
    bay(direction*j,.395,4.76,1.08,.48,.93,'#4c6e35');
    ball(u,.75,at(4.74),1.67,.76+rand()*.3,1.31,rand()<.42?'#728e37':'#87a535');
    if(Math.abs(j-9.57)<.48||Math.abs(j-17.07)<.47)continue;
    ball(u,.43,at(3.78),1.56,.61,.99,j<12.8?'#913b37':'#42753a');
    const bloom=j<12.8?'#f67b56':direction===side?'#ffbc3b':'#ffe2bf';
    for(let k=0;k<3;k++){
      const px=u+rand()*.68-.34,h=.69+rand()*.12,pz=at(3.7+rand()*.2);
      ball(px,h,pz,.33,.29,.32,bloom);
      ball(px+.06,h+.11,pz,.15,.103,.15,'#ffdc86');
    }
   }
   for(let j=3.58;j<18;j+=2.17)ball(x+j*direction,.43,at(edge-3.28),2.91,1.26+rand()*.46,1.93,j<9?'#3b6842':'#557b39');
  }
 }
}
