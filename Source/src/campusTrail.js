// Optional, local-only architecture walk. The location is the in-game avatar,
// never a pupil roster, private address or the device GPS.
import {campuses} from './campusWalk.js';
import {places06} from './boulevard.js';
const views=[
 ...campuses.map(m=>[m.key,m.name,m.label]),
 ['sxuk',"St. Xavier's University",'St. Xavier’s'],
 ['uem','UEM courtyard','UEM Kolkata'],
 ['tint','Techno International New Town','Techno International']
];
export function campusTrail(places,position,toast,storage){
 return trail(places,position,toast,storage,views,'nt.walk.v1','Campus walk');
}
export function streetTrail(places,position,toast,storage){
 return trail(places,position,toast,storage,places06.map(m=>[m.key,m.name,m.label]),'nt.streetWalk.v1','Street walk');
}
function trail(places,position,toast,storage,views,cardKey,title){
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
  toast((seen.size===stops.length?title+' complete':stop.label+' · '+seen.size+' / '+stops.length)+(saved?'':' · This session only'));
  return true;
 }
 function show(guide,locate){
  const list=document.getElementById('walkStops');
  list.replaceChildren();
  for(const tab of document.querySelectorAll('[data-walk]'))tab.setAttribute('aria-pressed',String(tab.textContent===title));
  document.getElementById('walkHelp').textContent=title==='Campus walk'?'Choose a route. At the viewpoint, press E or tap Collect.':'Collect a view with E. Walk up to Mishti Hub, Rosedale Plaza or Mall B for snacks.';
  document.getElementById('walkCount').textContent=seen.size+' / '+stops.length;
  for(const stop of stops){
   const item=document.createElement('div');
   item.className='walk-item';
   const button=document.createElement('button');
   button.type='button';
   button.className='walk-go';
   button.dataset.found=seen.has(stop.token);
   button.textContent=stop.label;
   button.setAttribute('aria-label','Route to '+stop.label+(seen.has(stop.token)?', collected':''));
   button.onclick=()=>{document.getElementById('gameList').close();guide(stop)};
   item.append(button);
   if(locate){
    const mapBtn=document.createElement('button');
    mapBtn.type='button';
    mapBtn.className='walk-map';
    mapBtn.textContent='Map';
    mapBtn.setAttribute('aria-label','Locate '+stop.label+' on map');
    mapBtn.onclick=()=>{document.getElementById('gameList').close();locate(stop)};
    item.append(mapBtn);
   }
   list.append(item);
  }
 }
 return {nearby,collect,show,stops,count:()=>seen.size};
}
