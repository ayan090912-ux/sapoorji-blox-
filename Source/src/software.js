import * as THREE from 'three';
// Lightweight CPU polygon renderer for browsers where WebGL2 is disabled.
// Uses the same scene coordinates, objects, camera and animation state as WebGL.
const boxVerts=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
const boxFaces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
function shape(type){
 if(type==='BoxGeometry')return [boxVerts,boxFaces];
 if(type==='PlaneGeometry')return [[[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]],[[0,1,2,3]]];
 if(['CircleGeometry','TorusGeometry'].includes(type))return [[...Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6)*.5,Math.sin(i*Math.PI/6)*.5,0])],[Array.from({length:12},(_,i)=>i)]];
 let n=8,verts=[],faces=[];
 if(type==='CylinderGeometry'||type==='ConeGeometry'){for(let j=0;j<2;j++)for(let i=0;i<n;i++){let a=i*2*Math.PI/n,r=(type==='ConeGeometry'&&j===1)?0:.5;verts.push([Math.cos(a)*r,j-.5,Math.sin(a)*r])}for(let i=0;i<n;i++)faces.push(type==='ConeGeometry'?[i,i+n,(i+1)%n]:[i,i+n,(i+1)%n+n,(i+1)%n]);faces.push(Array.from({length:n},(_,i)=>n+(n-i-1)),Array.from({length:n},(_,i)=>i));return [verts,faces];}
 // Rounded models are reserved for nearby character details.
 if(type==='SphereGeometry'||type==='CapsuleGeometry'||type==='smallSphere'||type==='smallCapsule'){
  const small=type.startsWith('small'),cap=type==='CapsuleGeometry'||type==='smallCapsule';
  n=small?6:12;const rings=small?(cap?3:4):(cap?7:8);
  for(let j=0;j<=rings;j++){
   const t=cap?((j<rings/2?j:j-1)/(rings-1)-.5)*Math.PI:(j/rings-.5)*Math.PI;
   const r=Math.cos(t)*.5, y=Math.sin(t)*.5+(cap?(j<rings/2?-.5:.5):0);
   for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;
    verts.push([Math.cos(a)*r,y,Math.sin(a)*r]);
    if(j){let a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;faces.push([a,a+n,b+n,b])}
   }
  }
  return [verts,faces];
 }
 if(type==='IcosahedronGeometry'){
  const r=.4472;verts.push([0,.5,0],[0,-.5,0]);
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
   const a=(i+.5*j)*Math.PI*.4;
   verts.push([Math.cos(a)*r,j?-.2236:.2236,Math.sin(a)*r]);
  }
  for(let i=0;i<5;i++){
   const a=2+i,b=2+(i+1)%5;
   faces.push([0,b,a],[a,b,a+5],[a+5,b,b+5],[1,a+5,b+5]);
  }
  return [verts,faces];
 }
 const height=.5;verts.push([0,height,0],[0,-height,0]);for(let i=0;i<n;i++){let a=i*2*Math.PI/n;verts.push([Math.cos(a)*.5,0,Math.sin(a)*.5])}for(let i=0;i<n;i++){let j=2+i,k=2+(i+1)%n;faces.push([0,k,j],[1,j,k]);}return [verts,faces];
}
const cache=new Map(),tmp=new THREE.Matrix4(),p=new THREE.Vector3(),norm=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),sz=new THREE.Vector3(),center=new THREE.Vector3();
const sun=new THREE.Vector3(-.5,.85,.35).normalize();
function modelShape(type){if(!cache.has(type))cache.set(type,shape(type));return cache.get(type)}
function primitive(geo,matrix,material,staticObject=false,night=0,lod=false){
 const [local,faces]=modelShape(lod&&geo.type==='SphereGeometry'?'smallSphere':lod&&geo.type==='CapsuleGeometry'?'smallCapsule':geo.type);let verts=local.map(q=>new THREE.Vector3(...q).applyMatrix4(matrix));center.setFromMatrixPosition(matrix);sz.setFromMatrixScale(matrix);
 const color=material?.color||new THREE.Color('#e1e6d3');const rgb=[Math.round(255*THREE.MathUtils.clamp((color.r<=.0031308?12.92*color.r:1.055*Math.pow(color.r,1/2.4)-.055),0,1)),Math.round(255*THREE.MathUtils.clamp((color.g<=.0031308?12.92*color.g:1.055*Math.pow(color.g,1/2.4)-.055),0,1)),Math.round(255*THREE.MathUtils.clamp((color.b<=.0031308?12.92*color.b:1.055*Math.pow(color.b,1/2.4)-.055),0,1))];
 const ground=staticObject&&center.y<.23&&sz.y<.7;
 const glass=material.emissiveIntensity>.48&&material.emissive?.getHex()>0;
 const foliage=staticObject&&geo.type==='IcosahedronGeometry'&&center.y>.38&&center.y<24&&sz.x>.8;
 const warmth=.5+.5*Math.sin(center.x*27+center.y*7+center.z*3);
 const golden=night>0&&night<.8;
 const flat=ground&&geo.type==='BoxGeometry';
 let polys=[];for(const indices of flat?[faces[4]]:faces){const vs=indices.map(i=>verts[i]);u.subVectors(vs[1],vs[0]);v.subVectors(vs[2],vs[0]);norm.crossVectors(u,v).normalize();if(!norm.lengthSq())continue;let c=new THREE.Vector3();for(const q of vs)c.add(q);c.multiplyScalar(1/vs.length);const k=staticObject?.63+.37*Math.max(0,norm.dot(sun)):.82+.18*Math.max(0,norm.dot(sun));
  const lighting=night>.8?staticObject?[.33,.41,.61]:[.58,.65,.77]:golden?[1.06,.858,.72]:[1,.995,.958];
  const rgbLit=glass?[255,Math.round(183+warmth*56),Math.round(103+warmth*83)]:rgb.map((channel,i)=>Math.round(channel*k*lighting[i]));
  polys.push({vs,n:norm.clone(),c,fill:'rgb('+rgbLit.join(',')+')',rgb:rgbLit});}
 return {polys,foliage,pane:material.userData?.glazing,wall:staticObject&&sz.y>9&&sz.x>14&&sz.z>7,trim:staticObject&&sz.y>8,c:center.clone(),small:Math.max(sz.x,sz.y,sz.z)<2.2,ground,glass,alpha:material.opacity??1,layer:center.y,radius:sz.length()*.72};
}
export class SoftwareRenderer{
 constructor(canvas){this.domElement=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.pixelRatio=1;this.shadowMap={enabled:false};this.outputColorSpace='';this.toneMappingExposure=1;this.static=null;this.last=0;this.throttle=0;this.W=1;this.H=1;}
 setPixelRatio(n){this.pixelRatio=Math.min(n,1.35)}
 setSize(w,h){this.W=w;this.H=h;this.domElement.width=Math.floor(w*this.pixelRatio);this.domElement.height=Math.floor(h*this.pixelRatio);this.domElement.style.width=w+'px';this.domElement.style.height=h+'px';}
 render(scene,camera){const now=performance.now();if(now-this.last<(scene.userData.rest?380:43))return;this.last=now;const ctx=this.ctx,W=this.W,H=this.H,night=scene.userData.lightLevel||0;
 const left=W/2-(camera.view?.enabled?camera.view.offsetX:0),top=H/2-(camera.view?.enabled?camera.view.offsetY:0);ctx.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);ctx.fillStyle='#91b9ce';ctx.fillRect(0,0,W,H);const bg=scene.background?.getStyle()||'#a5c6d7';camera.updateMatrixWorld(true);const pitchSin=camera.matrixWorldInverse.elements[6];const skyY=THREE.MathUtils.clamp(.5-.5*pitchSin/(Math.sqrt(1-pitchSin*pitchSin)*Math.tan(camera.fov*Math.PI/360)||.001),.11,.86);const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,night>.8?'#0d1935':night?'#797fa3':'#559acf');grad.addColorStop(skyY,night>.8?'#354d6b':night?'#fcc99d':'#c5d9da');grad.addColorStop(1,night>.8?'#526785':'#c9d6ba');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);const cam=camera.position,mat=camera.matrixWorldInverse.elements,f=H/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)));
 if(!this.grid){
   // Index just once; cap the compatibility renderer's working set while travelling.
   this.grid=new Map();this.long=[];
   for(const child of scene.children)if(child.userData.instances){
    for(const matrix of child.userData.instances){
      const e=matrix.elements;
      if(Math.max(Math.abs(e[0]),Math.abs(e[2]),Math.abs(e[8]),Math.abs(e[10]))>60){this.long.push({child,matrix});continue}
      const id=Math.floor(e[12]/32)+128*Math.floor(e[14]/32);
      if(!this.grid.has(id))this.grid.set(id,[]);
      this.grid.get(id).push({child,matrix});
    }
   }
 }
 if(!this.static||this.night!==night||cam.distanceTo(this.prev)>19){
  this.night=night;this.prev=cam.clone();this.static=[];
  const sectors=[this.long];
  for(let x=Math.floor((cam.x-136)/32);x<=Math.floor((cam.x+136)/32);x++)
   for(let z=Math.floor((cam.z-136)/32);z<=Math.floor((cam.z+136)/32);z++){
    const cell=this.grid.get(x+128*z);if(cell)sectors.push(cell)
   }
  for(const list of sectors)for(const {child,matrix} of list){
   const e=matrix.elements,dx=e[12]-cam.x,dz=e[14]-cam.z;
   if(Math.abs(dx)>108+(Math.abs(e[0])+Math.abs(e[8]))*.55||Math.abs(dz)>108+(Math.abs(e[2])+Math.abs(e[10]))*.55)continue;
   const size=Math.max(Math.abs(e[0]),Math.abs(e[5]),Math.abs(e[10]));
   if(dx*dx+dz*dz>84*84&&size<3.2)continue;
   if(dx*dx+dz*dz>47*47&&size<2.48&&e[13]<3)continue;
   if(dx*dx+dz*dz>52*52&&Math.max(Math.abs(e[0]),Math.abs(e[5]),Math.abs(e[10]))<1.32)continue;
   if(size<.42&&dx*dx+dz*dz>32**2)continue;
   if(size<1.32&&dx*dx+dz*dz>41**2&&e[13]>12)continue;
   this.static.push(primitive(child.geometry,matrix,child.material,true,night))
  }
 }
 const objects=[];for(const child of scene.children){if(!child.visible||child.isInstancedMesh)continue;if(child.isGroup){
   const viewZ=-(mat[2]*child.position.x+mat[6]*child.position.y+mat[10]*child.position.z+mat[14]);
   const viewX=mat[0]*child.position.x+mat[4]*child.position.y+mat[8]*child.position.z+mat[12];
   if(viewZ< -3||viewZ>65||viewX<-left*viewZ/f-2||viewX>(W-left)*viewZ/f+2)continue;
   child.traverseVisible(o=>{
     if(!o.isMesh)return;
     const size=Math.max(o.scale.x,o.scale.y,o.scale.z);
     if(size*f<viewZ*2.5)return;
     objects.push(primitive(o.geometry,o.matrixWorld,o.material,false,night,viewZ>14||size*f<viewZ*12))
   })}else if(child.isMesh&&!child.material?.map){objects.push(primitive(child.geometry,child.matrixWorld,child.material,child.geometry.type==='CircleGeometry'))}}
 const ground=[],faces=[];
 function view(q){return [mat[0]*q.x+mat[4]*q.y+mat[8]*q.z+mat[12],mat[1]*q.x+mat[5]*q.y+mat[9]*q.z+mat[13],-(mat[2]*q.x+mat[6]*q.y+mat[10]*q.z+mat[14])];}
 function clip(poly){let result=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ai=a[2]>.3,bi=b[2]>.3;if(ai)result.push(a);if(ai!==bi){let t=(.3-a[2])/(b[2]-a[2]);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.3])}}return result}
 const add=o=>{let dist=cam.distanceTo(o.c);if(dist>145&&!o.ground&&o.radius<90)return;if((o.small&&dist>Math.max(34,cam.y+24)&&!o.glass)||o.radius*f<dist*1.35)return;let vc=view(o.c),r=o.radius||1;if(vc[2]+r<.3||Math.abs(vc[0])>(vc[2]+r)*Math.max(left,W-left)/f+r||Math.abs(vc[1])>(vc[2]+r)*Math.max(top,H-top)/f+r)return;
 const haze=o.ground||o.glass?0:Math.min(.93,Math.max(0,(dist-32)/93));for(const face of o.polys){if(!o.ground&&(cam.x-face.c.x)*face.n.x+(cam.y-face.c.y)*face.n.y+(cam.z-face.c.z)*face.n.z<-.02)continue;if(o.ground&&face.n.y<.4)continue;const raw=clip(face.vs.map(view));if(raw.length<3)continue;let polygon=raw.map(q=>[left+q[0]*f/q[2],top-q[1]*f/q[2]]);if(polygon.every(q=>q[0]<-10)||polygon.every(q=>q[0]>W+10)||polygon.every(q=>q[1]<-10)||polygon.every(q=>q[1]>H+10))continue;const depth=raw.reduce((a,q)=>a+q[2],0)/raw.length;const fill=haze?'rgb('+face.rgb.map((v,i)=>Math.round(v+( (night>.8?[53,77,107]:night?[252,201,157]:[197,217,218])[i]-v)*haze)).join(',')+')':face.fill;
 // A wall can span fifteen storeys. Sort its far edge before attached windows
 // rather than painting the entire wall over the upper storeys.
 const sortDepth=o.wall?Math.max(...raw.map(v=>v[2]))+1:o.trim?Math.max(...raw.map(v=>v[2])):depth;
 const entry={polygon,depth:sortDepth,fill,alpha:o.alpha,layer:o.layer,leaf:o.foliage&&dist<32,glass:o.glass,pane:o.pane&&dist<57&&Math.abs(face.n.y)<.5};(o.ground?ground:faces).push(entry)}};
 this.static.forEach(add);objects.forEach(add);
 for(const c of scene.userData.pavers||[]){
   const dist=Math.hypot(c.x-cam.x,c.z-cam.z);
   if(dist>95)continue;
   for(const t of c.tiles){
    if(t.fine&&dist>(cam.y<30?62:86))continue;
    const q=t.vs[0];
    const zView=-(mat[2]*q.x+mat[6]*q.y+mat[10]*q.z+mat[14]);
    if(zView< -1||Math.abs(mat[0]*q.x+mat[4]*q.y+mat[8]*q.z+mat[12])>Math.max(left,W-left)*zView/f+3)continue;
    const raw=clip(t.vs.map(view));if(raw.length<3)continue;
    const polygon=raw.map(v=>[left+v[0]*f/v[2],top-v[1]*f/v[2]]);
    if(polygon.every(v=>v[0]<0)||polygon.every(v=>v[0]>W)||polygon.every(v=>v[1]<0)||polygon.every(v=>v[1]>H))continue;
    if(t.night!==night){t.night=night;t.fill='rgb('+[1,3,5].map((j,i)=>Math.round(parseInt(t.paint.slice(j,j+2),16)*(night>.8?[.36,.44,.67]:night?[1,.84,.77]:[1,1,1])[i])).join(',')+')'}
    ground.push({polygon,depth:raw[0][2],fill:t.fill,alpha:1,layer:t.y})
   }
 }
 const lettering=scene.userData.lettering;
 if(lettering)for(const q of lettering.signs){
   const dx=cam.x-q.x,dz=cam.z-q.z;
   if(dx*dx+dz*dz>89**2||dz*q.c-dx*q.s<.05)continue;
   const pts=q.vs.map(view);if(pts.some(p=>p[2]<.32))continue;
   const polygon=pts.map(([x,y,d])=>[left+x*f/d,top-y*f/d]);
   if(polygon.every(v=>v[0]<0)||polygon.every(v=>v[0]>W)||polygon.every(v=>v[1]<0)||polygon.every(v=>v[1]>H))continue;
   faces.push({polygon,depth:Math.min(...pts.map(q=>q[2]))-.29,alpha:1,sign:q.rect});
 }
 ground.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);faces.sort((a,b)=>b.depth-a.depth);
 const draw=q=>{ctx.globalAlpha=q.alpha;const points=q.polygon;
 if(q.sign){
  const [a,b,c,d]=points;
  // Map the two triangles separately so numerals don't shear off at oblique angles.
  for(const [o,x,y,flip] of [[a,d,b,0],[c,b,d,1]]){
    ctx.save();ctx.transform(x[0]-o[0],x[1]-o[1],y[0]-o[0],y[1]-o[1],o[0],o[1]);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1.002,0);ctx.lineTo(0,1.002);ctx.closePath();ctx.clip();
    if(flip)ctx.transform(-1,0,0,-1,1,1);
    ctx.imageSmoothingQuality='high';ctx.drawImage(lettering.atlas,...q.sign,0,0,1,1);ctx.restore();
  }
  return;
 }
 ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=q.fill;ctx.fill();if(q.depth<33||q.layer<.3){ctx.strokeStyle=q.fill;ctx.lineWidth=.4;ctx.stroke()}
 if(q.pane&&points.length===4){
   const [a,b,c,d]=points;
   const height=Math.abs(c[1]-a[1]);if(height>6){
    ctx.save();ctx.clip();
    const lo=Math.min(a[1],b[1],c[1],d[1]),hi=Math.max(a[1],b[1],c[1],d[1]);
    const sky=ctx.createLinearGradient(0,lo,0,hi);
    sky.addColorStop(0,'#1b262c73');sky.addColorStop(.27,q.glass?'#fff6cc4c':'#c7e2f438');sky.addColorStop(1,q.glass?'#91422463':'#0c161c6e');
    ctx.fillStyle=sky;ctx.fillRect(Math.min(a[0],b[0],c[0],d[0]),lo,Math.max(a[0],b[0],c[0],d[0])-Math.min(a[0],b[0],c[0],d[0]),hi-lo);
    const hori=Math.abs(a[0]-b[0])>Math.abs(a[0]-d[0]);
    const end=hori?b:d,start=hori?d:b;
    ctx.lineWidth=Math.max(.77,height*.03);ctx.strokeStyle='#192328be';
    ctx.beginPath();
    const n=Math.abs(a[0]-end[0])>height*1.65?4:2;
    for(let i=1;i<n;i++){const u=i/n;ctx.moveTo(a[0]*(1-u)+end[0]*u,a[1]*(1-u)+end[1]*u);ctx.lineTo(start[0]*(1-u)+c[0]*u,start[1]*(1-u)+c[1]*u)}
    ctx.stroke();ctx.restore();
   }
 }
 if(q.leaf&&points.length===3){
   const [a,b,c]=points;
   const size=Math.min(8,Math.abs((a[0]-b[0])*(b[1]-c[1])-(b[0]-c[0])*(a[1]-b[1]))**.5*.12);
   if(size>1.25){
    ctx.beginPath();
    for(let k=1;k<8;k++){
     const t=k*.125,r=size*(.56+((k*5)%7)*.17);
     const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
     ctx.moveTo(x+r,y);ctx.ellipse(x,y,r*1.29,r*.74,k,0,6.29);
    }
    ctx.fill();
   }
 }
 };
 ground.forEach(draw);ctx.globalAlpha=1;
 // A continuous horizon and depth fog on very long lanes.
 if(Math.abs(mat[6])<.75){
  const h=top-f*mat[6]/Math.sqrt(1-mat[6]**2);
  const fog=ctx.createLinearGradient(0,h-1,0,h+cam.y*f/49);
  const c=night>.8?'#354d6b':night?'#fcc99d':'#c5d9da';
  fog.addColorStop(0,c);fog.addColorStop(.26,c+'fc');fog.addColorStop(1,c+'00');
  ctx.fillStyle=fog;ctx.fillRect(0,h-1,W,cam.y*f/49+1);
 }

 const halo=(x,y,w,h,alpha)=>{
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(255,199,92,'+alpha+')');g.addColorStop(.45,'rgba(255,169,47,'+alpha*.44+')');g.addColorStop(1,'rgba(255,190,67,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 };
 // Foliage contact and canopy shadows, also when a GPU is unavailable.
 for(const p of scene.userData.trunks||[]){
   if((p.x-cam.x)**2+(p.z-cam.z)**2>56**2)continue;
   const [cx,cy,d]=view({x:p.x+(night>.8?.38:night?2.12:1.26)*p.s,y:.178,z:p.z-Math.sign(p.z-342)*1.37*p.s});if(d<2)continue;
   const x=left+cx*f/d,y=top-cy*f/d,r=3.7*p.s*f/d;
   if(x<-r||x>W+r||y<-r||y>H+r)continue;
   ctx.save();ctx.translate(x,y);ctx.scale(r,r*Math.min(1,cam.y/d));
   const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#102b29b0');g.addColorStop(.63,'#13242561');g.addColorStop(1,'#1a292900');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 // Directional cast from nearby posts and slatted seats.
 if(night<.8)for(const q of scene.userData.streetFurniture||[]){
   if((q.x-cam.x)**2+(q.z-cam.z)**2>42**2)continue;
   const project=(a,b)=>{const [x,y,d]=view({x:a,y:.165,z:b});return d<.5?null:[left+x*f/d,top-y*f/d,d]};
   const p=project(q.x,q.z),end=project(q.x+q.h*(night?1.8:.83),q.z-q.h*.72);
   if(!p||!end)continue;
   ctx.strokeStyle=night?'#351f2c4e':'#17232642';ctx.fillStyle=ctx.strokeStyle;
   ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(end[0],end[1]);ctx.lineWidth=(q.seat?.71:.145)*f/p[2];ctx.stroke();
   ctx.beginPath();ctx.ellipse(end[0],end[1],(q.seat?1.12:.43)*f/end[2],.24*Math.min(1,cam.y/end[2])*f/end[2],0,0,6.29);ctx.fill();
 }
 for(const obj of scene.children){
   if(!obj.visible||obj.geometry?.type!=='CircleGeometry')continue;
   const [cx,cy,d]=view(obj.position);if(d<.8||d>40)continue;
   const x=left+cx*f/d,y=top-cy*f/d,r=1.37*f/d;
   ctx.save();ctx.translate(x,y);ctx.scale(r,r*Math.max(.11,Math.min(1,cam.y/d)));
   const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#182027a3');g.addColorStop(.49,'#18202761');g.addColorStop(1,'#18202700');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 const lights=[];
 if(night)for(const lamp of scene.userData.lanterns){
   if((lamp.x-cam.x)**2+(lamp.z-cam.z)**2>82**2)continue;
   const [x,y,d]=view(lamp);if(d<1)continue;
   const sx=left+f*x/d,sy=top-f*y/d;if(sx<-120||sx>W+120)continue;
   lights.push([sx,sy,d]);const [gx,gy,gz]=view({x:lamp.x,y:.19,z:lamp.z});
   if(gz>.4)halo(left+gx*f/gz,top-gy*f/gz,4.8*f/gz,Math.max(.45,4.8*cam.y/gz)*f/gz,.46*night);
 }
 faces.forEach(draw);ctx.globalAlpha=1;
 for(const [x,y,d] of lights){
   // Do not paint glows through the avatar, trees or buildings.
   if(faces.some(q=>q.depth<d-.65&&q.polygon.some(v=>v[0]<x)&&q.polygon.some(v=>v[0]>x)&&q.polygon.some(v=>v[1]<y)&&q.polygon.some(v=>v[1]>y)))continue;
   const radius=1.28*f/d;halo(x,y,radius,radius,.57*night);
   halo(x,y,.35*radius,.35*radius,.65*night);
 }
 const shade=ctx.createRadialGradient(W*.5,H*.48,H*.22,W*.5,H*.5,Math.hypot(W,H)*.53);
 shade.addColorStop(0,'#030e1800');shade.addColorStop(.7,'#030e180c');shade.addColorStop(1,'#030e183b');
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 }
}
