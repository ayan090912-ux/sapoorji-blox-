import * as T from 'three';
import {course,startLine,crossed} from './driving.js';
const $=id=>document.getElementById(id);
const readBest=id=>{try{return Number(localStorage.getItem('town.best.'+id))||0}catch{return 0}};
function record(id,n,lower=false){
 const old=readBest(id);
 const best=old&&(lower?old<n:old>n)?old:n;
 try{localStorage.setItem('town.best.'+id,String(best))}catch{}
 return best;
}

export function challenges({scene,player,fauna,fleet,drive,go,sfx,toast,resetView}){
 const p=player.root.position,bar=$('trial'),label=$('objective'),meter=$('power'),throwBtn=$('throwBall');
 const green=new T.MeshBasicMaterial({color:'#a4ffcd',toneMapped:false});
 const amber=new T.MeshBasicMaterial({color:'#ffb460',toneMapped:false});
 const graphite=new T.MeshStandardMaterial({color:'#1d2532'});
 const race=new T.Group();scene.add(race);race.visible=false;
 const gates=course.map(([x,z],i)=>{
  const gate=new T.Group();race.add(gate);gate.position.set(x,.13,z);
  const beam=(y,z,h,w,m)=>{
   const b=new T.Mesh(new T.BoxGeometry(.19,h,w),m);
   gate.add(b);b.position.set(0,y,z);
  };
  for(const side of [-1,1]){
   beam(1.92,side*3.35,3.84,.18,graphite);
   for(let j=0;j<5;j++)beam(.46+.7*j,side*3.35,.38,.23,green);
  }
  beam(3.96,0,.23,6.92,i===course.length-1?amber:green);
  beam(.02,0,.035,6.7,green);
  if(i===course.length-1)for(let j=0;j<16;j++)beam(3.7,(j-7.5)*.4,.28,.4,j%2?graphite:amber);
  return gate;
 });
 const ball=new T.Mesh(new T.SphereGeometry(.133,16,12),amber);
 const target=new T.Mesh(new T.RingGeometry(.76,.96,48),green);
 target.rotation.x=-Math.PI/2;scene.add(ball,target);
 target.visible=ball.visible=false;
 let mode='',clock=0,index=0,points=0,pet=null,flight=null,goal=0,charge=0;
 const prev=new T.Vector3();
 const result=$('trialResult');
 function finish(title,detail){
  const last=mode;cancel();$('resultName').textContent=title;$('resultStats').textContent=detail;
  $('retryTrial').onclick=()=>{result.close();start(last)};
  result.showModal();sfx.play('star');
 }
 function cancel(){
  if(pet)pet.fetchTo=null;
  pet=null;flight=null;mode='';bar.hidden=true;
  race.visible=ball.visible=target.visible=false;
 }
 function nextThrow(){
  goal=[.55,.79,.38,.66,.87][index];
  target.visible=true;target.position.set(711,.246,555-(3+goal*11));
  meter.style.setProperty('--goal',goal*100+'%');
  label.textContent='Fetch  '+(index+1)+'/5  ·  '+points+' pts';
  charge=0;clock=0;flight=null;meter.hidden=throwBtn.hidden=false;
 }
 function start(id){
  cancel();resetView();index=points=clock=0;
  if(id==='race'){
   const car=fleet.find(v=>v.ride===$('vehiclePick').value);
   car.x=startLine.x;car.z=startLine.z;car.root.rotation.y=-Math.PI/2;
   drive(car);prev.copy(p);
   gates.forEach(g=>g.visible=true);race.visible=true;
   meter.hidden=throwBtn.hidden=true;
   toast('Drive through the arches · Missed gate +3s');
  }else{
   go({x:711,z:555,yaw:0});player.root.rotation.y=Math.PI;
   pet=fauna.call(Number($('petPick').value),p);
   for(const a of [...fauna.dogs,...fauna.cats])if(a!==pet&&a.follow){a.follow=false;a.stay=true}
   nextThrow();toast('Throw when the marker crosses the green band');
  }
  mode=id;bar.hidden=false;
 }
 function toss(){
  if(mode!=='fetch'||flight)return;
  const dist=3+charge*11;
  flight={elapsed:0,dist,returning:false};
  ball.visible=true;throwBtn.hidden=meter.hidden=true;
  sfx.play('jump');label.textContent=pet.name+' is chasing the ball';
 }
 throwBtn.onclick=toss;
 $('quitTrial').onclick=()=>{cancel();toast('Back to free roam')};
 $('runRace').onclick=()=>{$('gameList').close();start('race')};
 $('runFetch').onclick=()=>{$('gameList').close();start('fetch')};
 function tick(dt,blocked){
  if(!mode||blocked)return;
  if(mode==='race'){
   if(p.distanceTo(prev)>12){cancel();return}
   if(p.distanceTo(prev)>.001||clock>0)clock+=dt;
   if(clock>100){finish('Time up',points+' of 9 gates · Try again');return}
   const hit=crossed(prev,p,course[index]);
   if(hit!==null){
    gates[index++].visible=false;
    if(hit){points++;sfx.play('star')}else{clock+=3;sfx.play('horn');toast('Missed gate  +3s')}
    if(index===course.length){
     const best=record('race',clock,true);
     finish('Boulevard Sprint',points+'/9 gates · '+clock.toFixed(2)+' s · Best '+best.toFixed(2)+' s');
     return;
    }
   }
   prev.copy(p);
   const [x,z]=course[index],delta=p.z-z;
   const hint=p.x<x?'Turn back':Math.abs(delta)<2?'Straight':delta>0?'Right ↗':'↖ Left';
   label.textContent='Gate '+(index+1)+'/9  ·  '+hint+'  '+Math.ceil(Math.abs(p.x-x))+' m  ·  '+clock.toFixed(1)+' s';
   return;
  }
  clock+=dt;
  if(!flight){
   charge=.5-.5*Math.cos(clock*(2.6+index*.43));
   $('needle').style.left=charge*100+'%';return;
  }
  flight.elapsed+=dt;
  if(flight.elapsed>12){
   // Recover if an obstacle blocked the companion's route.
   pet.fetchTo=null;pet=fauna.call(Number($('petPick').value),p);
   ball.visible=false;nextThrow();toast('Ball out of reach · Throw again');return;
  }
  const swing=Math.sin(Math.PI*Math.min(1,flight.elapsed/.49));
  player.bones.upperArmR.rotation.x-=1.38*swing;
  player.bones.forearmR.rotation.x-=.44*swing;
  const u=Math.min(1,flight.elapsed/.8),z=555-flight.dist;
  if(!flight.returning){
   ball.position.set(711-.21*(1-u),.29+.92*(1-u)+6.4*u*(1-u),555-flight.dist*u);
   pet.fetchTo={x:711,z};
   if(u===1&&Math.hypot(pet.x-711,pet.z-z)<.64){
    flight.returning=true;pet.fetchTo={x:711,z:553.55};
    const gain=Math.max(0,100-Math.round(Math.abs(target.position.z-z)*30));
    points+=gain;sfx.play('pet');label.textContent='+'+gain+'  ·  '+points+' pts';
   }
  }else{
   pet.head.localToWorld(ball.position.set(0,-.06,pet.kind==='dog'?.32:.19));
   if(Math.hypot(pet.x-711,pet.z-553.55)<.56){
    pet.fetchTo=null;pet.heartT=1;ball.visible=false;
    if(++index===5)finish('Fetch with '+pet.name,points+'/500 points · Best '+record('fetch',points));
    else nextThrow();
   }
  }
 }
 return {tick,cancel,toss,get mode(){return mode}};
}
