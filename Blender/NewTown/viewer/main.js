import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const el=id=>document.getElementById(id), canvas=el('scene'),clamp=T.MathUtils.clamp;
const plan=JSON.parse(el('tile').textContent),features=plan.features,blocks=features.filter(f=>f.tags.building);
const D=Math.PI/180,touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const viewer=async()=>{
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(47,1,.15,3000);
 let model,night=false,trace=false,filler=true,walk=false,dirty=true;
 let x=113,y=55,yaw=.84,pitch=.14,az=-1.74,tilt=.54,zoom=1,px=0,py=0;
 const pad=el('walkpad'),keys={},pointers=new Map(),ctx=el('map').getContext('2d');
 const hemi=new T.HemisphereLight(0xfffaff,0xccbaa7,1.78);
 const sun=new T.DirectionalLight(0xffe9c5,2.52);
 sun.position.set(-70,230,45);sun.target.position.set(150,0,-100);sun.castShadow=true;
 sun.shadow.mapSize.setScalar(touch?1024:2048);sun.shadow.normalBias=.045;sun.shadow.bias=-.00016;
 Object.assign(sun.shadow.camera,{left:-173,right:173,top:173,bottom:-173,near:25,far:670});
 sun.shadow.camera.updateProjectionMatrix();scene.add(hemi,sun,sun.target);
 const ground=new T.Mesh(new T.PlaneGeometry(2600,2600),new T.MeshStandardMaterial({color:0xc3cac2}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-3.1;ground.receiveShadow=true;scene.add(ground);
 const sky=new T.Mesh(new T.SphereGeometry(1600,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},base:{value:new T.Color()}},
 vertexShader:'varying vec3 pos; void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 pos;uniform vec3 base,top;void main(){gl_FragColor=vec4(mix(base,top,smoothstep(-.02,.63,normalize(pos).y)),1.);\n#include <colorspace_fragment>\n}'
 }));scene.add(sky);
 const materials={},tints={'real-mapped':0x38c1a7,'photo-estimated':0xf9ae59,'filler':0xb99ae8,'real-surveyed':0x6abffc};
 for(let key in tints)materials[key]=new T.MeshLambertMaterial({color:tints[key],side:T.DoubleSide});
 const raw=atob(el('asset').textContent.trim()),bytes=new Uint8Array(raw.length);el('asset').remove();
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');model=gltf.scene;scene.add(model);
 const parts=[],nodes=[];
 function index(obj,conf){
  if(obj.userData.confidence){conf=obj.userData.confidence;nodes.push(obj)}
  if(obj.isMesh){obj.receiveShadow=obj.castShadow=true;parts.push([obj,conf,obj.material]);}
  for(let c of obj.children)index(c,conf)
 }
 index(model);if(nodes.length===0||parts.some(p=>!p[1]))throw Error('Missing provenance');
 // Batch linked vegetation by shared geometry. Far foliage drops the tiny two-sided leaf cards.
 const groups=new Map(),forest=[];
 for(const [o,,m] of parts){
  let a=o;while(a&&!a.userData.confidence)a=a.parent;
  if(!a?.name.startsWith('Canopy'))continue;
  o.visible=false;
  if(!groups.has(o.geometry))groups.set(o.geometry,[]);
  groups.get(o.geometry).push([o,m]);
 }
 model.updateMatrixWorld(true);
 for(const [geo,items] of groups){
  const leaf=items[0][1].name.startsWith('Foliage');
  const lite=leaf?geo.clone():geo;
  if(leaf){
   const a=geo.attributes.position,ndx=geo.index,idx=[],u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3();
   for(let k=0;k<ndx.count;k+=3){
    let i=ndx.getX(k),j=ndx.getX(k+1),l=ndx.getX(k+2);
    u.fromBufferAttribute(a,i);v.fromBufferAttribute(a,j);w.fromBufferAttribute(a,l);
    if(Math.max(u.distanceToSquared(v),v.distanceToSquared(w),u.distanceToSquared(w))>.25)idx.push(i,j,l);
   }
   if(idx.length)lite.setIndex(idx)
  }
  const inst=new T.InstancedMesh(geo,items[0][1],items.length);
  inst.userData=items[0][0].parent.userData;inst.castShadow=inst.receiveShadow=true;
  items.forEach(([o],i)=>inst.setMatrixAt(i,o.matrixWorld));
  inst.computeBoundingSphere();scene.add(inst);forest.push([inst,geo,lite,items[0][1]]);
 }
 function refresh(){
  for(const [obj,full,low,mat] of forest){
   obj.geometry=walk&&!touch?full:low;
   obj.material=trace?materials.filler:mat;
   obj.visible=filler;
  }
  for(let n of nodes)n.visible=n.userData.confidence!=='filler'||filler;
  for(let [mesh,c,mat] of parts){
   mesh.material=trace?materials[c]:mat;
   if(/Solar glass [125]/.test(mat.name))mat.emissive.setHex(night?0xc58745:0);
  }
  sun.intensity=night?.39:2.5;sun.color.set(night?0xadccff:0xffe9cb);
  hemi.intensity=night?.61:1.76;hemi.color.set(night?0x899bc1:0xffffff);
  sky.material.uniforms.top.value.set(night?0x0a1129:0x709ac7);sky.material.uniforms.base.value.set(night?0x304357:0xdde7ea);
  scene.fog=new T.FogExp2(night?0x142b43:0xd9e3e5,walk?.0022:.00028);
  renderer.shadowMap.needsUpdate=true;dirty=true;
  for(let [k,v] of Object.entries({air:!walk,walk,filler,time:night,trace}))el(k).setAttribute('aria-pressed',String(v));
  el('key').hidden=!trace;el('fkey').hidden=!filler;
  pad.hidden=!walk||!touch;el('map').hidden=!pad.hidden;
  el('hint').textContent=walk?(touch?'Drag to look':'WASD to move · Drag to look'):(touch?'Drag to orbit · Pinch to zoom':'Drag to orbit · Scroll to zoom');
 }
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.25:1.65));renderer.setSize(innerWidth,innerHeight,false);
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true;
 }
 addEventListener('resize',resize);resize();
 function inside(x,y,p){
  let hit=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   let [a,b]=p[i],[c,d]=p[j];
   if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
  }return hit;
 }
 function ok(a,b){return a>1&&a<249&&b>1&&b<249&&!blocks.some(f=>inside(a,b,f.p))}
 function groundAt(u,v){
  const r=Math.hypot(u-137,v-31),a=(Math.atan2(v-31,u-137)/D+360)%360;
  if(a>=68&&a<=279&&r>=11&&r<24.6)return .32+.3*Math.floor((r-11)/1.93);
  if(a>=56&&a<=295&&r<=11)return .37;
  if(filler&&(u>=45&&v<=178||u>=45&&u<=118||v>=230&&u<120))return .08;
  if(u>100&&v<=164)return .08;
  const j=Math.floor(v/25),i=Math.floor(u/25),p=u/25-i,q=v/25-j,h=plan.DSM25;
  return (h[j][i]*(1-p)+h[j][i+1]*p)*(1-q)+(h[j+1][i]*(1-p)+h[j+1][i+1]*p)*q-2.3
 }
 function draw(){
  if(walk){
   cam.fov=68;const eye=groundAt(x,y)+1.71;cam.position.set(x,eye,-y);cam.lookAt(x+Math.cos(yaw),eye+Math.tan(pitch),-y-Math.sin(yaw));
  }else{
   const r=305*zoom*Math.max(1,1.24/cam.aspect);
   cam.fov=45;cam.position.set(155+r*Math.cos(tilt)*Math.sin(az),8+r*Math.sin(tilt),-83-r*Math.cos(tilt)*Math.cos(az));cam.lookAt(155,7,-83);
  }
  sky.position.copy(cam.position);cam.updateProjectionMatrix();
  renderer.render(scene,cam);dirty=false;
  ctx.fillStyle='#a5b995';ctx.fillRect(0,0,260,260);
  ctx.save();ctx.translate(130,130);ctx.scale(walk?1.5:1,-(walk?1.5:1));ctx.translate(walk?-x:-125,walk?-y:-125);
  for(let f of [...features].sort((a,b)=>Number(!!a.tags.building)-Number(!!b.tags.building))){
   const t=f.tags;ctx.beginPath();for(let [u,v] of f.p)ctx.lineTo(u,v);
   if(t.amenity){ctx.fillStyle='#d6ccaf';ctx.fill()}
   if(t.highway){ctx.lineWidth=t.highway==='residential'?6:2.5;ctx.strokeStyle='#faf5e3';ctx.stroke()}
   if(t.building){ctx.fillStyle='#294446';ctx.fill()}
  }
  ctx.translate(x,y);ctx.rotate(yaw);ctx.fillStyle='#ecff67';ctx.strokeStyle='#1a3831';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-6,5);ctx.lineTo(-3,0);ctx.lineTo(-6,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.fillStyle='#1b373a';ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillText('N',130,28);
  canvas.dataset.position=[x.toFixed(2),y.toFixed(2)].join(',');canvas.dataset.parts=String(nodes.filter(n=>n.visible).length)
 }
 const toggle=()=>{el('help').hidden=!el('help').hidden;el('info').setAttribute('aria-pressed',String(!el('help').hidden))};
 el('info').onclick=toggle;
 const mode=w=>{walk=w;px=py=0;el('knob').style.transform='';refresh()};
 el('air').onclick=()=>mode(false);el('walk').onclick=()=>mode(true);
 el('time').onclick=()=>{night=!night;refresh()};el('trace').onclick=()=>{trace=!trace;refresh()};
 el('filler').onclick=()=>{filler=!filler;refresh()};
 addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(e.code==='KeyR'){x=113;y=55;yaw=.84;pitch=.14;az=-1.74;tilt=.54;zoom=1;dirty=true}
  if(e.code==='Escape'&&!el('help').hidden)toggle()
 });
 addEventListener('keyup',e=>keys[e.code]=false);
 addEventListener('blur',()=>{for(let k in keys)keys[k]=false;px=py=0;pointers.clear()});
 canvas.onpointerdown=e=>{if(!el('help').hidden)toggle();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  let [a,b]=pointers.get(e.pointerId),u=e.clientX,v=e.clientY;
  if(!walk&&pointers.size===2){
   const [cx,cy]=[...pointers].find(([id])=>id!==e.pointerId)[1];
   zoom=clamp(zoom*Math.hypot(cx-a,cy-b)/Math.max(8,Math.hypot(cx-u,cy-v)),.39,1.6);
  }else if(walk){yaw-=(u-a)*.005;pitch=clamp(pitch-(v-b)*.005,-1.3,1.4)}
  else{az-=(u-a)*.007;tilt=clamp(tilt+(v-b)*.006,.12,1.568)}
  pointers.set(e.pointerId,[u,v]);dirty=true;
 };
 canvas.onwheel=e=>{if(!walk){zoom=clamp(zoom*Math.exp(e.deltaY*.001),.39,1.6);dirty=true}};
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
 pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;let b=pad.getBoundingClientRect(),a=e.clientX-b.left-55,c=e.clientY-b.top-55,r=Math.max(32,Math.hypot(a,c));px=a/r;py=-c/r;el('knob').style.transform='translate('+32*px+'px,'+(-32*py)+'px)'};
 pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=()=>{px=py=0;el('knob').style.transform=''};
 const down=(a,b)=>keys[a]||keys[b]?1:0;
 let last=performance.now();
 function loop(t){
  const dt=Math.min(.09,(t-last)/1000);last=t;
  if(walk){
   const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+py,r=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+px;
   if(f||r){
    const q=(down('ShiftLeft','ShiftRight')?10:4.8)*dt/Math.max(1,Math.hypot(f,r));
    let u=x+q*(Math.cos(yaw)*f+Math.sin(yaw)*r),v=y+q*(Math.sin(yaw)*f-Math.cos(yaw)*r);
    if(ok(u,y))x=u;if(ok(x,v))y=v;dirty=true
   }
  }
  if(dirty)draw();requestAnimationFrame(loop);
 }
 refresh();draw();el('loading').hidden=true;requestAnimationFrame(loop)
};
viewer().catch(e=>{console.error(e);el('loading').textContent='Could not open the tile. Use a WebGL 2 browser or open the Blender file in results.'});
