import * as T from 'three';
import {atBuilding,isWater} from './garden.js';
import {pavement} from './pond.js';
// A sparse grid of ground footprints prevents blades growing through the
// actual road, car park or walkway geometry. Only the camera neighbourhood
// carries 3D blades. Distant grass stays on the shared surface shader.
export function turf(scene,batches,mobile,extraBlocked=null){
 if(typeof document==='undefined')return ()=>{};
 const cells=new Map(),id=(i,j)=>i+j*256;
 for(const group of batches.values()){
  if(!['BoxGeometry','CylinderGeometry'].includes(group.geo.type))continue;
  for(const mat of group.matrices){
   const e=mat.elements,h=e[13]+e[5]*.5;
   if(h<.014||h>.34||Math.abs(e[5])>.49)continue;
   const w=Math.hypot(e[0],e[2])*.5,d=Math.hypot(e[8],e[10])*.5;
   if(w*d<.11)continue;
   const x=e[12],z=e[14],c=e[0]/(2*w),s=e[2]/(2*w),u=w*Math.abs(c)+d*Math.abs(s)+.38,v=w*Math.abs(s)+d*Math.abs(c)+.38;
   const item={x,z,w,d,c,s,h,green:group.color==='#86ac60'};
   for(let i=Math.floor((x-u)/10);i<=Math.floor((x+u)/10);i++)
    for(let j=Math.floor((z-v)/10);j<=Math.floor((z+v)/10);j++){
     const n=id(i,j);if(!cells.has(n))cells.set(n,[]);cells.get(n).push(item)
    }
  }
 }
 function surface(x,z){
  let y=-.016;
  for(const f of cells.get(id(Math.floor(x/10),Math.floor(z/10)))||[]){
   const dx=x-f.x,dz=z-f.z;
   if(Math.abs(dx*f.c+dz*f.s)>f.w+.27||Math.abs(dz*f.c-dx*f.s)>f.d+.27)continue;
   if(!f.green)return -1;
   y=Math.max(y,f.h-.008)
  }
  if(pavement(x,z)||isWater(x,z)||Math.abs(z-338)<3.6&&x>396&&x<1141||atBuilding(x,z,.35)||extraBlocked?.(x,z))return -1;
  return y
 }
 const hash=n=>{const x=Math.sin(n)*71416.346;return x-Math.floor(x)};
 const pos=[],cols=[],indices=[];
 for(let j=0;j<29;j++){
  const a=j*2.4,u=hash(j*1.672)*.408,v=hash(j*2.773),x=Math.cos(a)*u,z=Math.sin(a)*u,angle=v*6.28;
  const width=.004+hash(j*9.147)*.005,c=width*Math.cos(angle),s=width*Math.sin(angle);
  const size=.43+.56*hash(j*13.31),dx=v*.105-.063,dz=.057*hash(j*17),k=pos.length/3;
  pos.push(x-c,0,z-s,x+c,0,z+s,x-.48*c+dx*.26,size*.55,z-.48*s+dz*.26,x+.48*c+dx*.26,size*.55,z+.48*s+dz*.26,x+dx,size,z+dz);
  for(const t of [.29,.43,.88,.92,1.44])cols.push(t*(1.06-.27*v),t,t*.77);
  indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
 }
 const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(mat3(viewMatrix)*vec3(.0,1.,.0)+normal*.23);
  `);
  s.uniforms.wind=scene.userData.wind??={value:0};
  s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 patchPos=instanceMatrix[3].xz;
   float fade=1.-smoothstep(${mobile?'6.,10.':'10.,15.'},length(cameraPosition.xz-patchPos));
   float wave=sin(wind*2.12+dot(patchPos,vec2(.54,.49)));
   transformed.x+=position.y*position.y*(.013+.031*wave);
   transformed.y*=fade;
  `)
 };
 const mesh=new T.InstancedMesh(g,m,mobile?445:1060),dummy=new T.Object3D(),tint=new T.Color();
 mesh.name='Grass';mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 let X=-500,Z=-500;
 return ({x,z})=>{
  if((X-x)**2+(Z-z)**2<3.6)return;X=x;Z=z;
  const a=mobile?.72:.62,n=mobile?16:26,rows=[];
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   if(i*i+j*j>n*n)continue;
   const I=Math.round(x/a)+i,J=Math.round(z/a)+j,seed=I*17.71+J*76.52;
   const u=a*(I+hash(seed)*.91),v=a*(J+hash(seed*3)*.91);
   const y=surface(u,v);if(y<-.05)continue;
   rows.push({u,v,y,seed,r:i*i+j*j})
  }
  rows.sort((a,b)=>a.r-b.r);mesh.count=0;
  for(const {u,v,y,seed} of rows){
   if(mesh.count===mesh.instanceMatrix.count)break;
   const dry=hash(seed*5.3),height=.047+.046*hash(seed*1.07)+.017*Math.sin(u*.65+v*1.12);
   dummy.position.set(u,y,v);dummy.scale.set(1.1,height,1);dummy.rotation.y=seed;dummy.updateMatrix();
   mesh.setMatrixAt(mesh.count,dummy.matrix);
   mesh.setColorAt(mesh.count++,tint.setRGB(.112+dry*.095,.178+dry*.099,.052+dry*.021))
  }
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
