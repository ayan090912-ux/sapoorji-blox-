import * as THREE from 'three';
import {streets} from './garden.js';

export function lamps(scene,{box,cyl,part,ball,block},software,coarse){
 const fixtures=[],sources=[],dark='#263e3c',trim='#bd8b48',glass='#ffe5a2';
 const occupied=(x,z)=>fixtures.some(f=>(f.x-x)**2+(f.z-z)**2<4**2);
 function install(x,z,kind='garden',rot=0){
  if(occupied(x,z))return;
  const road=kind==='road',deck=kind==='bridge',h=road?6.3:deck?2.55:3.72;
  fixtures.push({x,z,h,kind,rot});
  if(!deck)block(x,z,.28,.28);
  if(road&&!software){
    sources.push({x:x+1.97*Math.cos(rot),z:z+1.97*Math.sin(rot),y:5.95,road});
    return
  }
  const post=(y,w,height,color=dark)=>part('pole',x,y,z,w,height,w,color);
  post(h/2,.129,h);post(.44,.32,.85);post(.2,.47,.34);post(.9,.27,.12,trim);
  post(h-.77,.215,.08,trim);
  if(road){
    box(x,h,z,3.8,.13,.16,dark,-rot);
    for(let side of [-1,1]){
     const X=x+side*1.73*Math.cos(rot),Z=z+side*1.73*Math.sin(rot);
     box(X,h,Z,1.14,.19,.55,dark,-rot);
     box(X,h-.132,Z,.98,.11,.5,glass,-rot);
     sources.push({x:X,z:Z,y:h-.24,road});
    }
  }else{
    post(h-.45,.55,.12);
    post(h-.34,.42,.13,trim);
    post(h,.49,.62,glass);
    post(h+.336,.67,.11);
    part('cone',x,h+.535,z,.89,.36,.89,dark);
    post(h+.73,.135,.22,trim);
    sources.push({x,z,y:h,road});
  }
 }
 // Ground light pools use an instanced radial falloff, not a light per lamp.
 function finish(){

  const bulbs=scene.children.filter(m=>m.isInstancedMesh&&m.material.color.getHexString()==='ffe5a2').map(m=>m.material);
  const windows=new Set(scene.children.filter(m=>m.isInstancedMesh&&m.material.color.getHexString()==='637c86').map(m=>m.material));
  const local=[],glows=[];
  let pools;
  if(!software&&bulbs.length){
   const size=64,data=new Uint8Array(size*size*4);
   for(let i=0;i<size*size;i++){
    const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/32;
    data.set([255,255,255,Math.round(255*Math.max(0,1-r)**2)],4*i);
   }
   const map=new THREE.DataTexture(data,size,size);map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
   const material=new THREE.MeshBasicMaterial({map,color:'#ffb648',depthWrite:false,transparent:true,blending:THREE.AdditiveBlending});
   pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,fixtures.length);
   const tmp=new THREE.Object3D();
   fixtures.forEach((p,i)=>{
    tmp.position.set(p.x,p.kind==='bridge'?.32:.207,p.z);
    tmp.scale.set(p.h*3,1,p.h*3);tmp.updateMatrix();pools.setMatrixAt(i,tmp.matrix);
   });
   scene.add(pools);
   const spriteMaterial=new THREE.SpriteMaterial({map,color:'#ffc060',depthWrite:false,transparent:true,blending:THREE.AdditiveBlending});
   for(let i=0;i<(coarse?20:46);i++){
    const s=new THREE.Sprite(spriteMaterial);scene.add(s);glows.push(s);
   }
   for(let i=0;i<(coarse?2:4);i++){const light=new THREE.PointLight('#ffbc73',0,10,2);scene.add(light);local.push(light)}
  }
  let strength=0,px=Infinity,pz=Infinity;
  function setTime(t){
   strength=t==='day'?0:t==='night'?1:.58;
   if(scene.userData.dusk)scene.userData.dusk.value=strength;
   scene.userData.lightLevel=strength;scene.userData.lanterns=sources;
   windows.forEach(m=>{m.emissive.set('#ffc375');m.emissiveIntensity=strength*1.62});
   bulbs.forEach(m=>{m.emissive.set('#ffc567');m.emissiveIntensity=strength*3.1});
   if(pools){pools.visible=!!strength;pools.material.opacity=strength*.53}
   glows.forEach(s=>{s.visible=!!strength;s.material.opacity=strength*.58});
   local.forEach(light=>light.intensity=0);px=Infinity;
  }
  function follow({x,z}){
   if(!strength||software||(x-px)**2+(z-pz)**2<2)return;
   px=x;pz=z;
   for(const p of sources)p.dist=(x-p.x)**2+(z-p.z)**2;
   sources.sort((a,b)=>a.dist-b.dist);
   glows.forEach((s,i)=>{
    const p=sources[i];s.visible=!!p&&p.dist<140**2;
    if(s.visible){s.position.set(p.x,p.y,p.z);s.scale.setScalar(p.road?4.5:3.1)}
    if(i<local.length&&p){local[i].position.set(p.x,p.y-.32,p.z);local[i].intensity=strength*(p.road?44:21)*Math.max(0,1-p.dist/440);}
   });
  }
  setTime('day');return {fixtures,sources,setTime,follow};
 }
 return {fixtures,install,finish,occupied,streets:()=>streets(install,occupied)};
}
