import {buildings,roads,minor,boulevard,island,roadHalfWidth,laneWidth} from './layout.js';
import {atBuilding,isWater} from './garden.js';
import {pavement} from './pond.js';
// Authentic Shapoorji Pallonji Shukhobrishti Street Cross-Section
// (verified against real `Shukhobrishti internal road.jpg`, `Shukhobrishti landscaped garden.jpg`,
//  and real OpenStreetMap highway geometry):
//   Building Stilt Parking Apron -> Paved Link -> Greenery Strip ->
//   Raised Interlocking Footpath (1.95–2.55m) -> Clipped Two-Tone Hedge ->
//   Alternating White/Charcoal Kerbstone -> Asphalt Carriageway -> Center Markings
export function crossStreets({courtEdges=[],software,borders=[],box,part,cyl,ball,block,tree,install,parked=[],obstacles=[],trunks=[]}){
 const distSeg=(px,pz,ax,az,bx,bz)=>{
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;
  const t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/l));
  return Math.hypot(px-(ax+t*dx),pz-(az+t*dz));
 };
 const inAnyCarriageway=(x,z,pad=0)=>{
  for(const [ri,path] of roads.entries()){
   const hw=roadHalfWidth(ri)+pad;
   for(let i=1;i<path.length;i++)if(distSeg(x,z,path[i-1][0],path[i-1][1],path[i][0],path[i][1])<hw)return true;
  }
  for(const [j,path] of minor.entries()){
   const hw=laneWidth(j)/2+pad;
   for(let i=1;i<path.length;i++)if(distSeg(x,z,path[i-1][0],path[i-1][1],path[i][0],path[i][1])<hw)return true;
  }
  return false;
 };
 const inOtherCarriageway=(x,z,selfKind,selfIdx,pad=0)=>{
  for(const [ri,path] of roads.entries()){
   if(selfKind==='road'&&ri===selfIdx)continue;
   const hw=roadHalfWidth(ri)+pad;
   for(let i=1;i<path.length;i++)if(distSeg(x,z,path[i-1][0],path[i-1][1],path[i][0],path[i][1])<hw)return true;
  }
  for(const [j,path] of minor.entries()){
   if(selfKind==='minor'&&j===selfIdx)continue;
   const hw=laneWidth(j)/2+pad;
   for(let i=1;i<path.length;i++)if(distSeg(x,z,path[i-1][0],path[i-1][1],path[i][0],path[i][1])<hw)return true;
  }
  return false;
 };

 // 1. MAIN ARTERIES (excluding divided boulevard): center dashes, kerbs & footpaths stopping cleanly at every junction!
 for(const [ri,path] of roads.entries()){
  if(path===boulevard)continue;
  const hw=roadHalfWidth(ri);
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
   if(len<1)continue;
   const angle=-Math.atan2(dz,dx),nx=-dz/len,nz=dx/len;
   const at=(s,off,y,l,h,w,c)=>box(x+dx*s/len+nx*off,y,z+dz*s/len+nz*off,l,h,w,c,angle);

   // Dashed white center lane marking (stops cleanly at junctions)
   if(len>10){
    for(let s=4;s<len-4;s+=6.8){
     const sx=x+dx*s/len,sz=z+dz*s/len;
     if(inOtherCarriageway(sx,sz,'road',ri,1.8))continue;
     at(s,0,.064,3.4,.012,.20,'#f0ead2');
    }
    // Authentic white-dashed speed-breaker strips along long straight internal avenues
    for(let s=42;s<len-22;s+=88){
     const sx=x+dx*s/len,sz=z+dz*s/len;
     if(Math.hypot(sx-711,sz-542)<18||Math.hypot(sx-711,sz-625)<14||inOtherCarriageway(sx,sz,'road',ri,2.5)||atBuilding(sx,sz,2.5)||isWater(sx,sz))continue;
     at(s,0,.072,.58,.042,hw*1.85,'#3c4349');
     const halfStrips=Math.max(2,Math.floor(hw-0.8));
     for(let k=-halfStrips;k<=halfStrips;k++)at(s,k*1.02,.095,.46,.014,.50,'#f2eee0');
    }
   }
   // Sample footpaths, kerbstones & greenery strip on BOTH sides (never clips intersecting carriageways!)
   const step=2.6;
   for(const k of [-1,1]){
    for(let s=step*0.5;s<len;s+=step){
     const bx=x+dx*s/len,bz=z+dz*s/len;
     const kx=bx+nx*k*(hw+.18),kz=bz+nz*k*(hw+.18);
     if(!inOtherCarriageway(kx,kz,'road',ri,.95)&&!atBuilding(kx,kz,.1)&&!isWater(kx,kz)){
      const segIdx=Math.floor(s/step);
      box(kx,.082,kz,step+.05,.12,.34,segIdx%2?'#ded9ce':'#393f42',angle);
     }
     const fx=bx+nx*k*(hw+1.55),fz=bz+nz*k*(hw+1.55);
     if(!inAnyCarriageway(fx,fz,1.05)&&!atBuilding(fx,fz,.35)&&!isWater(fx,fz)&&!pavement(fx,fz)){
      box(fx,.074,fz,step+.12,.08,2.35,(Math.floor(s/step)%3)?'#d4c1a5':'#cbb698',angle);
      box(bx+nx*k*(hw+2.74),.082,bz+nz*k*(hw+2.74),step+.08,.09,.16,'#8d664f',angle);
      if(!software&&Math.floor(s/step)%2===0){
       const hx=bx+nx*k*(hw+3.4),hz=bz+nz*k*(hw+3.4);
       if(!inAnyCarriageway(hx,hz,.9)&&!atBuilding(hx,hz,.9)&&!isWater(hx,hz)&&!pavement(hx,hz)){
        borders.push({x:hx,z:hz,y:.62+.12*Math.sin(s*.4+k),w:1.85,russet:Math.floor(s/(step*2))%4===0});
       }
      }
     }
    }
   }
  }
 }

 // 2. ALL MINOR LANES: flush co-planar carriageway (same y=.0424 top as arteries!) +
 //    intersection-safe kerbstones, storm drains, dashed center lines & raised footpaths!
 for(const [j,path] of minor.entries())for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[X,Z]=path[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
  if(len<0.5)continue;
  const angle=-Math.atan2(dz,dx),nx=-dz/len,nz=dx/len,w=laneWidth(j);
  const at=(offset,y,width,h,c,cut=0)=>box((x+X)/2-offset*dz/len,y,(z+Z)/2+offset*dx/len,len-cut,h,width,c,angle);
  // Gravel shoulder sits safely UNDER asphalt (.014, h=.034) so it never pokes through main roads
  at(0,.014,w+1.0,.034,'#d0c4ac',-.35);
  const yAsph=.0424+.00003*(j%19);
  if(i>1)cyl(x,yAsph,z,w,.040,w,'#637485');
  at(0,yAsph,w,.040,'#637485',-.5);
  if(dz===0&&dx>0&&j<=2)courtEdges.push([x,X,z,w/2,.088+.00003*j]);
  // White center dashes on widened lanes (>= 5.8u), stopping cleanly at every junction
  if(w>=5.7&&len>12){
   for(let s=4;s<len-4;s+=6.8){
    const sx=x+dx*s/len,sz=z+dz*s/len;
    if(inOtherCarriageway(sx,sz,'minor',j,1.7))continue;
    box(sx,.064,sz,3.2,.012,.16,'#f0ead2',angle);
   }
  }
  const step=2.6;
  const dualCorridor=Math.abs(nz)>0.9&&((Math.abs(z-536)<0.5)||(Math.abs(z-548)<0.5));
  for(const k of [-1,1]){
   // Skip kerbs/footpaths along the shared interior Z=542 median face of Z=536 & Z=548
   if(dualCorridor&&x>235&&X<1116&&((Math.abs(z-536)<0.5&&k>0)||(Math.abs(z-548)<0.5&&k<0)))continue;
   for(let s=step*0.5;s<len;s+=step){
    const bx=x+dx*s/len,bz=z+dz*s/len;
    const kx=bx+nx*k*(w/2+.14),kz=bz+nz*k*(w/2+.14);
    if(!inOtherCarriageway(kx,kz,'minor',j,.9)&&!atBuilding(kx,kz,.1)&&!isWater(kx,kz)){
     if(len>13)box(kx,.076,kz,step+.04,.095,.24,'#b4b1a1',angle);
     if(s>5&&s<len-5&&Math.floor(s/step)%3===1){
      const ux=bx+nx*k*(w/2-.18),uz=bz+nz*k*(w/2-.18);
      if(!inOtherCarriageway(ux,uz,'minor',j,.8)){
       box(ux,.065,uz,.65,.012,.256,'#444b49',angle);
       for(let t=-2;t<=2;t++)box(ux+t*dx*.117/len,.072,uz+t*dz*.117/len,.055,.010,.24,'#9d9a8e',angle);
      }
     }
    }
    if(len>6){
     const fx=bx+nx*k*(w/2+1.24),fz=bz+nz*k*(w/2+1.24);
     if(Math.abs(fz-586.0)<1.85&&fx>495&&fx<910)continue;
     if(inAnyCarriageway(fx,fz,.95)||atBuilding(fx,fz,.3)||isWater(fx,fz)||pavement(fx,fz))continue;
     box(fx,.074,fz,step+.12,.072,1.86,(Math.floor(s/step)%2)?'#d3c1a6':'#cab597',angle);
     box(bx+nx*k*(w/2+2.19),.080,bz+nz*k*(w/2+2.19),step+.08,.080,.14,'#8d664f',angle);
     if(!software&&len>10&&Math.floor(s/step)%2===0){
      const hx=bx+nx*k*(w/2+2.82),hz=bz+nz*k*(w/2+2.82);
      if(Math.abs(hz-586.8)<1.9&&hx>495&&hx<910)continue;
      if(!inAnyCarriageway(hx,hz,.75)&&!atBuilding(hx,hz,1.1)&&!isWater(hx,hz)&&!pavement(hx,hz)){
       borders.push({x:hx,z:hz,y:.54+.10*Math.cos(s*.45+j),w:1.62,russet:false});
      }
     }
    }
   }
  }
 }

 // 3. Wide landscaped Boulevard footpaths (BOTH sides of Street Number 931, outside hedges!)
 for(const zSign of [-1,1]){
  const fz=420+zSign*23.4;
  for(let x=104;x<1316;x+=3.2){
   if(inAnyCarriageway(x,fz,.05)||atBuilding(x,fz,.6))continue;
   box(x,.074,fz,3.26,.08,2.8,(Math.floor(x/3.2)%2)?'#d6c4aa':'#cbb79b',0);
   box(x,.082,fz+zSign*1.46,3.24,.09,.18,'#85614a',0);
  }
 }

 // 4. Short approaches, curb returns and clipped hedges on Access Lane 4 (Artery 6: Z=490..480).
 const lane4Z=x=>490-(x-220)*10/902;
 for(const b of buildings){
  if(b.t===0||Math.abs(b.a)>0.1)continue;
  const row1=Math.abs(b.z-460)<7,row2=Math.abs(b.z-509)<6;
  if(!row1&&!row2)continue;
  const midL=lane4Z(b.x),dir=row1?1:-1,side=b.z+dir*(b.d/2+2.7);
  const len=Math.abs(midL-side)-5.8,mid=side+dir*len/2;
  if(len<1)continue;
  box(b.x,.092,mid,4.18,.1,len,'#d3bf9c');
  for(let j=.2;j<len;j+=1.14)box(b.x,.147,side+dir*j,4.14,.012,.039,'#8d8174');
  for(const k of [-1,1]){
   box(b.x+k*2.09,.124,mid,.16,.14,len,'#eee2cf');
   for(let j=3.1;j<b.w*.5-1;j+=1.37){
    const xx=b.x+k*j;
    if(Math.abs(xx-708)<8)continue;
    const red=midL-dir*7.2,green=midL-dir*7.8;
    if(inAnyCarriageway(xx,green,1.1)||atBuilding(xx,green,.6))continue;
    const bend=.17*Math.cos(xx*.41+dir*9)+.043*Math.sin(xx*2);
    const crest=.74+.19*Math.sin(.52*xx+dir*11)+.11*Math.sin(.23*xx);
    borders.push({x:xx,z:green+bend,y:crest,w:1.75,tone:.98+.24*Math.sin(xx*.25)});
    if(!inAnyCarriageway(xx,red,1.1)&&(Math.sin(xx*.204+dir)>.15||j>9))borders.push({x:xx,z:red+bend,y:.34+.07*Math.cos(xx*.691),w:1.54,russet:true});
    if(!software)continue;
    box(xx,.37,green,1.39,.53,.81,'#5c772b');
    ball(xx,.62,green,1.77,.66+.13*Math.sin(xx),1.06,j%3>1?'#768540':'#677839');
    ball(xx,.298,red,1.88,.47+.05*Math.sin(xx*7),.68,'#65392e')
   }
  }
 }

 // 5. Real-World Pond-North & Pond-South Layered Cross-Section (around Pond Z=576..596):
 const addParkedCar=(cx,cz,cy,angle,col)=>{
  if(inAnyCarriageway(cx,cz,2.2)||pavement(cx,cz)||isWater(cx,cz)||atBuilding(cx,cz,1.2))return;
  const obs={x:cx,z:cz,w:2.2,d:4.4};
  obstacles.push(obs);
  if(!software){parked.push({x:cx,y:cy,z:cz,a:angle,color:col,obs});return}
  box(cx,cy+.52,cz,2.0,.96,4.2,col,angle);
  box(cx,cy+1.16,cz,1.76,.54,2.2,'#495e68',angle);
 };
 const carCols=['#dfd8c6','#e7e5dd','#32383e','#8a3b34','#4a6473','#a7aeb0','#c8bba2'];
 for(const b of buildings){
  if(Math.abs(b.z-553)>5||Math.abs(b.a)>0.1)continue;
  for(const dir of [-1,1]){
   const cx=b.x+dir*b.w*.34,cz=b.z+(dir>0?-4.8:4.8);
   if(Math.hypot(cx-711,cz-560)>8&&Math.hypot(cx-b.x,cz-b.z)>5){
    addParkedCar(cx,cz,.175,dir>0?0:Math.PI,carCols[Math.abs(Math.round(cx))%carCols.length]);
   }
  }
  const rx=b.x-b.w*.36,rz=b.z+10.8;
  if(Math.hypot(rx-711,rz-560)>8&&!inAnyCarriageway(rx,rz,1.2)){
   box(rx,.068,rz,3.2,.08,2.1,'#2c3237',0);
   for(const s of [-1,1]){
    box(rx+s*1.68,.24,rz,.16,.38,2.1,'#bdbab0',0);
    cyl(rx+s*1.68,.48,rz+.95,.14,.44,.14,'#e3b23c');
   }
  }
  const frontZ=b.z+b.d/2+0.5,targetZ=565.5,len=targetZ-frontZ;
  if(len>0.2){
   const midZ=frontZ+len/2;
   box(b.x,.086,midZ,3.6,.08,len,'#d2c1a6');
   for(const side of [-1,1])box(b.x+side*1.85,.094,midZ,.18,.09,len,'#eee2cf');
  }
 }
 // Pond North verge lamps (Z=573.8, strictly between Pond North Road 568 and Pond North Promenade 577)
 for(const lx of [514,554,608,650,746,783,828,860,891]){
  if(install&&!inAnyCarriageway(lx,573.8,1.2)&&!atBuilding(lx,573.8,.5)&&!pavement(lx,573.8)&&!isWater(lx,573.8))install(lx,573.8,'garden',0);
 }
 // Outdoor grass-grid parking bays along clear verges south of Pond South brick path (pz=602.5)
 for(let x=560,slot=0;x<830;x+=4.2,slot++){
  if(Math.abs(x-711)<14||Math.abs(x-794)<11)continue;
  const pz=602.5;
  if(inAnyCarriageway(x,pz,2.5)||atBuilding(x,pz,1.5)||pavement(x,pz)||isWater(x,pz))continue;
  box(x,.066,pz,4.04,.055,3.5,'#658f3d',0);
  box(x,.074,pz,.14,.035,3.3,'#c2bfb0',0);
  box(x,.068,pz,0.16,.014,3.2,'#ebe7da',0);
  if(slot%3===0&&x<820&&!inAnyCarriageway(x,pz,2.6)){
   addParkedCar(x,pz,.095,slot%2?0:Math.PI,carCols[(slot*3+2)%carCols.length]);
  }
 }

 // 6. C-Gate Roundabout Plaza (`island` = 1154, 582) with Iconic Stacked Terracotta Sculpture
 {
  const {x,z}=island;
  cyl(x,.09,z,14.8,.069,14.8,'#c2bfab');
  cyl(x,.119,z,13.2,.054,13.2,'#637485');
  cyl(x,.21,z,7.8,.25,7.8,'#d5ccba');
  cyl(x,.33,z,7.2,.085,7.2,'#568238');
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
   for(const [r,y,h,col] of [[3.2,.61,.53,'#954136'],[2.5,.76,.84,i%3?'#648035':'#708b3d']]){
    part('box',x+r*c,y,z+r*s,.71,h,.67,col,-a);
    ball(x+r*c,y+.43*h,z+r*s,.88,.25,.88,col);
   }
  }
  const sc='#822e28',scDark='#68211d',scWarm='#933831';
  box(x,.45,z,4.2,.32,1.9,'#7b746a',0);
  box(x,.66,z,3.8,.18,1.65,scDark,0);
  box(x-1.2,1.40,z,.88,1.45,.86,sc,.08);
  box(x-1.18,2.60,z+.05,.76,1.10,.78,scDark,-.12);
  box(x-1.25,3.55,z-.05,.90,.88,.82,scWarm,.15);
  box(x-.12,1.48,z-.04,.82,1.58,.80,scDark,0);
  box(x-.04,2.80,z+.04,.98,1.12,.82,scWarm,.06);
  box(x-.10,3.92,z-.04,.78,1.08,.74,sc,-.08);
  cyl(x+1.05,1.38,z+.04,1.42,1.36,1.42,sc);
  cyl(x+1.10,2.55,z-.05,1.24,1.06,1.24,scWarm);
  cyl(x+1.00,3.60,z+.06,1.06,1.08,1.06,scDark);
  block(x,z,6.2,6.2);
 }
}
