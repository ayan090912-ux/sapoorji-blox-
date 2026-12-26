import {floorMap} from './floorMap.js';
import {resident,view,walkPath,turn,smooth} from './inhabit.js';
import {cabin,stairwell,levelName} from './circulation.js';
import {gymPlan} from './gym.js';
import {plan,high,access,gardenLevel} from './plans.js';
import {interior,placeCamera} from './interior.js';
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const storey=(b,f)=>!f?'Ground':f>b.floors?'Terrace':'Floor '+pad(f)+(f===gardenLevel(b)?' · Sky garden':'');
const gap=(p,t)=>Math.hypot(p.x-t.x,p.z-t.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function button(name,fn,parent,cls=''){
 const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=name;el.onclick=fn;parent.appendChild(el);return el
}
export function visits({canvas,renderer,software,world,scene,camera,horizon,player,book,phase,reset}){
 let q=null,p,layer,transport,trip,drag,walkTime=0,oldFov,original,route=null,workout=null,activity=null,first=false,zoom=4.15;
 const actor=resident(player),quiet=matchMedia('(prefers-reduced-motion: reduce)');
 let reduced=quiet.matches;
 const motion=$('travelMotion');
 motion.hidden=!reduced;
 motion.onclick=()=>{reduced=!reduced;motion.textContent=reduced?'Enable rides':'Reduce motion'};
 const travelUI=$('rideFX');
 function release(){
  actor.detach();layer?.dispose();layer=null;trip?.stage?.dispose();trip=null;route=null;workout=null;activity=null;
  panel.classList.remove('inTransit');panel.querySelector('nav').hidden=true;$('planZoom').hidden=true;$('useDoor').hidden=true;
  $('toggleRooms')?.setAttribute('aria-expanded','false');if($('toggleRooms'))$('toggleRooms').textContent='Rooms ▾';$('togglePlan')?.setAttribute('aria-pressed','false');
 }
 function toggleView(){first=!first;p.first=first;$('viewInside').textContent=first?'Follow camera':'First person'}
 $('viewInside').onclick=toggleView;
 if($('toggleRooms'))$('toggleRooms').onclick=()=>{
  const nav=panel.querySelector('nav');const open=nav.hidden;nav.hidden=!open;
  $('toggleRooms').setAttribute('aria-expanded',String(open));
  $('toggleRooms').textContent=open?'Rooms ▴':'Rooms ▾';
 };
 if($('togglePlan'))$('togglePlan').onclick=()=>{
  const map=$('planZoom');const open=map.hidden;map.hidden=!open;
  $('togglePlan').setAttribute('aria-pressed',String(open));
 };
 canvas.addEventListener('wheel',e=>{if(q&&!trip){zoom=clamp(zoom+e.deltaY*.005,1.5,5.6);p.zoom=zoom;e.stopImmediatePropagation();e.preventDefault()}},{passive:false,capture:true});
 const panel=$('visit'),padMap=$('planMap'),menu=$('destinations'),keys=new Set();

 function stop(){keys.clear();drag=null;}
 function load(b,floor=0,unit=0,spawn){
  release();transport=null;stop();
  q=unit==='gym'?gymPlan(b):plan(b,floor,unit);
  p={...q.start,bob:0,pitch:-.21,zoom,first,jump:0,vy:0,...spawn};p.facing=p.yaw+Math.PI;
  if(q.gym)unit=0;
  if(!q.clear(p.x,p.z))Object.assign(p,q.start);
  if(!software&&!q.roof)layer=interior(q,phase());
  $('visitName').textContent=b.name+'  /  '+(b.family|| (b.t===3?'Recreation':'Market'));
  $('level').textContent=q.gym?'Community gym · Game amenity':storey(b,floor)+(unit?'   /   '+(b.cluster?'Flat '+pad(floor)+pad(unit):(q.areas.find(r=>r.name==='Showroom'||r.name==='Lounge')?.name||q.targets.find(t=>t.kind==='room')?.name||b.name)):'');
  $('visit').dataset.zone=q.gym?'gym':q.roof?'terrace':unit?'apartment':floor?'landing':'ground';
  $('rideFX').hidden=true;$('floorSelect').hidden=true;
  $('leaveFlat').hidden=!unit;$('saveThis').hidden=!unit||!b.cluster;
  $('saveThis').textContent=book().current()?.b===b&&book().current()?.unit===unit&&book().current()?.floor===floor?'My flat':'Save as home';
  menu.replaceChildren();
  for(const t of q.targets){
   const el=button(t.kind==='flat'&&b.cluster?'Flat '+t.name:t.name,()=>use(t,true),menu,t.kind);
   el.dataset.target=t.name;
   if(t.kind==='flat'&&book().current()?.b===b&&book().current()?.floor===floor&&book().current()?.unit===t.id)el.classList.add('mine')
  }
  menu.scrollLeft=0;updateUI()
 }
 function enter(b){
  if(q)return;
  original=player.root.position.clone();oldFov=camera.fov;reset();
  document.getElementById('game').classList.add('visiting');
  panel.hidden=false;player.root.visible=false;player.shadow.visible=false;
  load(b)
 }
 function leave(){
  if(!q)return;
  const {b}=q;release();actor.release();q=null;transport=null;stop();panel.hidden=true;
  $('game').classList.remove('visiting');player.root.visible=true;player.shadow.visible=true;
  player.root.position.copy(original);camera.fov=oldFov;camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;scene.userData.rest=false;reset(b)
 }
 function back(){
  const {b,floor,unit}=q;
  if(q.gym){load(b);return}
  if(unit){
   const t=plan(b,floor).targets.find(t=>t.kind==='flat'&&t.id===unit);
   load(b,floor,0,{x:t.x,z:t.z,yaw:t.yaw+Math.PI});
  }else if(q.roof)load(b,b.floors);
  else if(floor)load(b);
  else leave()
 }
 function use(t,quick=false){
  if(!q||trip||transport||!t)return;
  const {b,floor}=q;
  if(workout){workout=null;load(b,0,'gym');if(t.kind!=='run')use(t,quick);return}
  if(activity){activity=null;p.y=0;if(t.kind===activity?.kind)return}
  if(quick&&gap(t,p)>.16&&!reduced&&route?.target!==t){
   const path=walkPath(q,p,t);
   if(path.length){route={path,target:t};panel.querySelector('nav').hidden=true;$('toggleRooms')?.setAttribute('aria-expanded','false');if($('toggleRooms'))$('toggleRooms').textContent='Rooms ▾';stop();updateUI();return}
  }
  route=null;
  if(quick){p.x=t.x;p.z=t.z;p.yaw=t.yaw;p.facing=p.yaw+Math.PI;p.pitch=-.21}
  if(t.kind==='bed'){
   activity={kind:'bed',label:'Sleeping · Resting',at:performance.now()};
   p.y=.35;stop();updateUI();return
  }
  if(t.kind==='sofa'){
   activity={kind:'sofa',label:'Relaxing on sofa',at:performance.now()};
   p.y=0;stop();updateUI();return
  }
  if(t.kind==='desk'){
   activity={kind:'desk',label:'Studying / Working',at:performance.now()};
   p.y=0;stop();updateUI();return
  }
  if(t.kind==='kitchen'){
   activity={kind:'kitchen',label:'Making fresh chai & snacks',at:performance.now()};
   stop();updateUI();return
  }
  if(t.kind==='bath'){
   activity={kind:'bath',label:'Freshening up',at:performance.now()};
   stop();updateUI();return
  }
  if(t.kind==='wardrobe'){
   const sp=$('settingsPanel');if(sp)sp.classList.remove('hidden');
   stop();updateUI();return
  }
  if(t.kind==='gym'){load(b,0,'gym');return}
  if(t.kind==='lobby'){load(b);return}
  if(t.kind==='run'){
   p.x=t.x;p.z=-1.71;p.y=.308;p.yaw=0;p.facing=Math.PI;p.pitch=-.22;
   workout={t,at:performance.now()};stop();return
  }
  if(t.kind==='flat')load(b,floor,t.id);
  else if(t.kind==='back')back();
  else if(t.kind==='outside')leave();
  else if(t.kind==='room')updateUI();
  else{
   stop();transport=t;
   $('floorSelect').hidden=false;$('service').textContent=b.name+' · '+t.name;
   const group=$('levels');group.replaceChildren();
   for(let i=0;i<=b.floors+(t.kind==='stairs'?1:0);i++){
    const el=button(i===0?'G':i>b.floors?'Terrace':pad(i),()=>travel(i),group);
    el.disabled=i===floor;el.dataset.floor=i;el.setAttribute('aria-label',storey(b,i));
    if(i&&i===gardenLevel(b))el.classList.add('garden')
   }
   $('walkStairs').hidden=t.kind!=='stairs';
   $('serviceNote').textContent=(high(b)?'07 · Sky garden. ':'')+(t.kind==='lift'?'Choose a floor to board. Stairs serve the terrace.':'Choose a landing for a guided climb, or take the stairs yourself.');
  }
 }
 function cancel(){transport=null;$('floorSelect').hidden=true;stop()}
 function travel(dest,manual=false){
  if(!transport)return;
  const t=transport,stairs=t.kind==='stairs',from=q.floor,top=q.b.floors+1,to=dest??(from<top?from+1:from-1);
  trip={from,to,t,stairs,level:from,top,elapsed:0,lane:0,look:0,pitch:0,down:from>to,
   duration:4.08+Math.sqrt(Math.abs(to-from))*1.12,manual,paused:manual,stage:null};
  cancel();actor.detach();layer?.dispose();layer=null;
  if(!software)trip.stage=stairs?stairwell(top):cabin(top);
  panel.classList.add('inTransit');panel.querySelector('nav').hidden=true;$('planZoom').hidden=true;$('useDoor').hidden=true;
  $('pauseTrip').hidden=!stairs||manual;$('endTrip').hidden=!stairs;$('skipTrip').hidden=manual;
  $('pauseTrip').textContent='Pause';$('skipTrip').textContent=stairs?'Go to selected floor':'Skip ride';
  $('rideHint').textContent=stairs?'W up · S down · E to step off at a landing':'Drag to look around · P to change view';
  $('rideBar').style.width='0%';travelUI.hidden=false;
  if(reduced&&!manual)arrive(to)
 }
 function arrive(dest){
  if(!trip)return;
  const {t}=trip,a=plan(q.b,dest).targets.find(v=>v.kind===t.kind&&v.id===t.id);
  const spawn=a?{x:a.x,z:a.z,yaw:a.yaw+Math.PI}:undefined;
  if(dest===q.b.floors+1&&spawn){spawn.yaw=a.x<0?-Math.PI*.46:Math.PI*.46;spawn.z+=.43}
  load(q.b,dest,0,spawn)
 }
 function stepOff(){
  if(!trip?.stairs)return;
  const f=Math.round(trip.level);
  if(Math.abs(trip.level-f)<.087)arrive(f);
  else {trip.to=f;trip.paused=trip.manual=false;$('skipTrip').hidden=false}
 }
 $('walkStairs').onclick=()=>travel(undefined,true);
 $('endTrip').onclick=stepOff;
 $('skipTrip').onclick=()=>{if(trip)arrive(trip.to)};
 $('pauseTrip').onclick=()=>{if(trip){trip.paused=!trip.paused;$('pauseTrip').textContent=trip.paused?'Resume':'Pause'}};
 function ride(dt,time){
  const t=trip,{stairs,top}=t;
  const name=n=>n===top?'Terrace':n===0?'Ground':'Floor '+levelName(n,top);
  const held=(...k)=>k.some(v=>keys.has(v))?1:0;
  let at,progress;
  if(stairs){
   const input=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
   if(input&&!t.paused){t.paused=true;$('pauseTrip').textContent='Resume'}
   const dir=t.paused?input:Math.sign(t.to-t.level);
   t.lane=clamp(t.lane+(held('KeyA')-held('KeyD'))*dt*.65,-.43,.43);
   t.running=!!held('ShiftLeft','ShiftRight')||!t.paused;
   const step=dt*(t.running?.394:.247),prev=t.level;
   t.level=clamp(t.level+dir*step,0,top);
   if(dir)t.down=dir<0;
   if(!t.paused&&(t.to-prev)*(t.to-t.level)<=0){arrive(t.to);return}
   t.moving=t.level!==prev;
   const near=Math.round(t.level),here=Math.abs(t.level-near)<.087;
   at=here?name(near):name(t.down?Math.ceil(t.level):Math.floor(t.level))+(t.down?' ↓ ':' ↑ ')+name(t.down?Math.floor(t.level):Math.ceil(t.level));
   $('endTrip').textContent=here?'Enter '+name(near):'Stop at '+name(near);
   progress=t.level/top
  }else{
   t.elapsed+=dt;if(t.elapsed>=t.duration){arrive(t.to);return}
   progress=smooth((t.elapsed-1.98)/(t.duration-3.96));
   at=t.elapsed<1.2?'Boarding':t.elapsed<1.98?'Doors closing':t.elapsed>t.duration-1.94?'Arriving · '+name(t.to):name(Math.round(t.from+(t.to-t.from)*progress))+(t.to>t.from?' ↑ ':' ↓ ')+name(t.to)
  }
  t.look+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.7;
  $('progressText').textContent=t.t.name+'   /   '+at;$('rideBar').style.width=(100*progress)+'%';
  if(software){
   const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   g.fillStyle='#233632';g.fillRect(0,0,w,h);g.fillStyle='#ecd8ae';
   if(stairs){for(let j=0;j<12;j++)g.fillRect(w*.28+j*w*.038,h*.72-j*h*.033,w*.039,h*.038);g.beginPath();const k=1+(t.level%1)*10;g.arc(w*.28+k*w*.038,h*.676-k*h*.033,10,0,7);g.fill()}
   else{g.fillRect(w*.4,h*(.61-progress*.34),w*.2,h*.14)}
  }else t.stage.draw(renderer,t,p,actor,time)
 }
 function nearest(){
  return q.targets.filter(t=>t.kind!=='room'&&gap(p,t)<1.27).sort((a,b)=>gap(p,a)-gap(p,b))[0]
 }
 function updateUI(){
  if(workout){
   $('insideName').textContent='Running · '+Math.floor((performance.now()-workout.at)/1000)+' s';
   $('useDoor').hidden=false;$('useDoor').textContent='E  ·  Step off';return
  }
  if(activity){
   const sec=Math.floor((performance.now()-activity.at)/1000);
   $('insideName').textContent=activity.label+(sec>0?' · '+sec+' s':'');
   $('useDoor').hidden=false;$('useDoor').textContent='E  ·  Stand up / Stop';return
  }
  if(route){
   $('insideName').textContent='Walking to '+route.target.name;
   $('useDoor').hidden=false;$('useDoor').textContent='E  ·  Stop walking';return
  }
  const here=q.areas.find(a=>Math.abs(p.x-a.x)<=a.w/2&&Math.abs(p.z-a.z)<=a.d/2);
  const label=here?.name||(q.gym?'Gym':q.roof?'Rooftop':q.unit?'Passage':!q.floor?(q.b.cluster?'Parking lobby':'Foyer'):q.floor===gardenLevel(q.b)?'Sky garden':'Landing');
  if($('insideName').textContent!==label)$('insideName').textContent=label;
  const t=nearest();$('useDoor').hidden=!t;
  if(t)$('useDoor').textContent='E  ·  '+(t.kind==='flat'?'Open ':'')+t.name;
  for(const el of menu.children)el.classList.toggle('current',el.dataset.target===label||el.dataset.target===t?.name);
 }
 function key(e,down){
  if(!q||$('homePanel').open||e.ctrlKey||e.metaKey)return;
  if(!down){keys.delete(e.code);return}
  if(e.key==='Tab')return;
  if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.code==='Escape'&&!e.repeat){
   if(transport)cancel();else if(trip)arrive(trip.stairs?Math.round(trip.level):trip.from);else if(route)route=null;else if(workout)load(q.b,0,'gym');else back();
   return
  }
  if(transport)return;
  if(e.code==='KeyP'&&!e.repeat){toggleView();return}
  if(e.code==='KeyE'&&!e.repeat){interact();return}
  if(e.code==='Space'&&!e.repeat&&!trip&&!workout&&p.jump===0){p.vy=3.09;return}
  if(e.code==='KeyG'&&!e.repeat)p.waveEnd=performance.now()+1450;
  else keys.add(e.code)
 }
 window.addEventListener('keydown',e=>key(e,true),true);window.addEventListener('keyup',e=>key(e,false),true);
 window.addEventListener('blur',stop);
 canvas.addEventListener('pointerdown',e=>{
  if(!q)return;e.stopImmediatePropagation();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(!q||drag?.id!==e.pointerId)return;
  e.stopImmediatePropagation();
  if(trip){trip.look-=(e.clientX-drag.x)*.006;trip.pitch=clamp(trip.pitch-(e.clientY-drag.y)*.005,-.93,.8)}
  else{p.yaw-=(e.clientX-drag.x)*.006;p.pitch=clamp(p.pitch-(e.clientY-drag.y)*.005,-1.18,1.15)}
  drag.x=e.clientX;drag.y=e.clientY
 },true);
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null});
 for(const el of $('insideMove').children){
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys.add(el.dataset.key)};
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>keys.delete(el.dataset.key)
 }
 $('exitBuilding').onclick=leave;$('leaveFlat').onclick=back;$('useDoor').onclick=interact;
 function interact(){
  if(trip){if(trip.stairs)stepOff();return}
  if(route){route=null;return}
  if(workout){load(q.b,0,'gym');return}
  if(activity){activity=null;p.y=0;updateUI();return}
  use(nearest())
 }
 $('cancelFloor').onclick=cancel;
 $('saveThis').onclick=()=>{const a={b:q.b,floor:q.floor,unit:q.unit};leave();book().choose(a)};
 $('planZoom').onclick=()=>panel.classList.toggle('expanded');
 function drawMap(cv,large){
  if(q.unit&&q.b.cluster&&!q.gym)return floorMap(cv,q,p);
  const g=cv.getContext('2d'),W=cv.width,H=cv.height,k=Math.min((W-30)/q.w,(H-34)/(q.d+(q.unit?1.44:0)));
  g.resetTransform();g.fillStyle='#12221fea';g.fillRect(0,0,W,H);g.translate(W/2,H/2-(q.unit?.68*k:0));g.scale(k,k);
  const rect=(x,z,w,d,c)=>{g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)};
  rect(0,0,q.w,q.d,'#c9c4ad');
  if(q.unit){const balc=q.targets.find(t=>t.kind==='room'&&t.name==='Balcony');if(balc)rect(balc.x,q.d/2+.9,3.5,1.88,'#ceb493');}
  for(const r of q.areas)rect(r.x,r.z,r.w-.05,r.d-.06,'#eae1cd');
  for(const s of q.solids)rect(s.x,s.z,s.w,s.d,'#505950');
  const fs=large?Math.min(.34,23/k):Math.min(.38,18/k);
  for(const t of q.targets){
   const room=t.kind==='room';
   if(!room)rect(t.x,t.z,.31,.31,'#9e5f2a');
   if(large||!room){g.fillStyle='#14261f';g.textAlign='center';g.font='bold '+fs+'px system-ui';g.fillText(t.name,t.x,t.z-.26,1.88)}
  }
  g.translate(p.x,p.z);g.rotate(-p.yaw);
  g.fillStyle='#0c744f';g.beginPath();g.moveTo(0,-.42);g.lineTo(-.24,.26);g.lineTo(0,.16);g.lineTo(.24,.26);g.closePath();g.fill();
 }
 function tick(now,dt,time){
  if(!q)return;
  if(trip){ride(dt,time);return}
  const held=(...codes)=>codes.some(k=>keys.has(k))?1:0;
  let dx=held('KeyD')-held('KeyA'),dz=held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
  if(dx||dz){route=null;if(activity){activity=null;p.y=0}}
  p.moving=p.running=false;p.wave=now<p.waveEnd;p.sitting=!!activity&&['sofa','desk','bed'].includes(activity.kind);
  if(!transport){
   p.yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.94;
   p.pitch=clamp(p.pitch+(held('KeyR')-held('KeyF'))*dt*1.45,-1.23,1.01);
   if(p.vy||p.jump){
    p.vy-=dt*10.5;p.jump=Math.max(0,p.jump+p.vy*dt);if(!p.jump)p.vy=0
   }
   const x0=p.x,z0=p.z;
   if(workout){p.moving=p.running=true}
   else if(route){
    let stride=dt*3.35;
    while(stride>0&&route.path.length){
     const a=route.path[0],dist=gap(p,a),step=Math.min(stride,dist);
     if(dist>.001){p.x+=(a.x-p.x)*step/dist;p.z+=(a.z-p.z)*step/dist}
     if(dist<=stride+.0001)route.path.shift();
     stride-=step
    }
    if(!route.path.length){
     const t=route.target;route=null;use(t,true);return
    }
   }else{
    p.running=!!held('ShiftLeft','ShiftRight');
    const stride=dt*(p.running?4.3:2.27)/Math.max(1,Math.hypot(dx,dz)),steps=Math.ceil(stride/.07)||1;
    for(let j=0;j<steps;j++){
     const x=p.x+(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))*stride/steps;
     const z=p.z+(dz*Math.cos(p.yaw)-dx*Math.sin(p.yaw))*stride/steps;
     if(q.clear(x,p.z))p.x=x;if(q.clear(p.x,z))p.z=z
    }
   }
   if(Math.hypot(p.x-x0,p.z-z0)>.0001){
    p.moving=true;const f=Math.atan2(p.x-x0,p.z-z0);
    p.facing=turn(p.facing,f,dt*14);if(route)p.yaw=turn(p.yaw,f+Math.PI,dt*8)
   }
   if(p.moving)walkTime+=dt;
   p.bob=p.moving?.024*Math.sin(walkTime*11):0;updateUI()
  }
  const mapOnly=software&&!q.roof;
  if(mapOnly){padMap.hidden=true;drawMap(canvas,true);return}
  padMap.hidden=$('planZoom').hidden;
  if(!padMap.hidden)drawMap(padMap,panel.classList.contains('expanded'));
  const eye=view(q,p);
  if(q.unit||q.roof){
   placeCamera(camera,q,eye);horizon.move(camera.position);world.leaves(original);
   if(software){renderer.last=-100;scene.userData.rest=false}
   else if(q.roof)actor.pose(scene,p,time,q.b);
   renderer.render(scene,camera)
  }else renderer.clear();
  if(layer){actor.pose(layer.scene,p,time);layer.draw(renderer,eye,time)}
 }
 return {enter,tick,get active(){return !!q}}
}
