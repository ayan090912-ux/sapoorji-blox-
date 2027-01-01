// Third rotary, New Town. The model is authored in metres, Y up.
// Gate position from the OSM relation. Only the span of the walkway,
// its elevation and the arch height are specified by the project website.
import * as T from 'three';
import locator from './gateRing.json' with {type:'json'};

const {sin,cos,PI,cosh,acosh}=Math;
const tau=2*PI;
const here='2027-01-01';
const article='https://www.biswabanglagatekolkata.in/gate.php';
const photo='https://www.wbhidcoltd.com/gallery/biswa-bangla-gate';
export const gate={x:locator.x,z:locator.z,diameter:60,platform:25,apex:55,scale:1.115,angle:.085};
const curve=21;
const radius=curve*acosh(1+(gate.apex-.25)/curve);
export const feet=Array.from({length:4},(_,i)=>{
 const a=PI/4+i*PI/2+gate.angle;
 return {x:gate.x+sin(a)*radius*gate.scale,z:gate.z+cos(a)*radius*gate.scale,r:i%2?3:4.9};
});
export function clearRotary(x,z,r=57){return (x-gate.x)**2+(z-gate.z)**2<r*r}
export function gateHit(x,z,r){
 return clearRotary(x,z,60+r)&&feet.some(f=>(x-f.x)**2+(z-f.z)**2<(r+f.r)**2);
}
// Fit the camera without changing the destination marker or multiplayer IDs.
export const gateView={x:gate.x+6.8,z:gate.z+86,yaw:Math.atan2(6.8,86),showcase:true};
export function buildGate(coarse=false,withSign=true){
 const root=new T.Group();root.name='Third rotary';
 const anchor={source:locator.source,source_date:locator.source_date,confidence:'real-mapped',
  easting:locator.easting,northing:locator.northing,crs:'EPSG:32645',measurement_source:article};
 root.userData=anchor;
 const design={...anchor,source:photo,source_date:'unknown',accessed:here,confidence:'photo-estimated',
  placement:locator.source,field_check:'alignment, section, materials and openings'};
 const dressing={source:'Rotary interpretation',source_date:here,confidence:'filler'};
 const mat=(name,color,roughness,metalness,glow)=>{
   const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
   m.name=name;
   if(glow)m.emissive.set(glow);
   m.emissiveIntensity=0;
   return m;
 };
 const steel=mat('Pearl steel','#e3e2d9',.38,.28,'#9abbd3');
 const silver=mat('Brushed aluminium','#b9b9af',.4,.53,'#f9cf9f');
 const shadow=mat('Bracket steel','#4b5358',.43,.52);
 const glass=mat('Petrol glass','#1b474c',.15,.42,'#336971');
 // Dark solar glass picks up the horizon and a softened zenith, instead
 // of a flat colour. The static GLB uses the underlying PBR material.
 glass.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 gatePosition;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ngatePosition=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='varying vec3 gatePosition;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 ray=normalize(gatePosition-cameraPosition);
     float axis=atan(ray.x,ray.z);
     float pane=floor(125.*axis);
     float glint=fract(sin(pane*17.231)*173.728);
     float fade=smoothstep(-.24,.5,ray.y+.1*glint);
     float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);
     diffuseColor.rgb*=.74+glint*.47;
     diffuseColor.rgb+=vec3(.052,.085,.093)*fade*(.44+.56*rim);
   `);
 };
 const inside=mat('Gallery tint','#244f54',.23,.34,'#ffca84');
 const trim=mat('Ivory edge','#f4eee2',.39,.25,'#ffdcac');
 const tape=mat('Warm white strip','#fff5de',.45,.16,'#ffce86');
 const dark=mat('Glazing bar','#16282e',.52,.46);
 const turf=mat('Island lawn','#6b8142',.96,0);
 const stone=mat('Edge stone','#958f83',.91,0);
 const bitumen=mat('Crossing','#474648',.96,0);
 const bins=new Map(),v=new T.Vector3(),up=new T.Vector3(0,1,0),tmp=new T.Object3D();
 const box=new T.BoxGeometry(),post=new T.CylinderGeometry(.5,.5,1,coarse?10:20);
 function attach(mesh,name,meta=design,cast=true){
  mesh.name=name;mesh.userData=meta;mesh.castShadow=cast&&!coarse;mesh.receiveShadow=true;root.add(mesh);
  return mesh;
 }
 function put(m,x,y,z,w,h,d,yaw=0,geo=box,meta=design,aim=null){
  const key=m.name+(geo===box?'':' round')+(meta===dressing?' landscape':'');
  if(!bins.has(key))bins.set(key,{geo,m,meta,rows:[]});
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
  if(aim)tmp.quaternion.setFromUnitVectors(up,aim);else tmp.rotation.set(0,yaw,0);
  tmp.updateMatrix();bins.get(key).rows.push(tmp.matrix.clone());
 }
 function beam(m,p,q,w,d=w){
  v.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);const l=v.length();
  put(m,(p[0]+q[0])*.5,(p[1]+q[1])*.5,(p[2]+q[2])*.5,w,l+.009,d,0,box,design,v.normalize());
 }
 const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
 function band(m,name,section,meta=design){
  const g=new T.LatheGeometry(section.map(([r,h])=>new T.Vector2(r,h)),coarse?96:192);
  return attach(new T.Mesh(g,m),name,meta,m!==glass&&m!==inside);
 }
 const y=gate.platform,r=gate.diameter/2;
 // Folded soffit, glazed outer curtain and opaque inner lining. No solid disk across the void.
 band(silver,'Panelled soffit',[[r-2.9,y+.32],[r-2.88,y-.28],[r-2.6,y-.61],[r-2.1,y-.76],[r+2.21,y-.74],[r+2.73,y-.51],[r+2.89,y+.16]]);
 band(steel,'Gallery deck',[[r+2.91,y+.19],[r+2.91,y-.04],[r-2.93,y-.04],[r-2.93,y+3.86],[r-2.61,y+4.16],[r+2.94,y+4.16]]);
 band(glass,'Green curtain wall',[[r+2.78,y],[r+2.78,y+4]]);
 band(trim,'Cap flashing',[[r+2.76,y+3.9],[r+2.99,y+3.96],[r+2.99,y+4.14],[r+2.71,y+4.25],[r-2.5,y+4.25],[r-2.95,y+3.91]]);
 for(const h of [y+.14,y+3.91])band(tape,'Cove light',[[r+2.85,h],[r+2.85,h+.048]]);
 const slices=128;
 for(let i=0;i<slices;i++){
  const a=tau*i/slices;
  put(i%4===0?silver:dark,...polar(a,32.825,y+2),i%4===0?.08:.042,3.83,.062,a);
  put(shadow,...polar(a,30,y-.758),.022,.02,4.23,a);
  if(i%13<4||i%17===0)put(inside,...polar(a+PI/slices,32.792,y+1.98),1.45,3.56,.04,a+PI/slices);
  if(i%4===0){
    const hi=y+3.91,lo=y+.22;
    const p=polar(a,32.985,i%8===0?lo:hi),q=polar(a+tau*4/slices,32.985,i%8===0?hi:lo);
    if(i%32>=8 && i%32<24)beam(silver,p,q,.112);
  }
 }
 // Four connection cradles, two crossing tapered box arches. Segment
 // boundaries and crown junction are built in the same local coordinates.
 function arch(a,t){
   const d=t*radius;
   return polar(a,d,gate.apex-.25-curve*(cosh(d/curve)-1));
 }
 for(let i=0;i<2;i++){
  const a=PI/4+i*PI/2;
  const steps=coarse?44:80;
  const P=[],F=[],C=[];
  for(let j=0;j<=steps;j++){
   const t=2*j/steps-1,w=.49+.65*t*t,h=.25+.85*Math.abs(t);
   const p=arch(a,t),slope=-Math.sinh(t*radius/curve),d=1/Math.hypot(1,slope);
   for(const [u,b] of [[-1,-.72],[-.8,-1],[.8,-1],[1,-.72],[1,.72],[.8,1],[-.8,1],[-1,.72]]){
    P.push(p[0]+u*w*cos(a)-b*h*d*slope*sin(a),p[1]+h*d*b,p[2]-u*w*sin(a)-b*h*d*slope*cos(a));
    const tint=.86+.1*(1-b)/2+.04*cos(j*11); C.push(tint,tint,tint);
   }
   if(j)for(let k=0;k<8;k++){
    const prev=(j-1)*8,l=prev+k,e=prev+(k+1)%8;
    F.push(l,e,e+8,l,e+8,l+8);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(F);g.computeVertexNormals();
  const archMat=steel.clone();archMat.vertexColors=true;
  attach(new T.Mesh(g,archMat),'Catenary '+(i+1));
  for(const side of [-1,1]){
    const p=arch(a,side);
    put(stone,p[0],.64,p[2],3.5,1.14,4.6,a,box,dressing);
    put(silver,p[0],1.3,p[2],2.94,.19,3.4,a);
    const az=side<0?a+PI:a;
    for(const sign of [-1,1]){
     beam(steel,polar(az,34.2,y-1.2),polar(az+.145*sign,32.12,y-.54),.32,.46);
     beam(silver,polar(az,33.85,y+4.5),polar(az+.121*sign,32.89,y+.12),.13);
    }
    put(turf,p[0],.195,p[2],11.7,.23,11.7,a,post,dressing);
    put(stone,p[0],.123,p[2],12.21,.28,12.21,a,post,dressing);
   }
 }
 // Two wrapped external stairs and three closed lift enclosures. Exterior only.
 for(const side of [-1,1]){
  const a=PI/4+(side===1?0:PI),[x,,z]=polar(a,37,0);
  put(shadow,x,y*.5,z,1.26,y,1.26,a,post);
  for(const dir of side===1?[-1,1]:[1]){
    const lx=x+dir*3*cos(a),lz=z-dir*3*sin(a);
    put(steel,lx,12.76,lz,2.42,24.97,2.41,a);
    put(glass,lx+sin(a)*1.22,12.83,lz+cos(a)*1.22,1.73,24.78,.07,a);
    for(let k=1;k<9;k++)put(silver,lx+sin(a)*1.3,k*2.78,lz+cos(a)*1.3,1.87,.11,.14,a);
  }
  const steps=coarse?72:144,angle=tau*4.5/steps;
  function outer(i,h){const b=a+i*angle;return [x+2.73*sin(b),.39+(y-.39)*i/steps+h,z+2.73*cos(b)]}
  for(let j=0;j<steps;j++){
    const b=a+j*angle;
    put(silver,x+1.62*sin(b),.32+(y-.39)*j/steps,z+1.62*cos(b),angle*2.86,.16,2.39,b);
    beam(steel,outer(j,1.12),outer(j+1,1.12),.066);
    beam(steel,outer(j,-.05),outer(j+1,-.05),.14);
    if(!coarse)beam(silver,outer(j,0),outer(j,1.09),.036);
  }
  put(steel,...polar(a,35.06,y-.23),6.94,.39,5.33,a);
 }
 // This landscaped separator is interpretive. The gap remains open on
 // both ends and the approach is centred between the mapped carriageways.
 const rail=mat('Enamel','#223f50',.39,.44);
 const gold=mat('Brass highlights','#b48b4b',.55,.24);
 const paver=mat('Flamed sandstone','#ad9c89',.92,0);
 const pale=mat('Limestone trim','#d0c5b1',.89,0);
 const kerb=mat('Painted blue kerb','#316493',.83,0);
 const hedge=mat('Hedge','#4e652a',.95,0);
 const low=mat('Copperleaf','#815533',.97,0);
 const step=1.12;
 const slab=(m,x,y,z,w,h,d,yaw=0)=>put(m,x,y,z,w,h,d,yaw,box,dressing);
 for(let j=0;j<57;j++){
  const z=24.7+step*j;
  slab((j+2)%5?paver:stone,-.03,.033,z,3.56,.064,step-.014);
  for(const k of [-1,1]){
   slab(pale,k*1.91,.038,z,.295,.068,step-.008);
   slab(j%2?kerb:pale,k*4.09,.115,z,.32,.23,step-.014);
   slab(rail,k*3.94,.737,z,.042,.98,.05);
   slab(rail,k*3.94,1.21,z,.083,.082,step+.01);
   slab(gold,k*3.94,1.11,z,.054,.046,step+.01);
   slab(rail,k*3.94,.39,z,.06,.045,step+.01);
   // Raised railings with inset diagonal metalwork
   for(const side of [-1,1]){
     const m=new T.Matrix4().makeRotationX(.567*side);
     m.scale(new T.Vector3(.039,.039,1.32));m.setPosition(k*3.94,.747,z);
     put(rail,0,0,0,1,1,1,0,box,dressing);
     bins.get(rail.name+' landscape').rows.at(-1).copy(m);
   }
   const h=.52+.10*cos(j*2.51+k*1.1);
   slab(j%8<3?low:hedge,k*3.24,h/2,z,.92,h,1.114);
  }
 }
 // Pavement medallion derived from the visual reference, not a surveyed marking.
 put(bitumen,0,.072,0,39.5,.118,39.5,0,post,dressing);
 band(stone,'Paving border',[[13,.143],[14.08,.143]],dressing);
 band(trim,'Inlaid edging',[[11.4,.143],[11.59,.143]],dressing);
 for(let i=0;i<5;i++){
  const a=tau*i/5,outline=new T.Shape();
  outline.moveTo(0,0);outline.bezierCurveTo(9,0,12,6,4,8);
  outline.bezierCurveTo(9,4,6,3,3,4);outline.quadraticCurveTo(0,4,0,0);
  const g=new T.ShapeGeometry(outline,12);g.rotateX(-PI/2);g.rotateY(a);g.translate(0,.15,0);
  attach(new T.Mesh(g,stone),'Inlay',dressing,false);
 }
 for(const [name,{geo,m,rows,meta}] of bins){
   const mesh=new T.InstancedMesh(geo,m,rows.length);
   rows.forEach((mat,i)=>mesh.setMatrixAt(i,mat));attach(mesh,name,meta,m!==tape&&m!==glass);
 }
 // A continuous cylindrical inscription rather than an unrelated sign floating over the road.
 if(withSign&&typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1536;c.height=216;
  const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffbe9';
  g.font='182px Georgia,serif';g.shadowColor='#00100e';g.shadowBlur=8;g.shadowOffsetY=6;
  g.fillText('biswa bangla gate',768,98,1500);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false});
  for(let j=0;j<4;j++){
    const geo=new T.CylinderGeometry(33.13,33.13,3.21,32,1,true,-.346,.692);
    geo.rotateY(j*PI/2);geo.translate(0,y+2.06,0);attach(new T.Mesh(geo,m),'Gallery lettering',design,false);
  }
 }
 function light(strength){
  steel.emissiveIntensity=strength*.92;silver.emissiveIntensity=strength*.33;
  trim.emissiveIntensity=strength*.7;tape.emissiveIntensity=3.6*strength;
  glass.emissiveIntensity=strength*.42;inside.emissiveIntensity=strength*.74;
  root.children.filter(c=>c.name.startsWith('Catenary')).forEach(c=>c.material.emissiveIntensity=1.28*strength);
 }
 function illustrations(enabled){
   for(const c of root.children)if(c.userData.confidence==='filler')c.visible=enabled;
 }
 return {root,light,illustrations};
}
