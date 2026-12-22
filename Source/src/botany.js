import * as T from 'three';
// Break up faceted crown edges with small, overlapping leaf sprays. Build one
// shared mesh, then draw only the nearest cells using a fixed instance pool.
export function foliage(scene,crowns,mobile){
 let seed=121;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const cells=new Map();
 for(const q of crowns){
  const e=q.m.elements,id=Math.floor(e[12]/32)+':'+Math.floor(e[14]/32);
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push(q);
 }
 const pos=[],colors=[],idx=[];
 for(let j=0;j<(mobile?43:87);j++){
  const p=new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize();
  const r=p.clone().multiplyScalar(.42+rand()*.09),t=p.clone().cross(new T.Vector3(.13,1,.12)).normalize();
  const v=p.clone().cross(t);
  const a=rand()*6.28;
  const b=t.clone().multiplyScalar(Math.sin(a)).addScaledVector(v,Math.cos(a)).multiplyScalar(.04+rand()*.06);
  const l=p.clone().multiplyScalar(.12+rand()*.12).addScaledVector(t,.065);
  const shade=.64+rand()*.49+p.y*.26;
  const base=pos.length/3;
  for(const [i,k,light] of [[-.36,0,.55],[.44,-1,.86],[1,0,1.41],[.45,1,1.12]]){
   const w=r.clone().addScaledVector(b,k).addScaledVector(l,i);pos.push(w.x,w.y,w.z);
   colors.push(shade*light,shade*light,shade*light*.94);
  }
  idx.push(base,base+1,base+2,base,base+2,base+3);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 const breeze=scene.userData.wind??={value:0};
 mat.onBeforeCompile=s=>{
  s.uniforms.breeze=breeze;s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 fPos = (instanceMatrix * vec4(position, 1.)).xyz;
   transformed.x += .021*sin(fPos.z*.77+fPos.x*1.13+breeze*1.6);
   transformed.z += .007*cos(fPos.y*4.+breeze*3.);
  `);
 };
 const limit=mobile?680:1900,radius=mobile?38:63;
 const mesh=new T.InstancedMesh(geo,mat,limit);
 mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 const color=new T.Color();let px=-200,pz=-200;
 return ({x,z})=>{
  if((x-px)**2+(z-pz)**2<16)return;
  px=x;pz=z;const near=[];
  for(let i=Math.floor((x-radius)/32);i<=Math.floor((x+radius)/32);i++)for(let j=Math.floor((z-radius)/32);j<=Math.floor((z+radius)/32);j++){
   const list=cells.get(i+':'+j);if(!list)continue;
   for(const q of list){const e=q.m.elements;q.d=(e[12]-x)**2+(e[14]-z)**2;if(q.d<radius**2)near.push(q)}
  }
  if(near.length>limit)near.sort((a,b)=>a.d-b.d);
  mesh.count=Math.min(limit,near.length);
  for(let i=0;i<mesh.count;i++){
    const q=near[i];mesh.setMatrixAt(i,q.m);mesh.setColorAt(i,color.set(q.col));
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
}
