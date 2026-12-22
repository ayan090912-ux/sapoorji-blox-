import {buildings,minor,island} from './layout.js';
// V (driveway) informs the planting palette. The junction outline is
// illustrative. Its visual, collision and vehicle centres coincide.
export function crossStreets({courtEdges=[],software,borders=[],box,part,cyl,ball,block,tree}){
 for(const [j,path] of minor.entries())for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[X,Z]=path[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
  const angle=-Math.atan2(dz,dx),w=j>4?4.45:5.35;
  const at=(offset,y,width,h,c,cut=0)=>box((x+X)/2-offset*dz/len,y,(z+Z)/2+offset*dx/len,len-cut,h,width,c,angle);
  at(0,.084,w+1.04,.065,'#d0c4ac',-.43);
  if(i>1)cyl(x,.1,z,w,.045,w,'#637485');
  at(0,.102+.00015*(j%31),w,.044,'#637485',-.6);
  if(dz===0&&dx>0&&j<=2)courtEdges.push([x,X,z,w/2,.124+.00015*j]);
  if(len>13)for(const k of [-1,1]){
   if(software||dz!==0||j>2)at(k*(w/2+.12),.119,.23,.101,'#b4b1a1',6.6);
   for(let s=5;s<len-5;s+=7.9){
    const u=x+(dx*s-k*dz*(w/2-.16))/len,v=z+(dz*s+k*dx*(w/2-.16))/len;
    box(u,.143,v,.65,.014,.256,'#444b49',angle);
    for(let t=-2;t<=2;t++)box(u+t*dx*.117/len,.156,v+t*dz*.117/len,.055,.012,.24,'#9d9a8e',angle)
   }
  }
 }
 // Short approaches, curb returns and clipped hedges on the access lanes.
 for(const b of buildings){
  if(b.z!==468&&b.z!==520)continue;
  const dir=b.z===468?1:-1,side=b.z+dir*(b.d/2+2.7);
  const len=Math.abs(494-side)-2.76,mid=side+dir*len/2;
  box(b.x,.092,mid,4.18,.1,len,'#d3bf9c');
  for(let j=.2;j<len;j+=1.14)box(b.x,.147,side+dir*j,4.14,.012,.039,'#8d8174');
  for(const k of [-1,1]){
   box(b.x+k*2.09,.124,mid,.16,.14,len,'#eee2cf');
   for(let j=3.1;j<b.w*.5-1;j+=1.37){
    const xx=b.x+k*j;
    if(Math.abs(xx-426)<4||Math.abs(xx-865)<4)continue;
    const red=494-dir*5.61,green=494-dir*6.28;
    const bend=.17*Math.cos(xx*.41+dir*9)+.043*Math.sin(xx*2);
    const crest=.74+.19*Math.sin(.52*xx+dir*11)+.11*Math.sin(.23*xx);
    borders.push({x:xx,z:green+bend,y:crest,w:1.75,tone:.98+.24*Math.sin(xx*.25)});
    if(Math.sin(xx*.204+dir)>.15||j>9)borders.push({x:xx,z:red+bend,y:.34+.07*Math.cos(xx*.691),w:1.54,russet:true});
    if(!software)continue;
    box(xx,.37,green,1.39,.53,.81,'#5c772b');
    ball(xx,.62,green,1.77,.66+.13*Math.sin(xx),1.06,j%3>1?'#768540':'#677839');
    ball(xx,.298,red,1.88,.47+.05*Math.sin(xx*7),.68,'#65392e')
   }
  }
 }
 const {x,z}=island;
 cyl(x,.09,z,21,.069,21,'#c2bfab');
 cyl(x,.119,z,19.4,.054,19.4,'#637485');
 cyl(x,.21,z,7.6,.25,7.6,'#d5ccba');
 cyl(x,.33,z,7.2,.085,7.2,'#91a654');
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,c=Math.cos(a),s=Math.sin(a);
  for(const [r,y,h,col] of [[3.06,.61,.53,'#954136'],[2.44,.76,.84,i%3?'#648035':'#708b3d']]){
   part('box',x+r*c,y,z+r*s,.71,h,.67,col,-a);
   ball(x+r*c,y+.43*h,z+r*s,.88,.25,.88,col)
  }
 }
 block(x,z,6.6,6.6);tree(x,z,1.04)
}
