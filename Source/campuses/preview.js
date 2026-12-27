import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {drawCampus} from '../src/campusWalk.js';
const list=CAMPUS_SELECTION;
const get=s=>document.querySelector(s);
try{
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 document.body.prepend(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.18,620);
 const orbit=new OrbitControls(camera,renderer.domElement);
 orbit.enablePan=false;orbit.maxPolarAngle=1.55;orbit.maxDistance=160;orbit.minDistance=12;
 const sky=new T.HemisphereLight('#eef7ff','#e3c8a4',1.52);
 const sun=new T.DirectionalLight('#ffe3b8',2.07);
 sun.position.set(-44,60,62);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{top:55,bottom:-55,left:-75,right:75,far:240});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.028;sun.shadow.bias=-.00016;
 scene.add(sky,sun);
 const ground=new T.Mesh(new T.PlaneGeometry(580,580),new T.MeshStandardMaterial({color:'#c3bbaa'}));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 const names={nts:['The Newtown School','Newtown School'],dps:['DPS Newtown','DPS'],aliah:['Aliah University','Aliah']};
 let current,root,resources=[],night=false;
 function draw(){renderer.render(scene,camera)}
 function resize(){
  const aspect=innerWidth/innerHeight;camera.aspect=aspect;
  camera.fov=aspect<.8?68:48;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  draw();
 }
 function light(){
  get('#night').setAttribute('aria-pressed',String(night));
  document.body.classList.toggle('dark',night);
  scene.background=new T.Color(night?'#192c47':'#afcee1');
  scene.fog=new T.Fog(scene.background,156,355);
  scene.userData.lightLevel=night?1:0;
  sun.intensity=night?.23:2.07;sky.intensity=night?.37:1.52;
  sky.color.set(night?'#87afe7':'#eef7ff');draw();
 }
 function reset(){
  const m=current.model,h=m.height,r=(m.key==='aliah'?72:m.key==='dps'?41:51)*(camera.aspect<.8?Math.min(2.1,.81/camera.aspect):1);
  orbit.target.set(0,h*.46,0);
  camera.position.set(r*-.27,h*.38,r);
  orbit.update();draw();
 }
 function choose(b){
  if(root){scene.remove(root);root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});resources.forEach(r=>r.dispose());resources=[]}
  current=b;root=new T.Group();scene.add(root);
  const m=b.model;
  // Local +Z faces the camera in review space, original housing shell behind it.
  const group=drawCampus(root,resources,b,scene);
  group.position.set(0,0,0);group.rotation.y=0;
  const c=Math.cos(m.yaw),s=Math.sin(m.yaw);
  function shape(flat,path){
   for(let i=0;i<flat.length;i+=2){
    const u=b.x+flat[i]/2-m.x,v=b.z+flat[i+1]/2-m.z;
    path[i?'lineTo':'moveTo'](c*u-s*v,-s*u-c*v);
   }
   path.closePath();return path;
  }
  const floor=shape(b.poly,new T.Shape());
  for(const hole of b.holes||[])floor.holes.push(shape(hole,new T.Path()));
  const geo=new T.ExtrudeGeometry(floor,{depth:m.height,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  const mat=new T.MeshStandardMaterial({color:'#dbd6c9'});
  resources.push(mat,geo);
  const shell=new T.Mesh(geo,mat);shell.castShadow=shell.receiveShadow=true;
  shell.userData={source:m.footprint,confidence:'real-mapped',source_date:b.source_date,heightConfidence:b.heightConfidence};
  root.add(shell);
  get('h1').textContent=names[m.key][0];
  for(const btn of document.querySelectorAll('nav button'))btn.setAttribute('aria-pressed',String(btn.id===m.key));
  reset();
 }
 for(const b of [...list].reverse()){
  const btn=document.createElement('button');btn.textContent=names[b.model.key][1];btn.id=b.model.key;
  btn.onclick=()=>choose(b);get('nav').append(btn);
 }
 get('#night').onclick=()=>{night=!night;light()};get('#reset').onclick=reset;
 resize();choose(list.find(b=>b.model.key==='nts'));light();
 orbit.addEventListener('change',draw);window.addEventListener('resize',()=>{resize();reset()});
 get('#notice').hidden=true;
}catch(e){get('#notice').textContent='Could not display the model. Check WebGL support.';throw e}
