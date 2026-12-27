// City geometry is owned by the streaming chunk, never by the player HUD.
import * as T from 'three';
import source from './districtData.json' with {type:'json'};
export const district=source;
const use=new Map(source.parcels.map(p=>[p.key,p.group]));
export function parcelFor(i,x,z){
 const r=source.members[i];
 return r&&r[0]===x&&r[1]===z ? use.get(r[2]) : undefined;
}

// Keep detail draws bounded by material/primitive, not by the number of windows.
export function kit(parent,disposables,meta){
 const keep=o=>{disposables.push(o);return o};
 const bins=new Map();
 function piece(x,y,z,w,h,d,col,ry=0,geo='box',rz=0,rx=0){
  if(!bins.has(geo))bins.set(geo,[]);
  bins.get(geo).push({x,y,z,w,h,d,col,ry,rz,rx});
 }
 function flush(){
  const mat=keep(new T.MeshStandardMaterial({roughness:.83}));
  const dummy=new T.Object3D(),c=new T.Color();
  for(const [type,items] of bins){
   const geo=keep(type==='post'?new T.CylinderGeometry(.5,.5,1,14):type==='leaf'?new T.IcosahedronGeometry(.5,1):new T.BoxGeometry());
   const surf=type==='glass'?keep(new T.MeshStandardMaterial({roughness:.22,metalness:.32})):mat;
   const batch=new T.InstancedMesh(geo,surf,items.length);
   items.forEach(({x,y,z,w,h,d,col,ry,rz,rx},i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
    dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
    batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,c.set(col));
   });
   batch.castShadow=type!=='glass';batch.receiveShadow=true;
   batch.userData={...meta,primitive:type};parent.add(batch);
  }
 }
 return {piece,flush,keep};
}

// Fixture positions are mapped. The style, height when absent and bearing are estimates.
export function districtLayer(parent,disposables,features,shape){
 const meta={source:'OpenStreetMap',source_date:source.dates.fixtures,confidence:'real-mapped',finish:'filler'};
 const {piece,flush,keep}=kit(parent,disposables,{...meta,ids:features.filter(f=>typeof f[2]==='number').map(f=>f[0])});
 const pavement=new Map();
 for(const [key,kind,x,z,a] of features){
  if(Array.isArray(x)){
   const fill={pitch:'#618757',parking:'#777c7e',swimming_pool:'#50b2c2',playground:'#c69164'}[kind];
   if(fill){
    if(!pavement.has(kind))pavement.set(kind,keep(new T.MeshStandardMaterial({color:fill,roughness:kind==='swimming_pool'?.26:.92})));
    const geo=keep(new T.ShapeGeometry(shape(x,[])));geo.rotateX(-Math.PI/2);
    const patch=new T.Mesh(geo,pavement.get(kind));
    patch.position.y=.042;patch.receiveShadow=true;
    patch.userData={...meta,source:'OSM:'+key};patch.name=kind;parent.add(patch);continue;
   }
   for(let j=2;j<x.length;j+=2){
    const u=x[j-2],v=x[j-1],dx=x[j]-u,dz=x[j+1]-v,len=Math.hypot(dx,dz);
    if(len<.15)continue;
    const w=kind==='cycleway'?2.2:kind==='path'?1.38:kind==='pedestrian'?3.6:1.95;
    piece(u+dx/2,.026,v+dz/2,len+.23,.062,w,kind==='cycleway'?'#b07358':kind==='path'?'#cdb698':'#cebfae',-Math.atan2(dz,dx),'paths');
   }
   continue;
  }
  // Local bench/stop frame follows the nearest mapped road tangent.
  const b=(u,h,v,w,t,d,c)=>piece(x+Math.cos(a)*u-Math.sin(a)*v,h,z+Math.sin(a)*u+Math.cos(a)*v,w,t,d,c,-a);
  const ink='#26393a',slat='#a6734c';
  if(kind==='traffic_signals'){
   b(0,1.58,0,.14,3.15,.14,ink);b(0,3.42,0,.45,1.24,.31,ink);
   ['#b9513e','#c19549','#397a69'].forEach((c,i)=>b(0,3.81-.39*i,.16,.27,.27,.04,c));
  }else{
   for(const sign of [-1,1])b(.76*sign,.3,0,.08,.58,.49,ink);
   for(let j=-1;j<=1;j++)b(0,.59,j*.17,2.15,.09,.15,slat);
   for(const y of [.8,1])b(0,y,-.22,2.15,.15,.09,slat);
   for(const s of [-1,1])b(s*.85,.79,-.24,.09,.55,.09,ink);
   if(kind==='bus_stop'){
    for(const s of [-1,1])b(s*1.62,1.45,-.49,.11,2.9,.12,ink);
    b(0,2.89,.13,3.92,.16,1.85,'#436579');
    b(0,2.67,1,3.9,.32,.07,'#25769b');
    b(0,2.55,1.04,3.87,.065,.04,'#e7b653');
    b(0,1.53,-.51,3.25,.57,.06,'#81999c');
   }
  }
 }
 flush();
 // The path batch must list the paths' own provenance, not the point layer.
 for(const child of parent.children)if(child.userData.primitive==='paths'){
  child.userData.ids=features.filter(f=>Array.isArray(f[2])&&!['pitch','parking','swimming_pool','playground'].includes(f[1])).map(f=>f[0]);
  child.userData.source_date=source.dates.tracks;
 }
}

// Front edges follow the actual outline rather than the axis-aligned envelope.
export function districtRelief(b,height,parts,office){
 if(!b.poly||b.floors<2)return;
 const a=b.poly,edges=[];
 for(let i=0;i<a.length;i+=2){
  const j=(i+2)%a.length,dx=(a[j]-a[i])/2,dz=(a[j+1]-a[i+1])/2;
  const len=Math.hypot(dx,dz);
  if(len>=9)edges.push({x:b.x+a[i]/2,z:b.z+a[i+1]/2,dx,dz,len});
 }
 const accent=office?'#425765':['#cda886','#839c91','#c78062'][Math.abs(Math.round(b.x))%3];
 for(const {x,z,dx,dz,len} of edges.sort((a,b)=>b.len-a.len).slice(0,4)){
  const ry=-Math.atan2(dz,dx),n=Math.min(20,Math.ceil(len/(office?2.8:4.7)));
  const put=(f,y,w,h,d,col)=>parts.push({x:x+f*dx,z:z+f*dz,w,y,h,d,col,ry});
  for(let i=0;i<=n;i++)put(i/n,height/2,office?.15:i%3?.32:1.14,height+.2,office?1.08:.88,office||i%3===0?accent:'#efe6d3');
  put(.5,height+.32,len+.2,.31,1.14,accent);
  if(!office&&n>2)for(let k=1;k<Math.min(b.floors,18);k++){
    const y=3.5+(height-3.5)*(k-.4)/b.floors;
    put(1/n,y,.79,.58,1.36,'#dfdbce');put(1/n,y,.54,.36,1.39,'#7c7c74');
  }
 }
}
