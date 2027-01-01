import {CITY_COUNTERS} from './newtown.js';
import {streetTrail,campusTrail} from './campusTrail.js';
import {challenges} from './challenges.js';
import {finish} from './finishes.js';
import {accelerate} from './driving.js';
import {visits} from './visit.js';
import './visit.css';
import {homeBook} from './home.js';
import {nearbyDoor} from './address.js';
import {life,onStreet} from './life.js';
import {wildlife} from './wildlife.js';
import {sanitation,catalogForShop} from './sanitation.js';
import {atmosphere} from './air.js';
import {atlas} from './atlas.js';import {social} from './social.js';
import * as THREE from 'three';
import './style.css';
import {gateView} from './rotary.js';
import {SoftwareRenderer} from './software.js';
import {createWorld,canMove,hitTreeAt} from './world.js';
import {makeAvatar,skinTones} from './avatar.js';
import {readProfile,profileForm,profileExtras} from './profile.js';
import './profile.css';
import './park.css';
import './focus.css';
import './home.css';
import './roblox.css';
import './arena.css';
import './clubs.css';
import './studio.css';
import './outings.css';
import {outings} from './outings.js';
import {studio} from './studio.js';
import {createArenaController} from './arena.js';
import {createClubsController} from './clubs.js';
import {sfx} from './roblox.js';
import {signage} from './signs.js';
import {specOf,isEnclosed,PERSON_MASS,PERSON_RADIUS} from './vehicles.js';
import {testCircleCircle,testCircleOBB,testOBBOBB,resolveImpulse,estimateWallNormal,resolveStaticWall,createImpactFX} from './physics.js';
import {skyline} from './horizon.js';
import {atBuilding,stepHeightAt} from './garden.js';
import {courtView,inAmityTile,amityGroundAt,AMITY_TILE_BOUNDS} from './amityPilot.js';
import {skyAt} from './sky.js';
import {passport} from './passport.js';
import {bounds,spawn,buildings,landmarks,demoResidents,outfitColors} from './layout.js';
const $=id=>document.getElementById(id), game=$('game'); let canvas=$('world');
game.classList.add('not-playing');
let renderer,software=false;
try {renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){software=true;const swap=canvas.cloneNode();canvas.replaceWith(swap);canvas=swap;renderer=new SoftwareRenderer(canvas);}
const coarse=matchMedia('(pointer:coarse)').matches||innerWidth<650;
renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.4:1.8));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=!coarse;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new THREE.Scene();scene.background=new THREE.Color('#86bae8');scene.fog=new THREE.FogExp2('#d8e7f4',0.00105);
if(!software){
 const pmrem=new THREE.PMREMGenerator(renderer);pmrem.compileEquirectangularShader();
 const envTex=finish('lighting');
 // Do not start a nested PMREM render from a GPU texture upload.
 const applyEnv=(tries=0)=>{
  if(!envTex.image?.width){if(tries<100)setTimeout(()=>applyEnv(tries+1),100);else pmrem.dispose();return}
  try{scene.environment=pmrem.fromEquirectangular(envTex).texture;scene.environmentIntensity=.42}
  catch(e){console.warn('Environment lighting unavailable',e)}finally{pmrem.dispose()}
 };
 applyEnv();
}
const hemi=new THREE.HemisphereLight('#e6f3ff','#7d8f66',1.95);scene.add(hemi);
const playerBounce=new THREE.PointLight('#dceaff',0,9.5,1.5);scene.add(playerBounce);
const sun=new THREE.DirectionalLight('#fff2d4',3.1);sun.position.set(-48,75,23);sun.target.position.set(710,0,552);scene.add(sun.target);sun.position.set(662,75,575);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:180});sun.shadow.bias=-.00024;sun.shadow.normalBias=.022;sun.shadow.radius=2.3;scene.add(sun);
const camera=new THREE.PerspectiveCamera(coarse?66:58,innerWidth/innerHeight,.15,coarse?520:920);
scene.userData.software=software;
scene.addEventListener('amityload',()=>{
 renderer.shadowMap.needsUpdate=true;
 canvas.dataset.amity='ready';
});
scene.addEventListener('amityerror',()=>{canvas.dataset.amity='massing'});
const world=createWorld(scene,software,coarse);
const paintSigns=signage(scene,software,world.signs);
const horizon=skyline(scene,software);
world.leaves(spawn);
const cells=scene.children.filter(q=>q.userData.cell);
let lastCell={x:-600,z:-700};
function cull(p){
 if((p.x-lastCell.x)**2+(p.z-lastCell.z)**2<36)return;
 lastCell={x:p.x,z:p.z};
 for(const m of cells){
  const {center,radius}=m.boundingSphere;
  m.visible=(center.x-p.x)**2+(center.z-p.z)**2<(radius+(coarse?185:280))**2
 }
}
cull(spawn);
const air=atmosphere(scene,coarse,software);
const activity=life(scene,world,coarse||software);
const fauna=wildlife(scene,world,(x,z)=>canMove(x,z,world.obstacles,.22));
const hygiene=sanitation(scene,world);
const impactFX=createImpactFX(scene,software);
let trauma=0,lastImpactSfx=0,kbX=0,kbZ=0,stumbleT=0,stumbleX=0,stumbleZ=0;
let hitStop=0,accidentAlpha=0,lastSkid=0;
let vehPitch=0,vehPitchVel=0,vehRoll=0,vehRollVel=0,vehWobble=0,vehWobbleVel=0,prevDriveSpeed=0;
const accidentFlash=document.createElement('div');
accidentFlash.id='accidentFlash';
accidentFlash.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 48%,rgba(190,28,18,.52) 100%);';
document.body.append(accidentFlash);
function triggerImpact(cx,cy,cz,nx,nz,speed,kind='metal'){
 if(speed<1.1)return;
 const s=Math.min(2.2,speed/9.5);
 trauma=Math.min(1,Math.max(trauma,Math.min(.92,.14+speed/26)));
 if(kind==='tree'){
  impactFX.leaves(cx,cy+2.1,cz,s);
  impactFX.dust(cx,.35,cz,s*.75);
  if(ride)vehWobbleVel+=(Math.random()>.5?1:-1)*Math.min(2.6,speed*.2);
  if(speed>10.5)hitStop=Math.max(hitStop,Math.min(.095,.036+(speed-10.5)*.005));
  if(speed>8.5)accidentAlpha=Math.max(accidentAlpha,Math.min(.62,(speed-7)/14));
 }else if(kind==='body'){
  // No sparks for human/body interactions — dust puff & muted thump only
  impactFX.dust(cx,.55,cz,s*.58);
 }else{
  // Metal-on-metal: dust always, subtle sparks ONLY on hard high-speed crashes (>9.5 m/s)
  impactFX.dust(cx,.32,cz,s*.72);
  if(speed>9.5){
   impactFX.sparks(cx,cy,cz,nx,nz,Math.min(1.4,(speed-8)/7));
   hitStop=Math.max(hitStop,Math.min(.11,.04+(speed-9.5)*.006));
   accidentAlpha=Math.max(accidentAlpha,Math.min(.75,(speed-8.5)/13));
  }
  if(ride)vehWobbleVel+=(Math.random()>.5?1:-1)*Math.min(3.0,speed*.22);
 }
 if(performance.now()-lastImpactSfx>130){
  lastImpactSfx=performance.now();
  sfx.play(kind==='tree'?'thud':kind==='metal'&&speed>3.5?'crash':'bump');
 }
}
let ride=null,item='',sipStart=0,petUntil=0,bagCount=0;
const snacks={chai:['Masala chai','Sip chai'],lime:['Nimbu pani','Drink nimbu pani'],singara:['Singara','Eat singara'],cake:['Chocolate cake','Eat cake']};
function consume(){
 if(!item||sipStart||ride||isUI())return;
 if(item==='grocery_bag'){
  hygiene.dropLitter(player.root.position.x+(Math.random()-.5)*.7,player.root.position.z+(Math.random()-.5)*.7,3);
  item='';bagCount=0;$('consume').hidden=true;sfx.play('click');
  toast('Dropped grocery bag — cleaning staff will sweep it up!');return;
 }
 sipStart=performance.now();$('consume').hidden=true;
}
$('consume').onclick=consume;
for(const [id,[name,label]] of Object.entries(snacks)){
 const b=document.createElement('button');b.dataset.snack=id;b.append(name);
 const action=document.createElement('span');action.textContent='Take';b.append(action);
 b.onclick=()=>{item=id;sipStart=0;$('consume').textContent=label;$('consume').hidden=false;$('dialog').classList.add('hidden');};
 $('menu').append(b)
}
const headlight=new THREE.SpotLight(0xffefce,0,27,.395,.63,1.48);
headlight.position.set(0,1.02,2.73);headlight.target.position.set(0,0,11);
function headlights(car){
 if(headlight.parent)headlight.parent.remove(headlight,headlight.target);
 if(car&&!software)car.root.add(headlight,headlight.target);
}
const engine={speed:0,angle:0,steer:0,braking:false};
function drive(v){
 ride=v;headlights(isEnclosed(v.ride)?v:null);
 velX=velZ=turnRate=0;sitting=false;jumpY=jumpVelocity=0;
 player.root.position.set(ride.x,0,ride.z);
 engine.angle=player.root.rotation.y=ride.root.rotation.y;yaw=engine.angle+Math.PI;
 engine.speed=engine.steer=0;engine.braking=false;
 pitch=.175;
 vehPitch=vehPitchVel=vehRoll=vehRollVel=vehWobble=vehWobbleVel=prevDriveSpeed=0;
 ride.root.rotation.order='YXZ';
 camera.position.set(ride.x+Math.sin(yaw)*9,3.6,ride.z+Math.cos(yaw)*9);
 $('consume').hidden=true;sfx.play('equip');
}
function dismount(){
 trials?.cancel();
 if(!ride)return;
 ride.root.userData.control?.(0,false);
 const spec=specOf(ride.ride),p=player.root.position;
 ride.x=p.x;ride.z=p.z;ride.root.position.set(ride.x,.11,ride.z);ride.root.rotation.set(0,player.root.rotation.y,0);
 vehPitch=vehPitchVel=vehRoll=vehRollVel=vehWobble=vehWobbleVel=prevDriveSpeed=0;
 for(let a=0;a<Math.PI*2;a+=Math.PI/6){
   const x=ride.x+Math.cos(a)*spec.dismount,z=ride.z+Math.sin(a)*spec.dismount;
   if(canMove(x,z,world.obstacles)){p.x=x;p.z=z;break}
 }
 const marker=landmarks.find(l=>l.name===ride.name);
 if(marker){marker.x=ride.x;marker.z=ride.z}
 headlights(null);air.motor(0,false);ride.root.userData.control?.(0,false);
 $('speed').hidden=true;
 ride=null;velX=velZ=turnRate=0;player.root.visible=true;$('consume').hidden=!item;
}
let joined=false,networkConnected=false,sitting=false,previousMessages=new Set(),hiddenPlayers=new Set();
const profile=readProfile();
const player=makeAvatar(scene,profile.color,skinTones[profile.tone],profile.style);
player.dress(profile.color,profile.style,skinTones[profile.tone],profileExtras(profile));
player.root.position.set(spawn.x,0,spawn.z);player.root.rotation.y=Math.PI-.18;
// Minimal translucent glass ring beneath the character during customization.
const stageRingGroup=new THREE.Group();stageRingGroup.position.set(spawn.x,.18,spawn.z);
const ringOuter=new THREE.Mesh(new THREE.RingGeometry(1.0,1.06,64),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.48,side:THREE.DoubleSide,depthWrite:false}));
ringOuter.rotation.x=-Math.PI/2;
const ringInner=new THREE.Mesh(new THREE.RingGeometry(.0,1.0,64),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.08,side:THREE.DoubleSide,depthWrite:false}));
ringInner.rotation.x=-Math.PI/2;
stageRingGroup.add(ringOuter,ringInner);scene.add(stageRingGroup);
const wardrobe=!software?studio(player,spawn,fauna):null;
let stageMood='day';
let stageYaw=Math.PI-.18,stageSpinVel=0,stageBounce=0,stageBounceVel=0,stageClose=false,stageDrag=null,stageLastX=0,stageWaveUntil=0;

const residents=demoResidents.map((r,i)=>{const avatar=makeAvatar(scene,r.color,i===0?'#b67e62':i===1?'#e3b696':'#9d664b',[1,2,0][i]);avatar.root.position.set(r.x,0,r.z);avatar.root.rotation.y=r.angle;avatar.setLabel(r.name.replace(' · demo',''),r.color);return {...r,avatar}});
const remotes=new Map();
let yaw=Math.PI,pitch=.157,camDistance=5.4,jumpVelocity=0,jumpY=0,waveUntil=0,move=false,time=0,walking=false,near=null,camGroundY=.06;
const keyboard=new Set(),joystick={x:0,y:0,pointer:null};
let camPointer=null,lastPointer={x:0,y:0};
const activeTouches=new Map();let pinchStart=0,pinchDist=0;
const camPos=new THREE.Vector3(),look=new THREE.Vector3(),desired=new THREE.Vector3();
camera.position.set(spawn.x,7,spawn.z+13);camera.lookAt(spawn.x,1.8,spawn.z-6);
let book,visit,arena,clubs,trials;
const isUI=()=>$('gameList').open||$('gardenGame').open||$('trialResult').open||arena?.active||!$('arenaLogin').hidden||!$('clubLobby').hidden||!$('unoModal').hidden||!$('ludoModal').hidden||!$('hsModal').hidden||visit?.active||book?.busy||!$('drawer').hidden||!$('chat').classList.contains('hidden')||!$('strangerChat').classList.contains('hidden')||!$('atlas').hidden||!$('people').hidden||!$('settingsPanel').classList.contains('hidden')||!$('dialog').classList.contains('hidden')||document.activeElement?.tagName==='INPUT'||document.activeElement?.tagName==='SELECT';
window.addEventListener('keydown',e=>{if(!joined||isUI()||e.metaKey||e.ctrlKey||e.altKey)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','KeyC','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();keyboard.add(e.code);if(!e.repeat){if(e.code==='Space')jump();if(e.code==='KeyE')interact();if(e.code==='KeyF')wave();if(e.code==='KeyC')consume()}}});
window.addEventListener('keyup',e=>keyboard.delete(e.code));window.addEventListener('blur',()=>{keyboard.clear();joystick.x=joystick.y=0});
canvas.addEventListener('pointerdown',e=>{if(!joined){stageDrag=e.pointerId;stageLastX=e.clientX;stageSpinVel=0;canvas.setPointerCapture(e.pointerId);return}if(game.classList.contains('clean')){game.classList.remove('clean');return}if(isUI())return;if(document.activeElement instanceof HTMLElement)document.activeElement.blur();if(e.pointerType==='touch'){activeTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(activeTouches.size===2){const pts=[...activeTouches.values()];pinchStart=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);pinchDist=camDistance;camPointer=null;return}}if(camPointer!==null)return;camPointer=e.pointerId;lastPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!joined&&e.pointerId===stageDrag){const dx=e.clientX-stageLastX;stageYaw+=dx*.014;stageSpinVel=dx*.008;stageLastX=e.clientX;return}if(activeTouches.has(e.pointerId)){activeTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(activeTouches.size===2&&pinchStart>0){const pts=[...activeTouches.values()];const d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);camDistance=THREE.MathUtils.clamp(pinchDist*(pinchStart/Math.max(20,d)),2.5,20);return}}if(e.pointerId!==camPointer)return;yaw-=(e.clientX-lastPointer.x)*.007;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastPointer.y)*.004,-.53,.92);lastPointer={x:e.clientX,y:e.clientY}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{activeTouches.delete(e.pointerId);if(activeTouches.size<2)pinchStart=0;if(e.pointerId===stageDrag)stageDrag=null;if(e.pointerId===camPointer)camPointer=null;});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(overhead)aerialAlt=THREE.MathUtils.clamp(aerialAlt+e.deltaY*.22,38,520);else camDistance=THREE.MathUtils.clamp(camDistance+e.deltaY*.012,2.5,20)},{passive:false});
const stick=$('joystick'),knob=stick.querySelector('.stick-inner');
function stickMove(e){let r=stick.getBoundingClientRect();let dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),radius=r.width*.30;if(len>radius){dx*=radius/len;dy*=radius/len}joystick.x=dx/radius;joystick.y=dy/radius;knob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';}
stick.addEventListener('pointerdown',e=>{if(!joined)return;e.preventDefault();joystick.pointer=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joystick.pointer)stickMove(e)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(e.pointerId===joystick.pointer){joystick.pointer=null;joystick.x=joystick.y=0;knob.style.transform='translate(-50%,-50%)'}});
const dpadVec={x:0,y:0},heldDirs=new Set();
function syncDpad(){dpadVec.x=(heldDirs.has('right')?1:0)-(heldDirs.has('left')?1:0);dpadVec.y=(heldDirs.has('down')?1:0)-(heldDirs.has('up')?1:0);}
document.querySelectorAll('#dpad .dp-btn').forEach(btn=>{
 const dir=btn.dataset.dir;
 const press=e=>{if(!joined)return;e.preventDefault();heldDirs.add(dir);btn.classList.add('active');syncDpad();};
 const release=()=>{heldDirs.delete(dir);btn.classList.remove('active');syncDpad();};
 btn.addEventListener('pointerdown',press);
 for(const ev of ['pointerup','pointercancel','lostpointercapture','pointerleave'])btn.addEventListener(ev,release);
});
let extraJump=true,shiftLock=false,flatsVisited=0;
// Expanding ring puff for Roblox double jump
const jumpRing=new THREE.Mesh(new THREE.RingGeometry(.38,.56,28),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
jumpRing.rotation.x=-Math.PI/2;jumpRing.visible=false;scene.add(jumpRing);let jumpRingT=0;
function triggerJumpRing(){jumpRing.position.set(player.root.position.x,jumpY+.25,player.root.position.z);jumpRing.scale.setScalar(.7);jumpRing.visible=true;jumpRingT=1;}
function jump(){if(trials?.mode==="fetch"){trials.toss();return}if(!joined||ride||isUI()||atBuilding(player.root.position.x,player.root.position.z))return;if(jumpY>.04){if(!extraJump)return;extraJump=false;triggerJumpRing();sfx.play('doublejump');}else{extraJump=true;sfx.play('jump');}sitting=false;jumpVelocity=8.2;}
function wave(){if(!joined)return;waveUntil=performance.now()+2200;sfx.play('equip');}
$('jump').onclick=jump;$('wave').onclick=wave;$('interact').onclick=interact;
function getStrangers(){
 const list=residents.map((r,i)=>({id:'res-'+i,name:r.name.replace(' · demo',''),x:r.x,z:r.z,color:r.color,type:'stranger',description:r.dialog}));
 for(const w of activity.walkers)if(w.root.visible)list.push({id:w.strangerId,name:w.strangerName,x:w.root.position.x,z:w.root.position.z,color:'#ff9c5c',type:'stranger',description:'A neighbour strolling through Shukhobrishti.'});
 for(const g of world.guards.active)list.push(g);
 return list;
}
const walk=campusTrail(landmarks,player.root.position,toast);
const streetWalk=streetTrail(landmarks,player.root.position,toast);
let selectedWalk=streetWalk;
$('streetTab').onclick=()=>{selectedWalk=streetWalk;streetWalk.show(drawMap.guideTo,drawMap.locateTo)};
$('campusTab').onclick=()=>{selectedWalk=walk;walk.show(drawMap.guideTo,drawMap.locateTo)};
const discovery=passport(landmarks,player.root.position,toast);
function findNearby(){let candidates=world.points.map(p=>({...p,d:Math.hypot(player.root.position.x-p.x,player.root.position.z-p.z)}));
 residents.forEach((r,i)=>candidates.push({type:'stranger',id:'res-'+i,name:r.name.replace(' · demo',''),color:r.color,description:r.dialog,d:Math.hypot(player.root.position.x-r.x,player.root.position.z-r.z)}));
 activity.walkers.forEach(w=>{if(w.root.visible)candidates.push({type:'stranger',id:w.strangerId,name:w.strangerName,color:'#ff9c5c',description:'A neighbour walking along the street.',d:Math.hypot(player.root.position.x-w.root.position.x,player.root.position.z-w.root.position.z)})});
 world.guards.active.forEach(g=>candidates.push({...g,d:Math.hypot(player.root.position.x-g.x,player.root.position.z-g.z)}));
 activity.traffic.forEach(v=>{if(v.g.visible)candidates.push({type:'traffic_ride',name:specOf(v.kind).label,ref:v,d:Math.hypot(player.root.position.x-v.x,player.root.position.z-v.z)})});
 if(world.parked)for(const item of world.parked)if(!item.claimed)candidates.push({type:'parked_ride',name:specOf(item.kind||'car').label,ref:item,d:Math.hypot(player.root.position.x-item.x,player.root.position.z-item.z)});
 for(const [id,r] of remotes) if(!hiddenPlayers.has(id))candidates.push({type:'player',name:r.name,id,color:'#7bdbff',description:'A real player in this world.',d:Math.hypot(player.root.position.x-r.avatar.root.position.x,player.root.position.z-r.avatar.root.position.z)});
 const entrance=nearbyDoor(player.root.position);if(entrance)candidates.push(entrance);
 const garden=candidates.find(p=>p.type==='game'&&p.d<4.4);
 if(garden)return garden;
 const sketch=streetWalk.nearby()||walk.nearby();if(sketch)return sketch;
 if($('cityDecor').checked)for(const p of CITY_COUNTERS){
  const d=Math.hypot(player.root.position.x-p.x,player.root.position.z-p.z);
  if(d<3.6)return {...p,d};
 }
 const stop=discovery.nearby();
 if(stop)return {...stop,type:'city'};
 const priority=p=>p.d-(p.type==='entrance'&&p.d<1.6?2.3:0)-(p.type==='pet'&&p.d<2.4?1.6:0)-(['shop','bench','ride','traffic_ride','parked_ride'].includes(p.type)?1.24:0);
 return candidates.filter(p=>p.d<4.5&&p.type!=='place').sort((a,b)=>priority(a)-priority(b))[0]||null;}

const npcFriends=new Set(JSON.parse(localStorage.getItem('nb_friends')||'[]'));
const strangerLogs=new Map();
let activeStranger=null,npcCall=null;
const isFriend=s=>s&&npcFriends.has(s.id);
function toggleFriend(s){
 if(!s)return;
 if(s.type==='player'){$('friendsBtn').click();return}
 if(npcFriends.has(s.id)){npcFriends.delete(s.id);toast('Removed '+s.name+' from friends')}
 else{npcFriends.add(s.id);toast('Friend request accepted · '+s.name)}
 try{localStorage.setItem('nb_friends',JSON.stringify([...npcFriends]))}catch{}
 syncStrangerUI();
}
function renderPeopleRoster(){
 const box=$('npcRoster');if(!box)return;
 box.replaceChildren();
 const list=[
  ...residents.map((r,i)=>({id:'res-'+i,name:r.name.replace(' · demo',''),x:r.x,z:r.z,color:r.color,role:'Resident · Garden Walk'})),
  ...activity.walkers.slice(0,10).map(w=>({id:w.strangerId,name:w.strangerName,x:w.root.position.x,z:w.root.position.z,color:'#ff9c5c',role:'Neighbour · Walking nearby'}))
 ];
 for(const s of list){
  const fr=isFriend(s);
  const row=document.createElement('div');row.className='person';
  const meta=document.createElement('div');meta.className='person-meta';
  const dot=document.createElement('span');dot.className='stranger-dot';dot.style.background=s.color;
  const info=document.createElement('div');
  const title=document.createElement('b');title.textContent=s.name;
  const sub=document.createElement('small');sub.textContent=fr?'Friend · Ready to chat or call':s.role;
  info.append(title,sub);meta.append(dot,info);
  const btns=document.createElement('div');btns.className='person-btns';
  const add=document.createElement('button');add.textContent=fr?'Friends ✓':'Add Friend';
  if(fr)add.className='done';
  add.onclick=()=>{toggleFriend(s);renderPeopleRoster()};
  const chat=document.createElement('button');chat.textContent='Chat';
  chat.onclick=()=>{$('people').hidden=true;openStrangerChat(s)};
  const call=document.createElement('button');call.textContent='Call';
  call.style.background='var(--lime)';call.style.color='var(--ink)';
  call.onclick=()=>{$('people').hidden=true;startStrangerCall(s)};
  btns.append(add,chat,call);
  row.append(meta,btns);
  box.append(row);
 }
}
$('friendsBtn').addEventListener('click',renderPeopleRoster);
function syncStrangerUI(){
 const s=near&&(near.type==='stranger'||near.type==='player')?near:null;
 $('strangerBar').hidden=!s;
 if(s){
  $('strangerName').textContent=s.name;
  $('strangerDot').style.background=s.color||'#ff9c5c';
  const fr=isFriend(s);
  $('strangerStatus').textContent=fr?'Friend · Nearby · Press E':'Stranger · Nearby · Press E';
  $('strangerFriend').textContent=fr?'Friends ✓':'Add Friend';
  $('strangerFriend').classList.toggle('done',fr);
 }
 if(activeStranger&&!$('strangerChat').classList.contains('hidden')){
  const fr=isFriend(activeStranger);
  $('scFriend').textContent=fr?'Friends ✓':'Add Friend';
  $('scFriend').classList.toggle('done',fr);
 }
}
function renderStrangerChat(){
 if(!activeStranger)return;
 const box=$('scMessages'),msgs=strangerLogs.get(activeStranger.id)||[{me:false,text:'Hey '+(profile.name||'there')+'! Nice evening in Shukhobrishti. Want to chat or hop on a call?'}];
 strangerLogs.set(activeStranger.id,msgs);
 box.replaceChildren();
 for(const m of msgs){const d=document.createElement('div');d.className='sc-msg'+(m.me?' me':'');d.textContent=m.text;box.append(d)}
 box.scrollTop=box.scrollHeight;
}
function openStrangerChat(s){
 if(!s)return;
 if(s.type==='player'){$('chatToggle').click();return}
 activeStranger=s;keyboard.clear();
 $('scName').textContent=s.name;$('scDot').style.background=s.color||'#ff9c5c';
 $('scSub').textContent=isFriend(s)?'Friend · Direct chat':'Stranger · Direct chat';
 $('strangerChat').classList.remove('hidden');
 syncStrangerUI();renderStrangerChat();$('scInput').focus();
}
$('scClose').onclick=()=>$('strangerChat').classList.add('hidden');
$('strangerFriend').onclick=()=>{const s=near&&(near.type==='stranger'||near.type==='player')?near:activeStranger;toggleFriend(s)};
$('scFriend').onclick=()=>toggleFriend(activeStranger);
$('strangerChatBtn').onclick=()=>{const s=near&&(near.type==='stranger'||near.type==='player')?near:null;openStrangerChat(s)};
$('scForm').onsubmit=e=>{
 e.preventDefault();if(!activeStranger)return;
 const val=$('scInput').value.trim();if(!val)return;
 const logs=strangerLogs.get(activeStranger.id)||[];
 logs.push({me:true,text:val});$('scInput').value='';renderStrangerChat();
 const target=activeStranger;
 setTimeout(()=>{
  const low=val.toLowerCase();
  const reply=low.includes('call')?'Sure! Hit the Call button and I will pick up right away.':low.includes('hi')||low.includes('hey')||low.includes('hello')?'Hey '+(profile.name||'friend')+'! Good seeing you around Spriha walk.':low.includes('friend')?'Already happy to connect! Click Add Friend anytime.':isFriend(target)?'Always great talking with you, '+(profile.name||'neighbour')+'. Want to take a walk toward Pond garden?':'Nice meeting you! You can add me as a friend or send a call request whenever you want.';
  const list=strangerLogs.get(target.id)||[];list.push({me:false,text:reply});
  if(activeStranger?.id===target.id)renderStrangerChat();else toast(target.name+': '+reply);
 },650);
};
function ringTone(){
 try{
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const o1=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain();
  o1.frequency.value=440;o2.frequency.value=480;g.gain.value=.035;
  o1.connect(g);o2.connect(g);g.connect(ctx.destination);o1.start();o2.start();
  return ()=>{try{o1.stop();o2.stop();ctx.close()}catch{}};
 }catch{return ()=>{}}
}
function endNpcCall(msg='Call ended'){
 if(!npcCall)return;
 clearTimeout(npcCall.timer);clearInterval(npcCall.tick);npcCall.stopRing?.();
 npcCall.stream?.getTracks().forEach(t=>t.stop());
 const dur=npcCall.sec?(' ('+String(Math.floor(npcCall.sec/60)).padStart(2,'0')+':'+String(npcCall.sec%60).padStart(2,'0')+')'):'';
 if(npcCall.target&&npcCall.connected){
  const list=strangerLogs.get(npcCall.target.id)||[];
  list.push({me:false,text:'Phone call ended'+dur+'. Catch you around!'});
  if(activeStranger?.id===npcCall.target.id)renderStrangerChat();
 }
 npcCall=null;$('call').hidden=true;toast(msg+dur);
}
function startStrangerCall(s){
 if(!s)return;
 if(s.type==='player'){$('friendsBtn').click();return}
 if(npcCall)return toast('Finish your current call first');
 const callEl=$('call'),caller=$('caller'),actions=$('callActions');
 callEl.hidden=false;
 const stopRing=ringTone();
 npcCall={target:s,connected:false,muted:false,sec:0,stopRing,stream:null,timer:null,tick:null};
 caller.textContent='Requesting call with '+s.name+'…';
 actions.replaceChildren();
 const cancel=document.createElement('button');cancel.textContent='Cancel';cancel.onclick=()=>endNpcCall('Call cancelled');
 actions.append(cancel);
 npcCall.timer=setTimeout(async ()=>{
  if(!npcCall||npcCall.target.id!==s.id)return;
  stopRing();npcCall.stopRing=null;npcCall.connected=true;
  try{npcCall.stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})}catch{}
  const drawActive=()=>{
   const mm=String(Math.floor(npcCall.sec/60)).padStart(2,'0'),ss=String(npcCall.sec%60).padStart(2,'0');
   caller.innerHTML='On call · '+s.name+' · '+mm+':'+ss+' <span class="call-waves"><i></i><i></i><i></i><i></i></span>';
  };
  drawActive();
  npcCall.tick=setInterval(()=>{if(npcCall){npcCall.sec++;drawActive()}},1000);
  actions.replaceChildren();
  const mute=document.createElement('button');
  mute.textContent='Mute';
  mute.onclick=()=>{
   npcCall.muted=!npcCall.muted;
   npcCall.stream?.getAudioTracks().forEach(t=>t.enabled=!npcCall.muted);
   mute.textContent=npcCall.muted?'Unmute':'Mute';
  };
  const end=document.createElement('button');end.textContent='End call';end.onclick=()=>endNpcCall('Call ended');
  actions.append(mute,end);
  toast(s.name+' answered your call');
 },1600);
}
$('strangerCallBtn').onclick=()=>{const s=near&&(near.type==='stranger'||near.type==='player')?near:null;startStrangerCall(s)};
$('scCall').onclick=()=>startStrangerCall(activeStranger);

function interact(){if(trials?.mode==="fetch"){trials.toss();return}if(!joined||isUI())return;if(ride){dismount();return}if(sitting){sitting=false;return}near=findNearby();if(near?.type==='stranger'){openStrangerChat(near);return}if(near?.type==='player'){$('friendsBtn').click();return}if(!near)return;keyboard.clear();
 if(near.type==='sketch'){selectedWalk=streetWalk.stops.includes(near)?streetWalk:walk;selectedWalk.collect(near);return}
 if(near.type==='city'){discovery.collect(near);return}
 if(near.type==='game'){playGarden(near);return}
 if(near.type==='arena'){$('rbxArena').click();return}
 if(near.type==='uno'){clubs.openUno();return}
 if(near.type==='ludo'){clubs.openLudo();return}
 if(near.type==='hideseek'){clubs.openHideSeek();return}
 if(near.type==='hs_tag'){clubs.tagHider(near.hsIdx);return}
 if(near.type==='entrance'){flatsVisited++;updateBoard();sfx.play('equip');visit.enter(near.b);return}
 if(near.type==='pet'&&near.petRef){
  const msg=fauna.pet(near.petRef);
  petUntil=performance.now()+1100;
  player.root.rotation.y=Math.atan2(near.petRef.x-player.root.position.x,near.petRef.z-player.root.position.z);
  $('petPick').value=near.petRef.kind==='cat'?'2':'1';sfx.play('pet');toast(msg);return
 }
 if(near.type==='bench'){sitting=true;player.root.position.set(near.x,0,near.z);player.root.rotation.y=near.angle;yaw=near.angle+Math.PI;return}
 if(near.type==='ride'){
  ride=activity.fleet.find(v=>v.name===near.name);
  if(!ride)return;
  drive(ride);toast('Driving '+specOf(ride.ride).label+' · E to park'+(isEnclosed(ride.ride)?' · G honk':''));return
 }
 if(near.type==='traffic_ride'&&near.ref){
  const entry=activity.claimTraffic(near.ref);
  drive(entry);toast('Driving '+specOf(entry.ride).label+' · E to park'+(isEnclosed(entry.ride)?' · G honk':''));return
 }
 if(near.type==='parked_ride'&&near.ref){
  const entry=activity.spawnParkedRide(near.ref);
  if(!entry)return;
  drive(entry);toast('Driving '+specOf(entry.ride).label+' · E to park'+(isEnclosed(entry.ride)?' · G honk':''));return
 }
 if(near.type==='bin'){
  if(item){
   item='';sipStart=0;bagCount=0;$('consume').hidden=true;sfx.play('click');
   toast('Tossed cleanly into the dustbin! Thanks for keeping Shukhobrishti clean.');
  }else{
   toast('Green bin: Wet waste · Blue bin: Dry recyclables. (Press X to drop litter)');
  }
  return
 }
 const shop=near.type==='shop';
 const groceryList=shop?catalogForShop(near.name):null;
 const hasSnackMenu=shop&&!groceryList&&(['Pondside Chai','Garden Chai','Market snacks','West tea room','East juice bar','Cake counter','C-Gate Chai','J-Gate Tea & Pan','Mio Bakery','Sweet & Mishti'].includes(near.name)||/chai|fast food|cake|bakery|mishti|cafe/i.test(near.name));
 if(groceryList){
  $('menu').replaceChildren();
  for(const gItem of groceryList){
   const b=document.createElement('button');
   b.append(gItem.name);
   const pr=document.createElement('span');pr.textContent=gItem.price;b.append(pr);
   b.onclick=()=>{
    item='grocery_bag';sipStart=0;bagCount++;
    $('consume').textContent='Drop bag (X)';$('consume').hidden=false;
    $('dialog').classList.add('hidden');sfx.play('equip');
    toast('Bought '+gItem.name+' — handed over in a kraft grocery bag! ('+bagCount+' item'+(bagCount>1?'s':'')+')');
   };
   $('menu').append(b);
  }
  $('menu').hidden=false;$('dialogAction').hidden=true;
  $('dialogTitle').textContent=near.name;
  $('dialogText').textContent='Pick grocery items — handed to you in a natural carry bag.';
  $('dialog').classList.remove('hidden');
  return;
 }
 if(hasSnackMenu){
  $('menu').replaceChildren();
  for(const [id,[name,label]] of Object.entries(snacks)){
   if(id===(near.name.includes('Cake')||near.name.includes('Bakery')||near.name.includes('Mishti')?'singara':'cake'))continue;
   const b=document.createElement('button');b.dataset.snack=id;b.append(name);
   const action=document.createElement('span');action.textContent='Buy';b.append(action);
   b.onclick=()=>{item=id;sipStart=0;$('consume').textContent=label;$('consume').hidden=false;$('dialog').classList.add('hidden');sfx.play('equip');};
   $('menu').append(b);
  }
 }
 $('menu').hidden=!hasSnackMenu;$('dialogAction').hidden=hasSnackMenu;
 $('dialogTitle').textContent=near.name;$('dialogText').textContent=hasSnackMenu?'Order fresh snacks or drinks from '+near.name+'.':near.description;$('dialogAction').textContent=shop?'Done':'Got it';$('dialog').classList.remove('hidden');}
$('dialogAction').onclick=$('closeDialog').onclick=()=>$('dialog').classList.add('hidden');
let toastTimeout;function toast(t){$('toast').textContent=t;$('toast').style.opacity='1';clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').style.opacity='0',2400)}
let previewStamp="";
function viewProfile(){
 previewStamp="";
 const portrait=matchMedia('(max-width:740px) and (orientation:portrait),(max-aspect-ratio:4/5)').matches;
 const w=innerWidth,h=innerHeight;
 const panel=$('welcome').getBoundingClientRect();
 const available=portrait?Math.max(.38,panel.top/h):1;
 const right=portrait?(profile.pet&&!stageClose?.425:.5):Math.min(.76,Math.max(.64,(1+panel.right/w)*.5));
 // Off-axis portrait view keeps the full avatar framed cleanly beside the creator dock.
 camera.fov=portrait?(stageClose?44:56):(stageClose?34:42);
 const d=portrait?(stageClose?1.39/available:2.71/available):(stageClose?1.17:3.39);
 const focusY=stageClose?1.707:1.015;
 const camY=stageClose?1.75:(portrait?1.94:1.55);
 camera.position.set(spawn.x+(portrait?0:.118),camY,spawn.z-d);
 camera.lookAt(spawn.x,focusY,spawn.z);
 camera.setViewOffset(w,h,(.5-right)*w,(.5-available*.5)*h,w,h);
 camera.updateProjectionMatrix();
}
function gameCamera(){
 camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<650?66:58;camera.updateProjectionMatrix();
}
viewProfile();
new ResizeObserver(()=>{if(!joined)viewProfile()}).observe($('welcome'));
const stageMoodBtns=[...document.querySelectorAll('[data-stage-phase]')];
const syncStageMood=mode=>stageMoodBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stagePhase===mode)));
stageMoodBtns.forEach(b=>{b.onclick=()=>{stageMood=b.dataset.stagePhase;previewStamp="";if(!wardrobe)setTime(stageMood);syncStageMood(b.dataset.stagePhase)}});
$('turnLeft').onclick=()=>{stageSpinVel=-.046};
$('turnRight').onclick=()=>{stageSpinVel=.046};
$('stageWave').onclick=()=>{stageWaveUntil=performance.now()+2200;stageBounceVel=Math.max(stageBounceVel,2.6)};
$('stageZoom').onclick=()=>{
 stageClose=!stageClose;
 $('stageZoom').setAttribute('aria-pressed',String(stageClose));
 $('stageZoom').textContent=stageClose?'Full':'Zoom';
 viewProfile();
};
$('welcome').addEventListener('click',e=>{
 const tab=e.target.closest('[data-ctab]');if(!tab)return;
 const close=['face','hair'].includes(tab.dataset.ctab);
 if(close!==stageClose)$('stageZoom').click();
 if(close){stageYaw=Math.PI;stageSpinVel=0}
});
let liveClock=false,phase=null;
$('start').add(new Option('Spriha walk','walk'));
for(const place of [...landmarks.slice(13,15),...landmarks.slice(0,2),...landmarks.slice(15),...landmarks.slice(2,13)])if(place.kind!=='game')$('start').add(new Option(place.name,place.id));
profileForm(profile,player,()=>{
 if(joined)return;
 book.sync();
 joined=true;game.classList.remove('not-playing');game.classList.add('playing');
 wardrobe?.close(scene);scene.remove(stageRingGroup);
 player.root.rotation.y=0;gameCamera();setTime($('time').value);air.change($('weather').value,$('ambience').value);
 const first=$('start').value==='home'?(book.start()||spawn):$('start').value==='walk'?{x:864.65,z:342,yaw:Math.PI/2}:landmarks[Number($('start').value)];
 if(first.id!==0)go(first.heroKind==='gate'&&first.name==='Biswa Bangla Gate'?{...first,...gateView}:
  first.name==='Amity University Kolkata'?{...first,...courtView}:first);
 player.root.rotation.y=yaw+Math.PI;
 fauna.call(profile.pet,player.root.position);
 $('petPick').value=String(profile.pet||1);
 updateBoard();
 startNetworking();
},()=>{
 let hi=$('graphics').value==='high';renderer.setPixelRatio(Math.min(devicePixelRatio,hi?1.8:1.1));renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=hi;renderer.shadowMap.needsUpdate=true;setTime($('time').value);air.change($('weather').value,$('ambience').value);if(software)renderer.static=null;
 book.sync();$('settingsPanel').classList.add('hidden');
},()=>{
 viewProfile();
});
// Set initial mood pill state once saved lighting is loaded.
queueMicrotask(()=>{
 const cur=$('time').value;
 syncStageMood(wardrobe?stageMood:cur==='auto'?(skyAt().phase||'day'):cur);
});
$('settings').addEventListener('click',()=>keyboard.clear());
$('graphics').value=coarse?'low':'high';
$('reset').onclick=()=>{dismount();player.root.position.set(spawn.x,0,spawn.z);player.root.rotation.y=0;
 yaw=Math.PI;pitch=.07;camDistance=5.4;sitting=false;camera.position.set(spawn.x,5,spawn.z-10);};
const daylight=[...document.querySelectorAll('[data-phase]')];
for(const b of daylight)b.onclick=()=>setTime(b.dataset.phase);
try{const old=localStorage.getItem('park-lighting-v2');if(['auto','day','evening','night'].includes(old))$('time').value=old}catch{}
function aimSun(p){
 const off=phase==='evening'?[-84,27,15]:phase==='night'?[-71,36,-21]:[-62,74,18];
 sun.position.set(p.x+off[0],off[1],p.z+off[2]);sun.target.position.set(p.x,0,p.z);
}
function setTime(mode){
 $('time').value=mode;daylight.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.phase===mode)));
 try{localStorage.setItem('park-lighting-v2',mode)}catch{}
 liveClock=mode==='auto';
 const sky=skyAt(),t=liveClock?sky.phase:mode;
 previewStamp='';
 if(t===phase&&liveClock){$('clock').textContent=sky.time;return}
 phase=t;world.lighting.setTime(t);if(!software&&scene.environment)scene.environmentIntensity=t==='night'?.28:t==='evening'?.44:.62;const presets={day:['#88aaca','#dfebf9','#fff1d9',1.62,3.30,'14:00',.00178],evening:['#ec9f66','#ffdfb8','#ffa954',1.68,4.05,'17:30',.0032],night:['#1d315a','#96b4e6','#dce8ff',1.65,2.15,'21:30',.0024]};const p=presets[t]||presets.day;playerBounce.intensity=t==='night'?4.2:t==='evening'?2.2:.4;playerBounce.color.set(t==='evening'?'#ffe4c4':'#dceaff');scene.background.set(p[0]);scene.fog.color.set(t==='evening'?'#f0b37e':t==='day'?'#d8e7f4':p[0]);if(scene.fog.density!==undefined)scene.fog.density=p[6];horizon.phase(t);hemi.color.set(p[1]);hemi.groundColor.set(t==='night'?'#4e5f58':t==='evening'?'#a87e5c':'#9aa38c');sun.color.set(p[2]);hemi.intensity=p[3];sun.intensity=p[4];aimSun(player.root.position);const clk=liveClock?sky.time:p[5];$('clock').textContent=clk;if($('rbxClock'))$('rbxClock').textContent=clk;if($('rbxTimeCycle'))$('rbxTimeCycle').textContent=t==='day'?'Day':t==='evening'?'Sunset':'Night';renderer.shadowMap.needsUpdate=true;}
setInterval(()=>{if(joined&&liveClock&&!document.hidden)setTime('auto')},15000);
$('chatToggle').onclick=()=>{$('chat').classList.toggle('hidden');keyboard.clear();if(!$('chat').classList.contains('hidden'))$('messages').scrollTop=$('messages').scrollHeight};
$('chatClose').onclick=()=>{$('chat').classList.add('hidden');$('chatInput').blur()};
$('chatForm').onsubmit=async e=>{e.preventDefault();const msg=$('chatInput').value.trim().slice(0,160);if(!msg)return;if(!networkConnected){toast('World chat needs a live connection.');return}if(pendingMessage)return;pendingMessage={msg,scope:$('scope').value};$('chatInput').value='';await syncWorld();};
$('scope').onchange=()=>{
 for(const row of $('messages').querySelectorAll('.message'))row.remove();
 previousMessages.clear();if(networkConnected)syncWorld()
};
function messageRow(m){if((m.scope||'all')!==$('scope').value||previousMessages.has(m.id)||hiddenPlayers.has(m.player))return;previousMessages.add(m.id);let outer=document.createElement('div');outer.className='message';let b=document.createElement('b');b.textContent=m.name+':';outer.append(b,document.createTextNode(' '+m.body));if(m.player!==sessionId){let hide=document.createElement('button');hide.textContent='Hide';hide.onclick=()=>{hiddenPlayers.add(m.player);outer.remove();for(const x of $('messages').querySelectorAll('.message'))if(x.dataset.player===m.player)x.remove();const p=remotes.get(m.player);if(p){p.avatar.dispose();remotes.delete(m.player)}toast('Player hidden on this device');};outer.append(' ',hide)}outer.dataset.player=m.player;$('messages').appendChild(outer);while($('messages').children.length>60)$('messages').removeChild($('messages').children[1]);$('messages').scrollTop=$('messages').scrollHeight;}
function netStatus(online,count=0){networkConnected=online;$('live').classList.toggle('connected',online);$('live').classList.toggle('offline',!online);$('networkStatus').textContent=online?(joined?count+' online':'World connected'):(joined?'Offline · solo':'Private prototype');$('chatNote').textContent=online?($('scope').value==='near'?'Public here for 1 hour · not a private chat':'World chat · messages cleared after 1 hour'):'Offline — demo residents are not real people';}
let sessionId=crypto.randomUUID(),secret=crypto.randomUUID();
try{let k=JSON.parse(localStorage.getItem('park-profile'));if(k){sessionId=k.id;secret=k.key}else localStorage.setItem('park-profile',JSON.stringify({id:sessionId,key:secret}))}catch{}
let pendingMessage=null,polling=false,retryTimer=null,lastSync=0;
function startNetworking(){syncWorld();if(!retryTimer)retryTimer=setInterval(syncWorld,900);}
async function syncWorld(){if(!joined||polling||document.hidden)return;polling=true;try{
 const pos=player.root.position,outbound=pendingMessage;
 const response=await fetch('/api/world',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sessionId,key:secret,name:profile.name,x:pos.x,z:pos.z,angle:player.root.rotation.y,color:profile.color,style:profile.style,tone:profile.tone,item,sitting,ride:ride?.ride,walking,jump:jumpY,wave:waveUntil>performance.now(),message:outbound?.msg,scope:outbound?.scope})});
 if(!response.ok)throw Error('World unavailable');
 const data=await response.json();if(!Array.isArray(data.players))throw Error('Missing multiplayer service');
 if(outbound&&pendingMessage===outbound){if(data.messageAccepted===false)toast('Chat rate limit; try again in a few seconds.');pendingMessage=null}
 lastSync=performance.now();netStatus(true,data.players.length);
 let present=new Set();
 for(const p of data.players){if(p.id===sessionId||hiddenPlayers.has(p.id))continue;present.add(p.id);let remote=remotes.get(p.id);if(!remote){const avatar=makeAvatar(scene,p.color);avatar.root.position.set(p.x,0,p.z);remote={avatar,target:new THREE.Vector3(p.x,0,p.z),angle:p.angle,name:p.name,walking:p.walking,jump:p.jump,wave:p.wave};remotes.set(p.id,remote)}
 remote.target.set(p.x,0,p.z);remote.angle=p.angle;remote.name=p.name;remote.avatar.dress(p.color,p.style??0,skinTones[p.tone??1]);remote.walking=Boolean(p.walking);remote.jump=p.jump;remote.wave=Boolean(p.wave);remote.item=p.item;remote.sitting=p.sitting;remote.ride=p.ride;
 }
 for(const [id,r] of remotes)if(!present.has(id)){r.avatar.dispose();remotes.delete(id);}
 for(const m of data.messages||[])messageRow(m);
 }catch(e){if(networkConnected||!lastSync){netStatus(false);for(const r of remotes.values()){r.avatar.dispose();}remotes.clear();}if(pendingMessage){pendingMessage=null;toast('Message not sent — connection lost.')}}finally{polling=false}}
window.addEventListener('pagehide',()=>{if(joined)navigator.sendBeacon('/api/leave',JSON.stringify({id:sessionId,key:secret}));});
netStatus(false);$('networkStatus').textContent='Private prototype';
let fast=false,overhead=false,eyes=false;
const aerialPos={x:711,z:559};
let aerialAlt=145;
function syncAerialUI(){
 $('bird').setAttribute('aria-pressed',String(overhead));
 $('bird').textContent=overhead?'Follow':'Overhead';
 if($('rbxMap3d')){
  $('rbxMap3d').setAttribute('aria-pressed',String(overhead));
  $('rbxMap3d').textContent=overhead?'Land Here':'3D Map';
 }
 camera.far=overhead?1650:(coarse?520:920);
 camera.updateProjectionMatrix();
}
function landAerial(){
 let lx=aerialPos.x,lz=aerialPos.z;
 if(!canMove(lx,lz,world.obstacles,.65)){
  let found=false;
  for(let rad=4;rad<=72&&!found;rad+=6)for(let k=0;k<12&&!found;k++){
   const a=k*Math.PI/6,tx=lx+Math.cos(a)*rad,tz=lz+Math.sin(a)*rad;
   if(canMove(tx,tz,world.obstacles,.65)){lx=tx;lz=tz;found=true;}
  }
 }
 overhead=false;syncAerialUI();
 if(canMove(lx,lz,world.obstacles,.65))go({x:lx,z:lz,yaw});
}
function enterMap3D(pt){
 if(eyes)$('eyes').click();
 if(pt){aerialPos.x=pt.x;aerialPos.z=pt.z;}
 else{aerialPos.x=player.root.position.x;aerialPos.z=player.root.position.z;}
 aerialAlt=145;overhead=true;syncAerialUI();
 toast('map3d 3D Explorer · WASD fly · Drag orbit · Scroll altitude · Click Land Here');
}
$('eyes').onclick=()=>{
 eyes=!eyes;
 if(eyes&&overhead){overhead=false;syncAerialUI();}
 $('eyes').setAttribute('aria-pressed',String(eyes));
 $('eyes').textContent=eyes?'Follow camera':'First person';
 pitch=eyes?-.07:.1;
 if(!$('drawer').hidden)drawer(false)
};
$('bird').onclick=()=>{if(overhead)landAerial();else enterMap3D();};
$('runBtn').onclick=()=>{fast=!fast;$('runBtn').setAttribute('aria-pressed',String(fast));$('runBtn').textContent=fast?'Sprinting':'Sprint'};
function go(l){velX=velZ=turnRate=0;dismount();if(!canMove(l.x,l.z,world.obstacles))return toast('Choose an open location');let x=l.x,z=l.z;
 for(const r of remotes.values())if(Math.hypot(x-r.target.x,z-r.target.z)<1.5&&canMove(x+1.9,z,world.obstacles))x+=1.9;
 player.root.position.set(x,0,z);if(l.showcase){pitch=l.heroKind==='gate'?-.276:l.viewPitch??-.241;camDistance=6.85}if(l.building){pitch=-.1;camDistance=5.4;overhead=false;$('bird').setAttribute('aria-pressed','false');$('bird').textContent='Overhead'}yaw=l.yaw??(l.id===0||l.id===1?Math.PI:0);camera.position.set(x+Math.sin(yaw)*10,5,z+Math.cos(yaw)*10);camPos.copy(camera.position);player.root.rotation.y=yaw+Math.PI;sitting=false;jumpY=jumpVelocity=0;keyboard.clear();world.leaves(player.root.position);cull(player.root.position);if(!software&&renderer.shadowMap.enabled){lastShadow={x,z};aimSun(player.root.position);renderer.shadowMap.needsUpdate=true}}
const chevronShape=new THREE.Shape();
chevronShape.moveTo(0,.55);chevronShape.lineTo(.42,-.18);chevronShape.lineTo(.22,-.18);
chevronShape.lineTo(0,.2);chevronShape.lineTo(-.22,-.18);chevronShape.lineTo(-.42,-.18);chevronShape.closePath();
const chevronGeo=new THREE.ShapeGeometry(chevronShape);chevronGeo.rotateX(-Math.PI/2);
const wayPaint=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.78,side:THREE.DoubleSide,depthWrite:false});
const way=Array.from({length:29},()=>{const m=new THREE.Mesh(chevronGeo,wayPaint);m.visible=false;scene.add(m);return m});
const destBeacon=new THREE.Mesh(new THREE.RingGeometry(.85,1.08,32),new THREE.MeshBasicMaterial({color:'#ff6b57',transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}));
destBeacon.rotation.x=-Math.PI/2;destBeacon.visible=false;scene.add(destBeacon);
let activeRoute=[];
const guide=route=>{
 activeRoute=route;
 const end=route.at(-1);
 destBeacon.visible=Boolean(end&&route.length>1);
 if(end)destBeacon.position.set(end.x,.26,end.z);
 way.forEach((m,i)=>{
  const stride=route.length>60?Math.max(2,Math.floor(route.length/28)):2;
  const a=route[i*stride+1],b=route[i*stride+stride+1]||end;
  const show=!!a&&Math.hypot(a.x-player.root.position.x,a.z-player.root.position.z)>1.35;
  m.visible=show;
  if(show){
   m.position.set(a.x,.32,a.z);
   if(b){m.rotation.y=Math.atan2(a.x-b.x,a.z-b.z)}
  }
 });
};
const drawMap=atlas({player,remotes,toast,guide,pockets:world.pockets,valid:(x,z)=>canMove(x,z,world.obstacles),teleport:l=>go(l),enter3D:pt=>enterMap3D(pt)});
book=homeBook({profile,sessionId,software,joined:()=>joined,valid:(x,z)=>canMove(x,z,world.obstacles),route:drawMap.route,clear:drawMap.clear,go,toast});
drawMap.home=book.current;
visit=visits({canvas,renderer,software,world,scene,camera,horizon,player,book:()=>book,phase:()=>phase,
 reset(b){
  keyboard.clear();camPointer=null;joystick.x=joystick.y=velX=velZ=0;heldDirs.clear();syncDpad();
  if(b){
   const p=player.root.position;yaw=Math.atan2(p.x-b.x,p.z-b.z);pitch=-.085;camDistance=5.4;
   camera.position.set(p.x+Math.sin(yaw)*7,3.6,p.z+Math.cos(yaw)*7);camera.rotation.order='XYZ';
   camera.lookAt(b.x,2.4,b.z);gameCamera();if(software)renderer.last=-100;
  }
 }});
arena=createArenaController({renderer,canvas,scene,camera,world,canMove,horizon,player,profile,toast,track(p,force=false){
 cull(p);world.lighting.follow(p);
 if(force||Math.hypot(lastShadow.x-p.x,lastShadow.z-p.z)>20){
  lastShadow={x:p.x,z:p.z};aimSun(p);renderer.shadowMap.needsUpdate=true;
 }
},onExit(){aimSun(player.root.position);keyboard.clear();camPointer=null;gameCamera();renderer.shadowMap.needsUpdate=true;}});
clubs=createClubsController({scene,player,profile,canMove,world,toast});
$('pickHere').onclick=()=>{if(drawMap.selected())book.open(drawMap.selected())};
social(sessionId,secret,remotes,()=>networkConnected,go,toast);
let score=0,collecting=false;
const stars=[[711,569],[711,581],[711,596],[711,611],[711,624],[726,625]].map(([x,z])=>{const m=new THREE.Mesh(new THREE.OctahedronGeometry(1.12),new THREE.MeshStandardMaterial({color:'#ffba16',emissive:'#a95900'}));m.position.set(x,1.65,z);m.visible=false;scene.add(m);return m});
function trail(p){
 for(const star of stars){if(!star.visible)continue;star.rotation.y=time*2;star.position.y=1.65+Math.sin(time*3)*.28;
 if(joined&&Math.hypot(star.position.x-p.x,star.position.z-p.z)<2.8){star.visible=false;star.userData.found=true;score++;sfx.play('star');toast('★ Star '+score+' / 6 collected!');updateBoard();if(score===6){collecting=false;$('toggleTrail').setAttribute('aria-pressed','false');$('trailState').textContent='Replay';toast('🎉 Garden trail complete!')}}}
 if($('trail').dataset.score==score)return;$('trail').dataset.score=score;$('trail').textContent=score===6?'Trail complete':'Garden trail  '+score+' / 6'
}
drawMap();
// The menu is the single home for secondary actions. No automatic tutorials.
function drawer(open){
 keyboard.clear();joystick.x=joystick.y=0;
 $('drawer').hidden=$('scrim').hidden=!open;
 $('openNav').setAttribute('aria-expanded',String(open));
 if(open)$('closeNav').focus({preventScroll:true});else document.activeElement?.blur();
}
$('openNav').onclick=()=>drawer(true);
$('closeNav').onclick=$('scrim').onclick=()=>drawer(false);
$('quickMap').onclick=()=>$('mapBtn').click();
$('clean').onclick=()=>game.classList.add('clean');
$('rush').onclick=()=>$('runBtn').click();
$('runBtn').addEventListener('click',()=>$('rush').setAttribute('aria-pressed',String(fast)));
$('toggleTrail').onclick=()=>{
 if(score===6){score=0;stars.forEach(m=>m.userData.found=false);$('trail').textContent='Garden trail  0 / 6'}
 collecting=!collecting;
 $('toggleTrail').setAttribute('aria-pressed',String(collecting));$('trailState').textContent=collecting?'On':'Off';
 stars.forEach(m=>m.visible=collecting&&!m.userData.found);
};
$('drawer').addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(b&&!['toggleTrail','closeNav'].includes(b.id)){drawer(false);if(b.id==='chatToggle')$('chatInput').focus()}
});
$('chatToggle').addEventListener('click',()=>{if(!$('chat').classList.contains('hidden'))$('chatInput').focus()});
document.addEventListener('blockchange',e=>{paintSigns(e.detail);if(software)renderer.last=-100});
window.addEventListener('keydown',e=>{
 if(!joined||e.repeat)return;
 if(book?.busy||visit?.active||$('gameList').open||$('gardenGame').open||$('trialResult').open||arena?.active||e.defaultPrevented)return;
 if(e.key==='Escape'){
  e.preventDefault();keyboard.clear();
  if(game.classList.contains('clean'))game.classList.remove('clean');
  else if(!$('arenaLogin').hidden)$('arenaLogin').hidden=true;
  else if(!$('clubLobby').hidden)$('clubLobby').hidden=true;
  else if(!$('unoModal').hidden)$('unoModal').hidden=true;
  else if(!$('ludoModal').hidden)$('ludoModal').hidden=true;
  else if(!$('hsModal').hidden)$('hsModal').hidden=true;
  else if(!$('drawer').hidden)drawer(false);
  else if(!$('atlas').hidden)$('mapX').click();
  else if(!$('people').hidden)$('peopleX').click();
  else if(!$('chat').classList.contains('hidden'))$('chatClose').click();
  else if(!$('strangerChat').classList.contains('hidden'))$('scClose').click();
  else if(!$('settingsPanel').classList.contains('hidden'))$('settingsClose').click();
  else if(!$('dialog').classList.contains('hidden'))$('closeDialog').click();
  else drawer(true);
  return;
 }
 if(isUI()||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='KeyH')game.classList.toggle('clean');
 const key={KeyB:'homeBtn',KeyM:'mapBtn',KeyV:'bird',KeyP:'eyes',KeyT:'chatToggle'}[e.code];
 if(key){e.preventDefault();keyboard.clear();game.classList.remove('clean');$(key).click();return}
 if(e.code==='KeyL'){e.preventDefault();toggleShiftLock();return}
 if(e.code==='KeyR'){e.preventDefault();$('rbxRespawn')?.click();return}
 if(e.code==='KeyX'){e.preventDefault();hygiene.dropLitter(player.root.position.x+(Math.random()-.5)*.8,player.root.position.z+(Math.random()-.5)*.8);if(item){item='';bagCount=0;$('consume').hidden=true}sfx.play('click');toast('Dropped litter on the ground — cleaning staff will sweep it up!');return}
 if(e.code==='KeyG'&&ride&&isEnclosed(ride.ride)){e.preventDefault();sfx.play('horn');toast('Honk! 🚗');return}
 if(e.code==='Tab'){e.preventDefault();const bd=$('rbxBoard');if(bd)bd.hidden=!bd.hidden;return}
});
// Roblox Topbar, Toggle Leaderboard & Shift-Lock helpers
function updateBoard(){
 const box=$('rbxBoardRows');if(!box)return;
 box.replaceChildren();
 const rows=[
  {name:(profile.name||'You')+' (You)',color:profile.color||'#00b06f',flats:flatsVisited,stars:score,me:true},
  ...residents.map(r=>({name:r.name.replace(' · demo',''),color:r.color,flats:1,stars:3,me:false})),
  ...[...remotes.values()].slice(0,5).map(r=>({name:r.name,color:'#7bdbff',flats:0,stars:0,me:false}))
 ];
 for(const r of rows){
  const el=document.createElement('div');el.className='rbx-board-row'+(r.me?' me':'');
  const left=document.createElement('span');left.className='rbx-board-name';
  const dot=document.createElement('i');dot.className='rbx-board-dot';dot.style.background=r.color;
  left.append(dot,document.createTextNode(r.name));
  const stats=document.createElement('span');stats.className='rbx-board-stats';
  const fl=document.createElement('span');fl.className='rbx-flats';fl.textContent=r.flats;
  const st=document.createElement('span');st.className='rbx-stars';st.textContent=r.stars;
  stats.append(fl,st);
  el.append(left,stats);box.append(el);
 }
}
function toggleShiftLock(){
 shiftLock=!shiftLock;
 $('rbxShiftLock')?.setAttribute('aria-pressed',String(shiftLock));
 if($('rbxCrosshair'))$('rbxCrosshair').hidden=!shiftLock;
 sfx.play('click');
 toast(shiftLock?'Shift-Lock ON':'Shift-Lock OFF');
}
if($('rbxMenu'))$('rbxMenu').onclick=()=>{sfx.play('click');drawer(true)};
if($('rbxChat'))$('rbxChat').onclick=()=>{sfx.play('click');$('chatToggle').click()};
const extraBar=$('cityMore');
extraBar.onclick=()=>extraBar.setAttribute('aria-expanded',String(extraBar.getAttribute('aria-expanded')!=='true'));
$('rbxTopbar').addEventListener('click',e=>{if(e.target!==extraBar)extraBar.setAttribute('aria-expanded','false')});
if($('rbxMap'))$('rbxMap').onclick=()=>{sfx.play('click');$('mapBtn').click()};
if($('rbxMap3d'))$('rbxMap3d').onclick=()=>{sfx.play('click');$('bird').click()};
let auditMode=false;
if($('rbxAudit'))$('rbxAudit').onclick=()=>{
 auditMode=!auditMode;
 $('rbxAudit').setAttribute('aria-pressed',String(auditMode));
 if($('auditKey'))$('auditKey').hidden=!auditMode;
 world.setAudit?.(auditMode);
 sfx.play('click');
 if(!auditMode)return toast('GIS Audit OFF');
 const dist=Math.hypot(player.root.position.x-AMITY_TILE_BOUNDS.center.x,player.root.position.z-AMITY_TILE_BOUNDS.center.z);
 toast(dist<280?'GIS Audit ON — Mapped, Photo & Filler provenance active':'GIS Audit ON — Visit Amity University on Map to inspect T_-9_10 provenance');
};
trials=challenges({scene,player,fauna,fleet:activity.fleet,drive,go,sfx,toast,resetView(){
 dismount();keyboard.clear();camDistance=4.7;pitch=.156;
 if(overhead)$('bird').click();if(eyes)$('eyes').click();
}});
const playGarden=outings({sfx,route(p){
 if(trials.mode)trials.cancel();
 keyboard.clear();sitting=false;drawMap.guideTo(p)
}});
$('gamesBtn').onclick=()=>{keyboard.clear();discovery.show(drawMap.guideTo);selectedWalk.show(drawMap.guideTo,drawMap.locateTo);$('gameList').showModal();$('gameList').scrollTop=0};
$('playArena').onclick=()=>{$('gameList').close();$('rbxArena').click()};
$('rbxArena').onclick=()=>{sfx.play('click');dismount();keyboard.clear();arena.openLogin()};
if($('rbxShiftLock'))$('rbxShiftLock').onclick=toggleShiftLock;
if($('rbxTimeCycle'))$('rbxTimeCycle').onclick=()=>{
 const order=['day','evening','night'];
 const next=order[(order.indexOf(phase)+1)%order.length];
 sfx.play('click');setTime(next);
};
if($('rbxRespawn'))$('rbxRespawn').onclick=()=>{sfx.play('oof');$('reset').click();toast('Respawned at Garden Walk')};
updateBoard();
let last=performance.now(),frame=0,velX=0,velZ=0,turnRate=0,curFov=58;
let lastShadow={x:710,z:552},frames=0,stamp=0;
function animate(now){if(software)requestAnimationFrame(animate);if(document.hidden)return;const rawDt=Math.min(software?.32:.085,(now-last)/1000);last=now;
 if(hitStop>0){
  hitStop=Math.max(0,hitStop-rawDt);
  accidentAlpha=Math.max(0,accidentAlpha-rawDt*1.4);
  accidentFlash.style.opacity=String(accidentAlpha);
  if(trauma>.01){const s=trauma*trauma;camera.rotation.z+=Math.sin(now*.06)*.012*s;}
  renderer.render(scene,camera);return;
 }
 const dt=rawDt;time+=dt;
 if(arena?.active){arena.tick(dt,time);return}
 if(visit?.active){visit.tick(now,dt,time);return}
 if(joined&&software&&(!$('drawer').hidden||!$('atlas').hidden||!$('people').hidden||!$('dialog').classList.contains('hidden')||!$('strangerChat').classList.contains('hidden')||!$('settingsPanel').classList.contains('hidden')))return;
 let mx=joystick.x+dpadVec.x,mz=joystick.y+dpadVec.y;if(keyboard.has('KeyW')||keyboard.has('ArrowUp'))mz-=1;if(keyboard.has('KeyS')||keyboard.has('ArrowDown'))mz+=1;if(keyboard.has('KeyA')||keyboard.has('ArrowLeft'))mx-=1;if(keyboard.has('KeyD')||keyboard.has('ArrowRight'))mx+=1;
 let length=Math.hypot(mx,mz);
 if(overhead){
  if(joined&&!isUI()&&length>.06){
   mx/=Math.max(1,length);mz/=Math.max(1,length);
   const aSpd=Math.max(55,aerialAlt*1.15);
   aerialPos.x=THREE.MathUtils.clamp(aerialPos.x+(mx*Math.cos(yaw)+mz*Math.sin(yaw))*aSpd*dt,-8750,2250);
   aerialPos.z=THREE.MathUtils.clamp(aerialPos.z+(-mx*Math.sin(yaw)+mz*Math.cos(yaw))*aSpd*dt,-6200,3600);
  }
  length=0;
 }
 walking=joined&&length>.06&&!isUI()&&trials.mode!=='fetch';
 const driving=ride&&isEnclosed(ride.ride);
 const isRunning=walking&&!ride&&(fast||keyboard.has('ShiftLeft')||keyboard.has('ShiftRight'));
 let targetVX=0,targetVZ=0;
 if(walking){
  sitting=false;mx/=Math.max(1,length);mz/=Math.max(1,length);
  const speed=ride?specOf(ride.ride).speed:isRunning?13:4.3;
  targetVX=(mx*Math.cos(yaw)+mz*Math.sin(yaw))*speed;
  targetVZ=(-mx*Math.sin(yaw)+mz*Math.cos(yaw))*speed;
 }
 if(driving){
  const blocked=isUI();
  if(blocked)engine.speed=0;
  const motion=accelerate(engine,dt,blocked?0:-THREE.MathUtils.clamp(mz,-1,1),blocked?0:THREE.MathUtils.clamp(mx,-1,1),specOf(ride.ride).speed,keyboard.has('Space'));
  velX=motion.x;velZ=motion.z;player.root.rotation.y=engine.angle;
  if(camPointer===null&&Math.abs(engine.speed)>.2)yaw=lerpAngle(yaw,engine.angle+Math.PI,1-Math.exp(-dt*5));
  headlight.intensity=(scene.userData.lightLevel||0)*116;
  air.motor(Math.abs(engine.speed),!blocked);
  ride.root.userData.control?.(engine.steer,engine.braking);
  $('speed').hidden=false;
  $('speed').textContent=(engine.speed<0?'R  ':'')+Math.round(Math.abs(engine.speed)*3.6)+' km/h';
 }else{
 // Smooth acceleration & deceleration curve
 if(isUI()||sitting)velX=velZ=0;
 const accel=walking?(ride?7.5:12):14;
 velX+=(targetVX-velX)*(1-Math.exp(-dt*accel));
 velZ+=(targetVZ-velZ)*(1-Math.exp(-dt*accel));
 }
 const curSpeed=Math.hypot(velX,velZ);
 if(joined&&curSpeed>.12){
  let p=player.root.position;
  const spec=ride?specOf(ride.ride):null;
  // Allow smooth driving anywhere unobstructed (streets, plazas, open park aprons) while keeping solid obstacles respected
  const pass=(x,z)=>canMove(x,z,world.obstacles,spec?spec.radius:.65);
  const steps=Math.ceil(curSpeed*dt/.42)||1;
  for(let i=0;i<steps;i++){
   const nx=p.x+velX*dt/steps,nz=p.z+velZ*dt/steps;
   if(driving){
    const sign=Math.sign(engine.speed),reach=ride.ride==='truck'?1.96:1.04;
    const frontX=nx+sign*reach*Math.sin(engine.angle),frontZ=nz+sign*reach*Math.cos(engine.angle);
    if(!pass(nx,nz)||!pass(frontX,frontZ)){
     const tree=hitTreeAt(frontX,frontZ,world.obstacles,spec.radius+.22)||hitTreeAt(nx,nz,world.obstacles,spec.radius+.22);
     const hitKind=tree?'tree':'metal';
     const n=estimateWallNormal(p.x,p.z,pass,.55);
     if(n){
      const b=resolveStaticWall(velX,velZ,n.nx,n.nz,spec.restitution,.22);
      velX=b.vx;velZ=b.vz;
      const fwdX=Math.sin(engine.angle),fwdZ=Math.cos(engine.angle);
      engine.speed=velX*fwdX+velZ*fwdZ;
      if(b.impactSpeed>2.0)triggerImpact(p.x+fwdX*reach*sign,.78,p.z+fwdZ*reach*sign,n.nx,n.nz,b.impactSpeed,hitKind);
     }else{
      if(Math.abs(engine.speed)>2.0)triggerImpact(p.x,.78,p.z,-Math.sin(engine.angle),-Math.cos(engine.angle),Math.abs(engine.speed),hitKind);
      engine.speed=velX=velZ=0;
     }
     break;
    }
    p.x=nx;p.z=nz;continue;
   }
   const hitX=pass(nx,p.z),hitZ=pass(p.x,nz);
   if(hitX)p.x=nx;if(hitZ)p.z=nz;
   if((!hitX||!hitZ)&&!ride&&curSpeed>6&&performance.now()-lastImpactSfx>450){
    const tree=hitTreeAt(nx,nz,world.obstacles,.75);
    if(tree)triggerImpact(tree.x,.6,tree.z,0,1,curSpeed*.55,'tree');
   }
  }
  if(!driving){
  const targetAngle=Math.atan2(velX,velZ);
  const delta=Math.atan2(Math.sin(targetAngle-player.root.rotation.y),Math.cos(targetAngle-player.root.rotation.y));
  turnRate=delta;
  player.root.rotation.y+=delta*Math.min(1,dt*16);
  }
 }else{turnRate*=.82}
 if(jumpVelocity||jumpY>0){jumpY+=jumpVelocity*dt;jumpVelocity-=(jumpVelocity<0?30:21)*dt;if(jumpY<0){jumpY=0;jumpVelocity=0}}
 if(jumpRingT>0){jumpRingT=Math.max(0,jumpRingT-dt*3.2);jumpRing.scale.setScalar(.7+(1-jumpRingT)*2.4);jumpRing.material.opacity=jumpRingT*.72;if(jumpRingT===0)jumpRing.visible=false;}
 if(joined&&shiftLock&&!ride&&!sitting){player.root.rotation.y=yaw+Math.PI;}
 const pos=player.root.position;
 if(!joined){
   const key=[JSON.stringify(profile),Math.round(stageYaw*10)].join('-');
   if(stageDrag===null){
     stageYaw+=stageSpinVel*dt*60;
     stageSpinVel*=Math.pow(.04,dt);
     if(Math.abs(stageSpinVel)<.0005)stageSpinVel=0;
   }
   if(stageBounceVel||stageBounce>0){
     stageBounce+=stageBounceVel*dt;stageBounceVel-=18*dt;
     if(stageBounce<0){stageBounce=0;stageBounceVel=0}
   }
   player.root.rotation.y=stageYaw;
   ringOuter.material.opacity=.34+Math.sin(time*1.8)*.08;
   ringOuter.scale.setScalar(1+Math.sin(time*1.8)*.015);
   if(software&&previewStamp===key)return;
   if(software)renderer.last=-100;
   previewStamp=key;
 }else if(jumpY>0&&atBuilding(pos.x,pos.z,.5)){jumpY=jumpVelocity=0}
 if(ride){
  const rideGround=inAmityTile(pos.x,pos.z)?(amityGroundAt(pos.x,pos.z)??.06):0;
  ride.root.position.set(pos.x,.11+rideGround,pos.z);ride.root.rotation.order='YXZ';
  if(driving){
   const longAccel=THREE.MathUtils.clamp((engine.speed-prevDriveSpeed)/Math.max(.008,dt),-22,22);
   prevDriveSpeed=engine.speed;
   // Spring-damped suspension: squat back on accel (-rotX), dive forward on brake (+rotX), lean on turn (rotZ)
   const pitchT=THREE.MathUtils.clamp(-longAccel*.0042,-.06,.06);
   const rollT=THREE.MathUtils.clamp(-engine.steer*Math.abs(engine.speed)*.0056,-.07,.07);
   vehPitchVel+=((pitchT-vehPitch)*68-vehPitchVel*9.5)*dt;vehPitch+=vehPitchVel*dt;
   vehRollVel+=((rollT-vehRoll)*62-vehRollVel*8.8)*dt;vehRoll+=vehRollVel*dt;
   vehWobbleVel+=((-vehWobble)*90-vehWobbleVel*6.2)*dt;vehWobble+=vehWobbleVel*dt;
   const buzz=Math.sin(time*(18+Math.abs(engine.speed)*1.9))*Math.min(.006,Math.abs(engine.speed)*.0004);
   ride.root.rotation.set(vehPitch+vehWobble*.65+buzz,player.root.rotation.y,vehRoll+vehWobble);
   // Tire-skid dust plumes behind rear wheels when braking hard or drifting with Space
   if((engine.braking||keyboard.has('Space'))&&Math.abs(engine.speed)>3.5&&now-lastSkid>65){
    lastSkid=now;
    const fx=Math.sin(engine.angle),fz=Math.cos(engine.angle),rx=Math.cos(engine.angle),rz=-Math.sin(engine.angle);
    impactFX.dust(pos.x-fx*1.45+rx*.7,.18,pos.z-fz*1.45+rz*.7,.48);
    impactFX.dust(pos.x-fx*1.45-rx*.7,.18,pos.z-fz*1.45-rz*.7,.48);
   }
  }else{
   ride.root.rotation.set(0,player.root.rotation.y,0);
  }
  ride.x=pos.x;ride.z=pos.z;
 }
 if(sipStart&&now-sipStart>1380){item='';sipStart=0}
 const sip=sipStart?Math.max(0,Math.sin((now-sipStart)/1380*Math.PI)):0;
 const stageWave=!joined&&stageWaveUntil>now;
 const speedRatio=isRunning?curSpeed/13:curSpeed/4.3;
 player.update(time,walking||curSpeed>.45,!joined?stageBounce:jumpY,joined?waveUntil>now:stageWave,sitting,item,ride?.ride,sip,isRunning,turnRate,speedRatio,petUntil>now,ride?.root.userData.travel,stumbleT>.15);
 if(activeRoute.length>1){
  wayPaint.opacity=.58+Math.sin(time*4.5)*.22;
  destBeacon.scale.setScalar(1+Math.sin(time*3.2)*.14);
 }for(let i=0;i<residents.length;i++)residents[i].avatar.update(time+i*.7,false,0,Math.floor((time+i*2)%13)===0);
 for(const r of remotes.values()){r.avatar.root.position.lerp(r.target,1-Math.exp(-dt*6));r.avatar.root.rotation.y=lerpAngle(r.avatar.root.rotation.y,r.angle,1-Math.exp(-dt*9));r.avatar.update(time,r.walking,r.jump,r.wave,r.sitting,r.item,r.ride)}
 if(!joined){if(wardrobe){wardrobe.lightSet(stageMood,profile.pet,stageClose);renderer.render(wardrobe.scene,camera)}else{horizon.move(camera.position);renderer.render(scene,camera)}return}
 const p=player.root.position,streamPt=overhead?aerialPos:p;trials.tick(dt,isUI());world.lighting.follow(streamPt);playerBounce.position.set(p.x+Math.sin(yaw)*2.2,p.y+2.15,p.z+Math.cos(yaw)*2.2);scene.userData.marketUpdate?.(time,scene.userData.lightLevel||0);scene.userData.ablockUpdate?.(time);world.leaves(streamPt,overhead,time);world.guards.tick(time);cull(streamPt);
 scene.userData.rest=!trials.mode&&curSpeed<.12&&!walking&&!camPointer&&!jumpY&&!sipStart&&now>waveUntil;
 activity.tick(p,time,dt,phase,remotes,trials.mode==='race'?ride:null);fauna.tick(p,time,dt,phase,driving);hygiene.tick(p,time,dt,phase,msg=>{if(!trials.mode&&!ride&&!isUI())toast(msg)});clubs.tick(dt,time);air.tick(p,time,phase);
 // Apply real 2D SAT / Newtonian impulse collisions across player, traffic cars, parked fleet, walkers & residents
 if(joined&&!isUI()){
  const pSpec=ride?specOf(ride.ride):null;
  const pBody=ride?{
   x:p.x,z:p.z,vx:velX,vz:velZ,angle:player.root.rotation.y,angVel:0,
   mass:pSpec.mass,halfW:pSpec.halfW,halfL:pSpec.halfL,restitution:pSpec.restitution,friction:.32
  }:{
   x:p.x,z:p.z,vx:velX+kbX,vz:velZ+kbZ,mass:PERSON_MASS,radius:PERSON_RADIUS,restitution:.25,friction:.24
  };
  const applyPlayerBody=(res,otherMetallic)=>{
   if(!res)return;
   if(canMove(pBody.x,pBody.z,world.obstacles,pSpec?pSpec.radius:.55)){p.x=pBody.x;p.z=pBody.z;}
   if(ride){
    velX=pBody.vx;velZ=pBody.vz;
    if(driving){
     engine.angle+=pBody.angVel*.08;
     player.root.rotation.y=engine.angle;
     engine.speed=velX*Math.sin(engine.angle)+velZ*Math.cos(engine.angle);
    }
   }else{
    kbX=pBody.vx-velX;kbZ=pBody.vz-velZ;
    const kbMag=Math.hypot(kbX,kbZ);
    if(kbMag>16){kbX*=16/kbMag;kbZ*=16/kbMag;}
    if(res.impactSpeed>1.6){
     stumbleT=Math.min(1,stumbleT+Math.min(1,res.impactSpeed/8));
     stumbleX=-res.nz*Math.min(.42,res.impactSpeed*.05);
     stumbleZ=res.nx*Math.min(.42,res.impactSpeed*.05);
    }
   }
   if(res.impactSpeed>1.1)triggerImpact(res.cx,otherMetallic&&ride?.82:1.05,res.cz,-res.nx,-res.nz,res.impactSpeed,otherMetallic?'metal':'body');
  };
  // 1. Moving traffic vehicles (auto, car, SUV, van, pickup, truck, sportbike, scooter)
  for(const v of activity.traffic){
   if(!v.g.visible||Math.hypot(pBody.x-v.x,pBody.z-v.z)>6.5)continue;
   const hit=ride
    ?testOBBOBB(pBody.x,pBody.z,pBody.angle,pBody.halfW,pBody.halfL,v.x,v.z,v.angle,v.halfW,v.halfL)
    :testCircleOBB(pBody.x,pBody.z,pBody.radius,v.x,v.z,v.angle,v.halfW,v.halfL);
   if(!hit)continue;
   const res=resolveImpulse(pBody,v,hit);
   if(res){
    v.x=Math.max(99,Math.min(1321,v.x));
    if(res.impactSpeed>.9)v.hitTimer=Math.max(v.hitTimer,Math.min(1.6,.45+res.impactSpeed*.08));
    v.g.position.set(v.x,.09,v.z);v.g.rotation.y=v.angle;
    applyPlayerBody(res,true);
   }
  }
  // 2. Parked/drivable fleet vehicles (solid, pushable, spinning with mass ratios!)
  for(const f of activity.fleet){
   if(f===ride||!f.root.visible||Math.hypot(pBody.x-f.x,pBody.z-f.z)>6.5)continue;
   const ang=f.angle??f.root.rotation.y;
   const hit=ride
    ?testOBBOBB(pBody.x,pBody.z,pBody.angle,pBody.halfW,pBody.halfL,f.x,f.z,ang,f.halfW,f.halfL)
    :testCircleOBB(pBody.x,pBody.z,pBody.radius,f.x,f.z,ang,f.halfW,f.halfL);
   if(!hit)continue;
   const res=resolveImpulse(pBody,f,hit);
   if(res){
    f.root.position.set(f.x,.11,f.z);
    applyPlayerBody(res,Boolean(ride));
   }
  }
  // 3. Pedestrian walkers (shoulder bumps, stumble lean, knockback on vehicle impact!)
  for(const w of activity.walkers){
   if(!w.root.visible||Math.hypot(pBody.x-w.phys.x,pBody.z-w.phys.z)>4.2)continue;
   const hit=ride
    ?testCircleOBB(w.phys.x,w.phys.z,w.phys.radius,pBody.x,pBody.z,pBody.angle,pBody.halfW,pBody.halfL)
    :testCircleCircle(pBody.x,pBody.z,pBody.radius,w.phys.x,w.phys.z,w.phys.radius);
   if(!hit)continue;
   const res=ride?resolveImpulse(w.phys,pBody,hit):resolveImpulse(pBody,w.phys,hit);
   if(res){
    w.phys.ox+=w.phys.x-w.root.position.x;w.phys.oz+=w.phys.z-w.root.position.z;
    w.root.position.set(w.phys.x,0,w.phys.z);
    if(res.impactSpeed>1.2){
     w.phys.stumble=Math.min(1,w.phys.stumble+Math.min(1,res.impactSpeed/6));
     w.phys.stX=(ride?res.nz:-res.nz)*.38;w.phys.stZ=(ride?-res.nx:res.nx)*.38;
    }
    applyPlayerBody(ride?{...res,nx:-res.nx,nz:-res.nz}:res,false);
   }
  }
  // 4. Static Garden Walk residents & animated cleaning staff (solid shoulder bumps)
  for(const r of residents){
   if(Math.hypot(pBody.x-r.x,pBody.z-r.z)>4)continue;
   const rBody={x:r.x,z:r.z,vx:0,vz:0,mass:PERSON_MASS,radius:PERSON_RADIUS,restitution:.25,friction:.24,static:true};
   const hit=ride
    ?testCircleOBB(r.x,r.z,PERSON_RADIUS,pBody.x,pBody.z,pBody.angle,pBody.halfW,pBody.halfL)
    :testCircleCircle(pBody.x,pBody.z,pBody.radius,r.x,r.z,PERSON_RADIUS);
   if(!hit)continue;
   const res=ride?resolveImpulse(rBody,pBody,hit):resolveImpulse(pBody,rBody,hit);
   if(res)applyPlayerBody(ride?{...res,nx:-res.nx,nz:-res.nz}:res,false);
  }
  for(const c of hygiene.cleaners){
   if(!c.av.root.visible||Math.hypot(pBody.x-c.x,pBody.z-c.z)>4)continue;
   const cBody={x:c.x,z:c.z,vx:0,vz:0,mass:PERSON_MASS,radius:PERSON_RADIUS,restitution:.25,friction:.24};
   const hit=ride
    ?testCircleOBB(c.x,c.z,PERSON_RADIUS,pBody.x,pBody.z,pBody.angle,pBody.halfW,pBody.halfL)
    :testCircleCircle(pBody.x,pBody.z,pBody.radius,c.x,c.z,PERSON_RADIUS);
   if(!hit)continue;
   const res=ride?resolveImpulse(cBody,pBody,hit):resolveImpulse(pBody,cBody,hit);
   if(res){
    if(canMove(cBody.x,cBody.z,world.obstacles,.48)){c.x=cBody.x;c.z=cBody.z;c.av.root.position.set(c.x,0,c.z);}
    applyPlayerBody(ride?{...res,nx:-res.nx,nz:-res.nz}:res,false);
   }
  }
  // Integrate player knockback decay & stumble lean
  if(!ride&&(Math.hypot(kbX,kbZ)>.08||stumbleT>.01)){
   const nx=p.x+kbX*dt,nz=p.z+kbZ*dt;
   if(canMove(nx,p.z,world.obstacles,.55))p.x=nx;
   if(canMove(p.x,nz,world.obstacles,.55))p.z=nz;
   kbX*=Math.exp(-7.5*dt);kbZ*=Math.exp(-7.5*dt);
   stumbleT=Math.max(0,stumbleT-dt*2.8);
   if(player.body){player.body.rotation.x=stumbleX*stumbleT;player.body.rotation.z=stumbleZ*stumbleT;}
  }else if(player.body&&!ride){
   player.body.rotation.x=0;player.body.rotation.z=0;
  }
 }
 impactFX.tick(dt);
 trauma=Math.max(0,trauma-dt*1.9);
 accidentAlpha=Math.max(0,accidentAlpha-dt*2.4);
 accidentFlash.style.opacity=String(accidentAlpha);
 if(!software&&renderer.shadowMap.enabled&&Math.hypot(lastShadow.x-streamPt.x,lastShadow.z-streamPt.z)>20){
  lastShadow={x:streamPt.x,z:streamPt.z};aimSun(streamPt);renderer.shadowMap.needsUpdate=true
 }
 if(!software&&++frames>=120){
  if(stamp&&now-stamp>4250&&renderer.getPixelRatio()>.89){renderer.setPixelRatio(Math.max(.85,renderer.getPixelRatio()*.87));renderer.setSize(innerWidth,innerHeight)}
  stamp=now;frames=0
 }
 const covered=atBuilding(p.x,p.z,1.1);
 if(eyes&&!overhead&&!ride&&!sitting&&trials.mode!=='fetch'){
  player.root.visible=player.shadow.visible=false;
  const bob=Math.min(1,curSpeed/3)*Math.sin(time*(isRunning?14:10))*.026;
  camera.position.set(p.x,player.body.position.y+1.72+bob,p.z);
  camera.rotation.set(Math.max(-1.16,Math.min(1.11,-pitch*1.53)),yaw,0,'YXZ');
  const eyeFov=coarse?75:68;
  if(camera.fov!==eyeFov){camera.fov=eyeFov;camera.updateProjectionMatrix()}
 }else if(trials.mode==='fetch'){
  camera.position.set(p.x+2.45,2.85,p.z+3.45);
  camera.lookAt(p.x-.18,.48,p.z-3.75);
 }else if(overhead){
  const dist=aerialAlt,angPitch=THREE.MathUtils.clamp(pitch,0.18,1.35);
  camera.position.set(aerialPos.x+Math.sin(yaw)*dist*Math.cos(angPitch),dist*Math.sin(angPitch)+18,aerialPos.z+Math.cos(yaw)*dist*Math.cos(angPitch));
  camera.lookAt(aerialPos.x,6,aerialPos.z);
 }else{
 const spec=ride?specOf(ride.ride):null;
 const targetGround=stepHeightAt(p.x,p.z)??amityGroundAt(p.x,p.z)??.06;
 camGroundY+=(targetGround-camGroundY)*Math.min(1,dt*12);
 const distance=spec?Math.max(spec.camDist*(driving?.66:1),camDistance):covered?Math.min(5.3,camDistance):camDistance;
 const slOff=shiftLock&&!ride?1.05:0;
 const rx=Math.cos(yaw)*slOff,rz=-Math.sin(yaw)*slOff;
 desired.set(p.x+rx+Math.sin(yaw)*distance*Math.cos(pitch),p.y+camGroundY+(spec?.enclosed?2.45:1.91)+Math.sin(pitch)*distance,p.z+rz+Math.cos(yaw)*distance*Math.cos(pitch));
 // Lower the view beneath the ceiling when walking through a parking bay.
 if(covered)desired.y=2.73;else desired.y=Math.max(1.02+camGroundY,desired.y);
 // Prevent the camera from entering a wall, lift core, column or pond.
 for(let step=1;step<=14;step++){const frac=step/14;const cx=p.x+(desired.x-p.x)*frac,cz=p.z+(desired.z-p.z)*frac;if(!canMove(cx,cz,world.obstacles,.15)||(!covered&&atBuilding(cx,cz,-.15))){const f=Math.max(.16,(step-1)/14);desired.x=p.x+(desired.x-p.x)*f;desired.z=p.z+(desired.z-p.z)*f;break;}}
 camPos.copy(camera.position).lerp(desired,1-Math.exp(-dt*9));if(covered)camPos.y=Math.min(camPos.y,3.19);camera.position.copy(camPos);
 const baseFov=innerWidth<650?66:58;
 const targetFov=baseFov+(spec?.enclosed?Math.min(9,curSpeed*.32):spec?.motor?5:isRunning?4:0);
 if(Math.abs(targetFov-camera.fov)>.05){curFov=camera.fov+(targetFov-camera.fov)*Math.min(1,dt*6);camera.fov=curFov;camera.updateProjectionMatrix()}
 look.set(p.x-Math.sin(yaw)*3+velX*.05,1.29+camGroundY+jumpY*.35+(covered?0:Math.max(0,-pitch)*8),p.z-Math.cos(yaw)*3+velZ*.05);camera.lookAt(look);
 }
 if(trauma>.01){
  const shake=trauma*trauma;
  camera.rotation.x+=Math.sin(time*47)*.048*shake;
  camera.rotation.y+=Math.cos(time*53)*.042*shake;
  camera.rotation.z+=Math.sin(time*61)*.036*shake;
 }
 horizon.move(camera.position);renderer.render(scene,camera);

 if(collecting)trail(p);
 if(++frame%(software?1:5)===0){
   drawMap(getStrangers());near=findNearby();syncStrangerUI();
   const action=trials.mode==='fetch'?'':ride?'Park':sitting?'Stand':near?.type==='sketch'?'Collect':near?.type==='city'?'Stamp':near?.type==='game'?'Play':near?.type==='arena'?'Battle Arena':near?.type==='uno'?'Play UNO':near?.type==='ludo'?'Play Ludo':near?.type==='hideseek'?'Hide & Seek':near?.type==='hs_tag'?'Tag!':near?.type==='entrance'?'Enter':near?.type==='bin'?(item?'Toss trash':'Dustbin'):near?.type==='pet'?(near.petRef?.follow?'Stay':'Pet'):near?.type==='shop'?'Shop':near?.type==='bench'?'Sit':(near?.type==='ride'||near?.type==='traffic_ride'||near?.type==='parked_ride')?(near?.type==='ride'?'Ride':'Drive'):(near&&near.type!=='stranger'&&near.type!=='player')?'Meet':'';
   const use=$('interact');use.hidden=!action;
   if(use.getAttribute('aria-label')!==action){
    use.querySelector('small').textContent=action;use.setAttribute('aria-label',action);
   }
   const d=q=>Math.hypot(q.x-p.x,q.z-p.z);
   const close=landmarks.reduce((a,b)=>d(a)<d(b)?a:b);
   let loc=d(close)>(close.isHero?120:24)||atBuilding(p.x,p.z,1)?(p.x<0||p.x>1365||p.z<0||p.z>1060?'New Town · '+close.name:buildings.reduce((a,b)=>d(a)<d(b)?a:b).name):close.name;
   if(near?.type==='entrance')loc=near.b.name+' · '+near.b.family;
   if($('location').textContent!==loc){$('location').textContent=loc;if($('rbxLoc'))$('rbxLoc').textContent=loc;}
 }
}
function lerpAngle(a,b,t){let d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*t;}
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);if(joined)gameCamera();else viewProfile()});if(software)requestAnimationFrame(animate);else renderer.setAnimationLoop(animate);
