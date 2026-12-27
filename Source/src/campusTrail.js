// Optional, local-only architecture walk. The location is the in-game avatar,
// never a pupil roster, private address or the device GPS.
import {campuses} from './campusWalk.js';
const cardKey='nt.walk.v1';
const views=[
 ...campuses.map(m=>[m.key,m.name,m.label]),
 ['sxuk',"St. Xavier's University",'St. Xavier’s'],
 ['uem','UEM courtyard','UEM Kolkata'],
 ['tint','Techno International New Town','Techno International']
];
export function campusTrail(places,position,toast,storage){
 const stops=views.map(([token,name,label])=>{
  const place=places.find(l=>l.showcase&&l.name===name);
  return place?{...place,type:'sketch',token,label}:null;
 }).filter(Boolean);
 let seen=new Set();
 try{
  storage??=globalThis.localStorage;
  const saved=JSON.parse(storage?.getItem(cardKey)||'[]');
  seen=new Set(stops.filter(p=>saved.includes(p.token)).map(p=>p.token));
 }catch{}
 const close=p=>Math.hypot(p.x-position.x,p.z-position.z)<4.6;
 function nearby(){return stops.find(p=>!seen.has(p.token)&&close(p))}
 function collect(stop){
  if(stop!==nearby()||!stop)return false;
  seen.add(stop.token);
  let saved=false;
  try{if(storage){storage.setItem(cardKey,JSON.stringify([...seen]));saved=true}}catch{}
  toast((seen.size===stops.length?'Campus walk complete':stop.label+' · '+seen.size+' / '+stops.length)+(saved?'':' · This session only'));
  return true;
 }
 function show(guide){
  const list=document.getElementById('walkStops');
  list.replaceChildren();
  document.getElementById('walkCount').textContent=seen.size+' / '+stops.length;
  for(const stop of stops){
   const button=document.createElement('button');
   button.type='button';
   button.dataset.found=seen.has(stop.token);
   button.textContent=stop.label;
   button.setAttribute('aria-label','Route to '+stop.label+(seen.has(stop.token)?', collected':''));
   button.onclick=()=>{document.getElementById('gameList').close();guide(stop)};
   list.append(button);
  }
 }
 return {nearby,collect,show,stops,count:()=>seen.size};
}
