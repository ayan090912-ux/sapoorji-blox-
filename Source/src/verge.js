// Same local-origin meshes as blender/models/verge.glb, packed without an
// external fetch so Play.html works offline. Right-handed, Y up, +Z front.
import * as T from 'three';
import data from './verge.json' with {type:'json'};
import {buildings} from './layout.js';

function geometry(points,colors){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 return geo
}
function unpack(name){
 const bytes=Uint8Array.from(atob(data[name]),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);
 const points=[],colors=[],tint=new T.Color();
 for(let i=0;i<bytes.length;i+=9){
  for(let j=i;j<i+6;j+=2)points.push(view.getInt16(j,true)/2000);
  colors.push(...tint.setRGB(bytes[i+6]/255,bytes[i+7]/255,bytes[i+8]/255,T.SRGBColorSpace).toArray())
 }
 return geometry(points,colors)
}

// Small silhouette for distant trees. The two levels use the same root,
// rotation, crown envelope, wind and tint. No duplicate canopy underneath.
function outlineTree(){
 const pos=[],col=[];
 function add(g,x,y,z,w,h,d,c){
  const v=g.scale(w,h,d).translate(x,y,z).getAttribute('position');
  const color=new T.Color(c);
  for(let i=0;i<v.count;i++){pos.push(v.getX(i),v.getY(i),v.getZ(i));col.push(color.r,color.g,color.b)}
  g.dispose()
 }
 add(new T.CylinderGeometry(.1,.21,3.9,6,1,true).toNonIndexed(),0,1.95,0,1,1,1,'#684935');
 for(let k=0;k<6;k++){
  const a=k*2.4;
  add(new T.IcosahedronGeometry(1),Math.sin(a)*1.1,4.19+k*.17,Math.cos(a)*1.1,1.7,1.57,1.7,k%2?'#506e34':'#40632e')
 }
 add(new T.IcosahedronGeometry(1),0,5.32,0,1.92,1.68,1.78,'#708f42');
 return geometry(pos,col)
}
function material(scene,name){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.84});
 m.customProgramCacheKey=()=>name;
 if(name==='VergeTree'){
  m.side=T.DoubleSide;
  m.onBeforeCompile=s=>{
   s.uniforms.timeWind=scene.userData.wind??={value:0};
   s.uniforms.rainAmount=scene.userData.wet??={value:0};
   s.vertexShader='uniform float timeWind, rainAmount;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 root = instanceMatrix[3].xyz;
    float phase = dot(root.xz,vec2(.104,.058));
    float sway = smoothstep(.9,7.,position.y);
    float gust = .5 + .5 * sin(phase + .73*timeWind);
    float bend = (.046 + .103*gust + .085*rainAmount)*sway;
    float flutter = .015*sway*sin(4.8*timeWind + phase + dot(position,vec3(3.,5.,2.)));
    vec2 motion = vec2(bend*(.62+sin(phase+1.84*timeWind))+flutter,bend*.38*cos(phase+1.17*timeWind));
    transformed.xz += vec2(dot(normalize(instanceMatrix[0].xz),motion),dot(normalize(instanceMatrix[2].xz),motion));
   `)
  }
 }else if(name==='VergeLamp'){
  m.onBeforeCompile=s=>{
   s.uniforms.duskLevel=scene.userData.dusk??={value:0};
   s.fragmentShader='uniform float duskLevel;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    totalEmissiveRadiance += smoothstep(.91,.98,diffuseColor.r) * vec3(3.,1.8,.63) * duskLevel;
   `)
  }
 }
 return m
}

export {unpack as vergeGeometry,material as vergeMaterial,outlineTree};
export function streetDetails(scene,trees,lights,mobile){
 const dummy=new T.Object3D(),tint=new T.Color();
 const treeMat=material(scene,'VergeTree');
 function pool(name,capacity,geo=unpack(name),mat=material(scene,name)){
  const mesh=new T.InstancedMesh(geo,mat,capacity);
  mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
  mesh.castShadow=name!=='VentBand';mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);return mesh
 }
 const detail=pool('VergeTree',mobile?6:16,unpack('VergeTree'),treeMat);
 const far=pool('TreeOutline',trees.length,outlineTree(),treeMat);
 const posts=lights.filter(p=>p.kind==='road'),lamps=pool('VergeLamp',posts.length);
 const mounts=[];
 for(const b of buildings)if(b.t===0)for(const sign of [-1,1])for(const k of [-1,1]){
  const u=sign*(b.d/2+1.47),dx=k*b.w*.373;
  mounts.push({x:b.x-Math.sin(b.a)*u+Math.cos(b.a)*dx,z:b.z+Math.cos(b.a)*u+Math.sin(b.a)*dx,angle:-b.a+(sign===1?0:Math.PI)})
 }
 const bands=pool('VentBand',mobile?42:114);
 function place(mesh,x,y,z,angle,width=1,height=1){
  dummy.position.set(x,y,z);dummy.scale.set(width,height,width);
  dummy.rotation.y=angle;dummy.updateMatrix();
  mesh.setMatrixAt(mesh.count++,dummy.matrix)
 }
 let ox=-999,oz=-999;
 return ({x,z})=>{
  if((x-ox)**2+(z-oz)**2<16)return;
  ox=x;oz=z;
  const within=(list,r)=>{
   const nearby=[];
   for(const p of list){
    p.dist2=(x-p.x)**2+(z-p.z)**2;
    if(p.dist2<r*r)nearby.push(p)
   }
   return nearby.sort((a,b)=>a.dist2-b.dist2)
  };
  const pools=[far,detail,lamps,bands];
  for(const m of pools)m.count=0;
  const radius=mobile?115:159;
  for(const p of within(trees,radius)){
   // Foreground forked branches are in canopy.js. A small middle-distance
   // pool hands over to one simple silhouette beyond the detailed foliage.
   if(p.dist2<(mobile?42:64)**2)continue;
   const m=p.dist2<(mobile?66:95)**2&&detail.count<(mobile?2:4)?detail:far;
   const k=p.tone*8;
   m.setColorAt(m.count,tint.setRGB(.87+.18*Math.cos(k),.99+.12*Math.sin(k),.88+.12*Math.sin(k)));
   place(m,p.x,.024,p.z,k,p.s*(.72+.11*Math.sin(k)),p.s*(.76+.09*Math.cos(k)))
  }
  for(const p of within(posts,radius))place(lamps,p.x,.08,p.z,Math.PI/2-p.rot);
  for(const p of within(mounts,mobile?43:70)){
   if(bands.count+1>bands.instanceMatrix.count)break;
   place(bands,p.x,3.816,p.z,p.angle,.936,.906)
  }
  for(const m of pools){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
