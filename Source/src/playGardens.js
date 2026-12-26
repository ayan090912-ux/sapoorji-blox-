import * as T from 'three';
import {venues} from './layout.js';

// Clean landscaped Shukhobrishti neighbourhood rest pockets (clear open north-south aisle at x=v.x).
export function playGardens(scene,{box,cyl,ball,block,bench,tree,install,points}){
 for(const v of venues){
  const {x,z,slug,paint}=v,rose=slug==='pairs',lotus=slug==='echo';
  const cream='#e4dfd4',post='#45484c',green='#3f6b35';
  const B=(u,y,t,w,h,d,c,a)=>box(x+u,y,z+t,w,h,d,c,a);
  const C=(u,y,t,w,h,d,c)=>cyl(x+u,y,z+t,w,h,d,c);
  const F=(u,y,t,w,h,d,c)=>ball(x+u,y,z+t,w,h,d,c);
  points.push({...v,type:'game'});
  // Clean stone-paved central aisle (walkable(place.x, place.z+i) for i=-9..4)
  B(0,.075,-3,4.2,.04,14.8,'#c6c0b4');
  for(let i=-9;i<5;i++)B(0,.102,i,3.9,.014,.92,i%2?'#d5cfc2':'#ccc5b7');

  // Compact off-aisle neighbourhood signboard on slim steel posts (never blocks road)
  B(-3.4,1.25,-2.2,.10,2.5,.10,post);
  B(-1.8,1.25,-2.2,.10,2.5,.10,post);
  B(-2.6,2.10,-2.2,2.1,.72,.12,paint);
  if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=512;cv.height=176;
   const ctx=cv.getContext('2d');ctx.fillStyle='#2b3438';ctx.fillRect(0,0,512,176);
   ctx.fillStyle=paint;ctx.fillRect(0,0,512,24);
   ctx.textAlign='center';ctx.fillStyle=cream;ctx.font='700 24px system-ui';
   ctx.fillText(v.garden.toUpperCase(),256,64);
   ctx.fillStyle='#ffffff';ctx.font='800 46px system-ui';ctx.fillText(v.name,256,126);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   const mat=new T.MeshBasicMaterial({map,toneMapped:false});
   const geo=new T.PlaneGeometry(2.04,.66);
   for(const k of [-1,1]){
    const sign=new T.Mesh(geo,mat);
    sign.position.set(x-2.6,2.10,z+(k===1?-2.13:-2.27));sign.rotation.y=k===1?0:Math.PI;
    scene.add(sign);
   }
  }
  for(const side of [-1,1]){
   const u=side*4.65;
   tree(x+side*8.6,z-7.5,1.35,rose);
   install(x+side*3.8,z+2);install(x+side*3.9,z-8.5);
   bench(x+side*5.4,z+1.4,-side*2.2);
   points.push({x:x+side*5.4,z:z+1.4,angle:-side*2.2,type:'bench',name:v.garden+' bench',description:'Sit in the pocket green.'});
   // Low natural lawn shrub planters instead of neon toy wheels/cones
   C(u,.16,-4.2,3.4,.28,3.4,'#8f8b80');
   C(u,.31,-4.2,3.0,.06,3.0,'#54483c');
   block(x+u,z-4.2,2.8,2.8);
   for(let i=0;i<7;i++){
    const a=i*(Math.PI*2/7),r=i===0?0:.92;
    F(u+r*Math.cos(a),.52,-4.2+r*Math.sin(a),1.05,.62,1.02,i%2?green:'#4d783d');
   }
  }
 }
}
