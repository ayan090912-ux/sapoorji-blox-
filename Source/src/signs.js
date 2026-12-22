import * as T from 'three';
import {buildings,stops} from './layout.js';

// Author one enamel plate per identity, not one texture per elevation.
// c,s follow a wall from left to right. Its outward normal is (-s,0,c).
export function entrances(){
 const signs=[];
 for(const b of buildings)for(const side of [-1,1]){
  const c=Math.cos(b.a)*side,s=Math.sin(b.a)*side,r=b.d*.5+2.935;
  signs.push({b,x:b.x-s*r,y:3.572,z:b.z+c*r,c,s,w:2.081,h:.844,kind:'wall'});
 }
 for(const b of stops){
  const c=b.front,out=b.kind==='shop';
  signs.push({b,x:b.x,y:out?3.98:1.45,z:b.z+c*(out?2.31:-1.9),c,s:0,w:out?5.9:3.65,h:out?.96:.67,kind:'store'});
 }
 return signs;
}
export function signage(scene,software,signs){
 const sources=[...buildings,...stops],tile=matchMedia('(pointer:coarse)').matches?128:192,cols=20;
 const atlas=document.createElement('canvas');
 atlas.width=tile*cols;atlas.height=tile*Math.ceil(sources.length/cols)/2;
 const ctx=atlas.getContext('2d'),index=new Map(sources.map((q,i)=>[q,i]));
 const tex=new T.CanvasTexture(atlas);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 function paint(b){
   const i=index.get(b),store=!b.gameName;
   const [family,num]=store?['',b.name]:b.gameName.split(' ');
   const code=b.cluster?b.name:b.name===b.gameName?num:b.name;
   ctx.setTransform(tile/192,0,0,tile/192, i%cols*tile, Math.floor(i/cols)*tile/2);
   ctx.fillStyle=store?'#673524':['#193f38','#193a57','#572e27'][b.t]||'#142c30';ctx.fillRect(0,0,192,96);
   ctx.strokeStyle='#ebc489';ctx.lineWidth=1.4;ctx.strokeRect(4,4,184,88);
   ctx.textAlign='center';ctx.textBaseline='middle';
   if(!store){
    ctx.fillStyle='#f5ce93';ctx.font='bold 16px Arial, sans-serif';
    ctx.fillText(b.family?b.family.toUpperCase()+'  ·  '+b.bhk+' BHK':family.toUpperCase(),96,20,156);
    for(const x of [11,181])for(const y of [11,85]){ctx.beginPath();ctx.arc(x,y,1.6,0,Math.PI*2);ctx.fill()}
   }
   ctx.fillStyle='#fff3d8';
   if(store)ctx.scale(1,2.3);
   ctx.font=store?'bold 23px Georgia,serif':'bold 61px Arial,sans-serif';
   ctx.fillText(code,96,store?21:60,165);tex.needsUpdate=true;
 }
 sources.forEach(paint);
 // Both render paths consume the same UV rectangle and world-space corners.
 const verts=[],texcoords=[],indices=[];
 for(const q of signs){
  const {x,y,z,w,h,c,s,b}=q,i=index.get(b);
  const l=i%cols*tile,r=Math.floor(i/cols)*tile/2,k=verts.length/3;
  q.rect=[l+1,r+1,tile-2,tile/2-2];
  q.vs=[[0,0],[0,1],[1,1],[1,0]].map(([u,v])=>{
    const X=x+(u-.5)*c*w,Y=y+(.5-v)*h,Z=z+(u-.5)*s*w;
    verts.push(X,Y,Z);texcoords.push((l+1+u*(tile-2))/atlas.width,1-(r+1+v*(tile/2-2))/atlas.height);
    return {x:X,y:Y,z:Z}
  });
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 if(software)scene.userData.lettering={signs,atlas};
 else{
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const mesh=new T.Mesh(geo,mat);scene.add(mesh);
 }
 return paint;
}
