import {plan} from './plans.js';
import {floorMap} from './floorMap.js';
import {homes,format,parseAddress,pad,describe,doorstep} from './address.js';
import {minor,outline,roads,lake} from './layout.js';
import {clean} from './profile.js';

const $=id=>document.getElementById(id);
const range=n=>Array.from({length:n},(_,i)=>i+1);
function drawDistrict(b){
 const g=$('district').getContext('2d');
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,256,208);g.scale(.185,.185);
 function line(points,color,width,fill){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 line(outline,'#90c3ac',7,'#406a5c');
 for(const road of roads)line(road,'#203c39',road===roads[0]?38:12);
 for(const r of minor)line(r,'#354b43',6);
 line(lake,'#88d8eb',21);
 g.fillStyle='#b6ccac';for(const h of homes){g.save();g.translate(h.x,h.z);g.rotate(h.a);g.fillRect(-h.w/2,-h.d/2,h.w-2,h.d);g.restore()}
 g.fillStyle='#ffd28a';g.strokeStyle='#12251e';g.lineWidth=12;
 g.beginPath();g.arc(b.x,b.z,42,0,2*Math.PI);g.fill();g.stroke();
}
export function homeBook({profile,joined,sessionId,valid,route,go,toast,clear,software}){
 const panel=$('homePanel'),start=$('start'),input=$('fullAddress');
 const key=()=> 'nhood.home.1.'+sessionId+'.'+clean(joined()?profile.name:$('nickname').value).toLocaleLowerCase('en');
 function read(){
  try{return parseAddress(localStorage.getItem(key()))}catch{return null}
 }
 let active=null;
 function updateStart(){
  const saved=read(),old=start.querySelector('[value=home]');
  active=saved;
  if(saved){
   const option=old||new Option('My entrance','home');option.textContent='My entrance · '+saved.b.name;
   if(!old)start.add(option,0);
  }else old?.remove();
 }
 const setOptions=(id,values,current)=>{
  $(id).replaceChildren(...values.map(v=>new Option(id==='unit'?pad(v):v==='Low'?'Low · ?':v==='Tower'?'Tower · ?':v,v)));
  if(values.includes(current))$(id).value=current
 };
 setOptions('cluster',[...new Set(homes.map(b=>b.cluster))]);
 const chosen=()=>homes.find(b=>b.cluster===$('cluster').value&&b.number===Number($('stair').value));
 function redraw(){
  const b=chosen(),a={b,floor:+$('floor').value,unit:+$('unit').value},saved=read();
  input.value=format(a);$('addressCode').textContent=input.value;
  $('buildingType').textContent=describe(b);
  $('matchKind').textContent=b.name!==b.gameName?'Local sign · '+b.name:b.provisional?'Letter unknown · plan row':'Letter sourced · approx. site';
  $('addressNote').textContent=saved?'Saved · '+format(saved):'Low and Tower mean the block letter is unknown.';
  $('forgetHome').hidden=!saved;
  $('homeActions').hidden=!joined()||!saved||format(saved)!==format(a);
  $('saveHome').textContent=joined()?'Save my flat':'Save flat & start here';
  drawDistrict(b);
  const q=plan(b,a.floor,a.unit);
  floorMap($('homePlan'),q);
  $('homePlanNote').textContent=b.family+' · '+b.bhk+' BHK · Illustrative game layout'
 }
 function fill(a){
  const b=a.b;
  $('cluster').value=b.cluster;
  setOptions('stair',homes.filter(h=>h.cluster===b.cluster).map(h=>h.number),b.number);
  setOptions('floor',range(b.floors),a.floor);
  setOptions('unit',range(b.perFloor),a.unit);
  redraw();
 }
 function refresh(b){
  const saved=read();
  $('homeOwner').textContent=(joined()?profile.name:clean($('nickname').value))||'Choose a nickname';
  fill(b&&saved?.b!==b?{b}:saved||{b:homes.find(k=>k.gameName==='M-86'),floor:3,unit:1});
 }
 $('cluster').onchange=()=>fill({b:homes.find(b=>b.cluster===$('cluster').value)});
 $('stair').onchange=()=>fill({b:chosen(),floor:+$('floor').value,unit:+$('unit').value});
 $('floor').onchange=$('unit').onchange=redraw;
 function find(){
  const a=parseAddress(input.value);
  if(a){fill(a);return a}
  $('addressNote').textContent='Check the block, staircase and flat. Use the lists for available numbers.';
  input.select();return null
 }
 input.oninput=()=>{$('homeActions').hidden=true;$('addressNote').textContent='Use Find to check this address.'};
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find()}};
 $('findFlat').onclick=find;
 $('saveHome').onclick=()=>{
  const a=find();if(!a)return;
  if(!joined()&&!/[\p{L}\p{N}]/u.test(clean($('nickname').value))){
   $('addressNote').textContent='Enter a nickname first.';return
  }
  try{localStorage.setItem(key(),format(a))}catch{$('addressNote').textContent='This browser prevented saving.';return}
  updateStart();redraw();
  if(!joined()){start.value='home';start.dispatchEvent(new Event('change'));$('addressNote').textContent='Saved · Press Play to start at this entrance.'}
 };
 $('forgetHome').onclick=()=>{
  try{localStorage.removeItem(key())}catch{$('addressNote').textContent='Could not clear browser storage.';return}
  updateStart();refresh();$('addressNote').textContent='Flat removed from this profile.'
 };
 function open(b){
  $('atlas').hidden=true;$('lookup').value='';$('lookup').dispatchEvent(new Event('input'));panel.append($('addressBook'));refresh(b);panel.showModal()
 }
 $('closeHome').onclick=()=>panel.close();
 panel.onclose=()=>{document.activeElement?.blur()};
 $('homeBtn').onclick=$('mapHome').onclick=()=>open();
 $('walkHome').onclick=()=>{const a=read();if(a){panel.close();route(a.b)}};
 $('visitHome').onclick=()=>{
  const a=read(),target=a&&doorstep(a.b,valid);
  if(!target)return toast('Entrance unavailable');
  clear();panel.close();go(target)
 };
 document.querySelector('[data-ctab=home]').addEventListener('click',()=>refresh());
 $('nickname').addEventListener('input',updateStart);
 document.addEventListener('blockchange',updateStart);
 for(const id of ['randomName','randomizeLook'])$(id).addEventListener('click',updateStart);
 updateStart();
 if(read())start.value='home';
 return {open,choose(a){open(a.b);fill(a)},read,sync:updateStart,current:()=>active,get busy(){return panel.open},
  start(){const saved=read();return saved&&doorstep(saved.b,valid)}}
}
