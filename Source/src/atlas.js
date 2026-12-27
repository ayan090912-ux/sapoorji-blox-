import {placeColour,placeType} from './city.js';
import {stamped} from './passport.js';
import {doorstep,describe,parseAddress,nearbyDoor} from './address.js';
import {distance,planner} from './navigation.js';
import {nameBlock} from './layout.js';
import {courts} from './pond.js';
import {crossings,minor,island,outline,roads,buildings,footways,lake,landmarks,walk} from './layout.js';
import {NEWTOWN_BOUNDS,NEWTOWN_HEROES,inspectFootprint,drawNewtownAtlas} from './newtown.js';

export function atlas({player,remotes,toast,valid,pockets,guide,teleport,enter3D}){
 const $=id=>document.getElementById(id),panel=$('atlas'),big=$('bigmap'),mini=$('minimap'),goal=$('goal');
 let labels=[];
 let zoom=.11,cx=-3200,cz=-1400,pin=null,drag=null,view,route=[],previous=null,filter='all',openedOnce=false;
 const plan=planner(valid);

 const districtFilter=()=>['campus','city','home','work'].includes(filter);
 const isCampusStudy=l=>Boolean((l.showcase&&!/Horizon|Webel/i.test(l.name))||l.name==='Amity University Kolkata');
 const categoryOf=item=>{
  if(item.isCity)return {key:['campus','home','work'].includes(item.group)?item.group:'city',dot:placeColour(item)};
  if(item.showcase)return {key:'places',dot:'#7cf2cb'};
  if(item.isHero)return {key:'places',dot:'#63c5ff'};
  if(item.kind==='game'||['Ludo Club','Battle Arena','Hide & Seek Club','UNO Club'].includes(item.name))return {key:'games',dot:'#ffcc70'};
  if(item.gameName)return {key:'blocks',dot:['#e8d5c8','#7ab8d9','#e3a86b','#d98479','#ebe2be'][item.t]||'#d8d8d8'};
  if(item.kind==='shop'||item.kind==='smoking')return {key:'shops',dot:'#e3a86b'};
  if(item.kind==='ride')return {key:'rides',dot:'#7ab8d9'};
  return {key:'places',dot:'#8fc29d'};
 };
 const matchesFilter=(l,cat)=>filter==='all'||cat.key===filter||(filter==='campus'&&isCampusStudy(l));

 function syncTelemetry(){
  const p=player.root.position;
  if($('atlasCoords'))$('atlasCoords').textContent=Math.round(p.x)+', '+Math.round(p.z);
  if($('atlasZoom'))$('atlasZoom').textContent=zoom.toFixed(1)+'×';
  if($('destDist'))$('destDist').textContent=pin?Math.round(distance(p,pin))+' units':'';
 }

 function updateRoute(){
  const p=player.root.position;
  if(!pin)return;
  let nearest=0;
  for(let i=1;i<Math.min(14,route.length);i++)if(distance(p,route[i])<distance(p,route[nearest]))nearest=i;
  if(nearest)route.splice(0,nearest);
  if(!route.length||distance(p,route[0])>3.8){
   route=plan(p,pin);
   if(!route.length){toast('No walking route. Try a nearby entrance.');clear();return}
  }
  let remaining=distance(p,route[0]);
  for(let i=1;i<route.length;i++)remaining+=distance(route[i-1],route[i]);
  goal.textContent=pin.name+' · '+Math.round(remaining)+' units  ×';
  if(remaining<(pin.kind==='game'?4.25:3.1)&&panel.hidden&&(!pin.building?.cluster||nearbyDoor(p)?.b===pin.building)){toast('Arrived · '+pin.name+(pin.kind==='game'?' · Press E or tap Play':pin.isCity&&!stamped(pin)?' · Press E or tap Stamp':''));clear();return}
  guide(route);
 }

 function draw(cv,scale,x,z,heading=0,strangers=[]){
  const g=cv.getContext('2d'),W=cv.width,H=cv.height,k=Math.min(W/1360,H/1100)*scale;
  g.resetTransform();
  const isMini=cv===mini;
  // Exact GTA 5 muted stone-grey radar palette on minimap; dark slate on full map
  g.fillStyle=isMini?'#666b66':'#101418';
  g.fillRect(0,0,W,H);

  g.translate(W/2,H/(isMini?1.72:2));g.scale(k,k);if(isMini)g.rotate(heading);g.translate(-x,-z);

  const line=(arr,w,c,fill=false,dash=[])=>{
   g.save();
   g.beginPath();
   for(let [a,b] of arr)g.lineTo(a,b);
   g.lineWidth=w;g.strokeStyle=c;g.lineJoin='round';g.lineCap='round';
   if(dash.length)g.setLineDash(dash);
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   g.stroke();
   g.restore();
  };

  if(!isMini){
   g.save();
   g.strokeStyle='rgba(255,255,255,0.032)';
   g.lineWidth=1/k;
   for(let gx=0;gx<=1400;gx+=100){g.beginPath();g.moveTo(gx,-100);g.lineTo(gx,1200);g.stroke()}
   for(let gz=0;gz<=1200;gz+=100){g.beginPath();g.moveTo(-100,gz);g.lineTo(1500,gz);g.stroke()}
   g.restore();
  }

  // Stream New Town roads, Eco Park lakes, canals, Metro Line 6 & city blocks across entire AA-I/II/III
  drawNewtownAtlas(g,x,z,k,isMini,(W/2)/k+240,(H/2)/k+240);

  // Township base terrain (Shukhobrishti hyper-detail core)
  line(outline,2.5/k,isMini?'#50544f':'rgba(255,255,255,0.18)',isMini?'#747872':'#1a2521');

  // Park pockets
  for(const q of pockets){
   if(isMini&&(Math.abs(q.x-x)>210||Math.abs(q.z-z)>180))continue;
   g.fillStyle=isMini?'#5f6f58':'#23352c';
   g.beginPath();g.arc(q.x,q.z,q.r,0,Math.PI*2);g.fill();
  }

  // Roads: authentic GTA 5 light warm-grey roads with crisp dark outlines on minimap!
  if(isMini){
   roads.forEach((a,i)=>line(a,i?14:52,'#464a45'));
   roads.forEach((a,i)=>line(a,i?10.5:44,'#cbc9c2'));
   line(roads[0],6,'#8d918a');
   line(walk,20,'#9e9e97');
   footways.forEach(a=>line(a,4.5,'#b8b6af'));
   minor.forEach(a=>line(a,6.5,'#c2c0b8'));
  }else{
   roads.forEach((a,i)=>line(a,i?12:48,'#13181c'));
   roads.forEach((a,i)=>line(a,i?9:42,'#2c3338'));
   line(roads[0],7,'#26382f');
   line(roads[0],1.5,'rgba(255,255,255,0.22)',false,[10,12]);
   line(walk,20,'#273b30');
   footways.forEach(a=>line(a,4.2,'rgba(255,255,255,0.28)'));
   minor.forEach(a=>line(a,5.6,'#455058'));
  }
  for(const u of crossings)line([[u,415],[u,425]],8,isMini?'#cbc9c2':'#2c3338');
  for(const [r,color] of [[10,'#2c3338'],[3.7,'#719047']]){
   g.beginPath();g.arc(island.x,island.z,r,0,Math.PI*2);g.fillStyle=color;g.fill()
  }
  // Calm steel-blue ponds (muted GTA 5 water tone on minimap)
  for(const [a,b] of lake){
   g.beginPath();g.ellipse(a,b,27,6.7,0,0,Math.PI*2);
   g.fillStyle=isMini?'#4c7491':'#24556b';g.fill();
   g.lineWidth=1;g.strokeStyle=isMini?'#3a5a72':'rgba(155,212,235,0.28)';g.stroke();
  }

  for(const i of [1,6])line(footways[i],4,'rgba(227,168,107,0.52)');
  for(const p of courts){
   g.beginPath();g.arc(p.x,p.z,p.r,0,Math.PI*2);
   g.fillStyle='rgba(235,214,180,0.45)';g.fill();
  }
  g.beginPath();g.ellipse(711,606.8,10,6.2,0,0,Math.PI*2);g.fillStyle='#2c4936';g.fill();
  line([[711,545],[711,598.2]],5,'#d99573');
  line([[711,598.2],[711,615.8]],4.5,'#e8d8b7');
  line([[711,615.8],[711,628]],5,'#d99573');

  // Football pitch
  g.fillStyle='#284c35';g.fillRect(678,187,64,104);
  g.strokeStyle='rgba(255,255,255,0.42)';g.lineWidth=1.4;g.strokeRect(680,190,60,96);
  g.beginPath();g.moveTo(680,238);g.lineTo(740,238);g.stroke();
  g.beginPath();g.arc(710,238,9,0,Math.PI*2);g.stroke();

  // Walled C-Gate Market Complex plaza footprint
  g.fillStyle='#4f4536';g.fillRect(1163,565,38,38);
  g.strokeStyle='#e3a86b';g.lineWidth=1.4;g.strokeRect(1163,565,38,38);

  // Buildings with soft architectural shadows
  const bColors=isMini?['#565a55','#53595c','#5c5750','#525654','#5a5850']:['#d9cbc0','#79a9c2','#d9a773','#c77d74','#ded5b6'];
  for(const b of buildings){
   g.save();g.translate(b.x,b.z);g.rotate(b.a);
   if(!isMini){g.fillStyle='rgba(0,0,0,0.38)';g.fillRect(-b.w/2+2.2,-b.d/2+2.2,b.w-1,b.d);}
   g.fillStyle=pin?.building===b?'#ff5b69':bColors[b.t];
   g.fillRect(-b.w/2,-b.d/2,b.w-1,b.d);
   g.strokeStyle=isMini?'rgba(32,35,32,0.55)':'rgba(12,16,20,0.35)';
   g.lineWidth=.75;
   g.strokeRect(-b.w/2,-b.d/2,b.w-1,b.d);
   if(cv===big&&zoom>=3){
    g.fillStyle='#101418';g.font='600 5.5px -apple-system,system-ui,sans-serif';g.textAlign='center';
    g.fillText(b.name.split(' ').at(-1),0,2,b.w-1.4);
   }
   g.restore();
  }

  const dot=(dx,dz,r,c,ring='#101418')=>{
   g.beginPath();g.arc(dx,dz,r/k,0,Math.PI*2);
   g.fillStyle=c;g.fill();
   g.lineWidth=1.8/k;g.strokeStyle=ring;g.stroke();
  };

  for(const l of landmarks)if(l.isCity){
   if(Math.abs(l.x-x)*k>W*.56||Math.abs(l.z-z)*k>H*.65)continue;
   if(isMini||pin===l||filter===categoryOf(l).key||(filter==='all'&&zoom>(l.group==='campus' ? .33 : 1.2))){
    dot(l.x,l.z,isMini?4:Math.max(5,3.6*W/cv.clientWidth),stamped(l)?'#fff4bf':placeColour(l),'#122421');
   }
  }
  for(const l of landmarks)if(l.showcase)dot(l.x,l.z,isMini?4.8:6,'#7cf2cb','#0d221f');
  for(const l of landmarks)if(categoryOf(l).key==='games')dot(l.x,l.z,isMini?4:6,'#ffcc70','#281b23');
  for(const l of landmarks)if(l.kind==='shop')dot(l.x,l.z,cv===big?4.5:3,'#e3a86b');

  // Clean Apple Maps-style GPS route
  const p=player.root.position;
  if(pin){
   const trail=[[p.x,p.z],...route.map(a=>[a.x,a.z])];
   line(trail,5.8/k,'rgba(12,16,20,0.75)');
   line(trail,2.8/k,'#ffffff');
   // Destination pin ring
   g.save();
   g.strokeStyle='rgba(255,255,255,0.45)';g.lineWidth=1.5/k;
   if(pin.outline?.poly&&!isMini){
    const b=pin.outline;g.save();g.beginPath();
    for(const ring of [b.poly,...(b.holes||[])]){
      g.moveTo(b.x+ring[0]/2,b.z+ring[1]/2);
      for(let i=2;i<ring.length;i+=2)g.lineTo(b.x+ring[i]/2,b.z+ring[i+1]/2);
      g.closePath();
    }
    g.fillStyle=pin.showcase?'#7cf2cb66':'#ffb44977';g.fill('evenodd');
    g.strokeStyle=pin.showcase?'#7cf2cb':'#ffcf76';g.lineWidth=2.4/k;g.stroke();g.restore();
   }
   g.beginPath();g.arc(pin.x,pin.z,16/k,0,Math.PI*2);g.stroke();
   g.restore();
   dot(pin.x,pin.z,7,'#ff6b57','#ffffff');
  }

  // Remotes & nearby strangers
  const home=render.home?.();
 if(home){
  const b=home.b;
  g.save();g.translate(b.x,b.z);g.rotate(b.a);
  g.strokeStyle='#ffe397';g.lineWidth=3/k;g.strokeRect(-b.w/2,-b.d/2,b.w-1,b.d);g.restore();
  g.save();g.translate(b.x,b.z-b.d/2-12/k);g.scale(1/k,1/k);
  line([[-14,-1],[0,-13],[14,-1],[11,-1],[11,10],[-11,10],[-11,-1],[-14,-1]],3,'#172f32','#ffe397');
  g.fillStyle='#172f32';g.fillRect(-3,1,6,9);g.restore()
 }
 for(const r of remotes.values())dot(r.target.x,r.target.z,cv===mini?5.2:5.5,'#3ee0ff','#0e1216');
  for(const s of strangers)dot(s.x,s.z,cv===mini?4.8:5,'#ffb25e','#0e1216');

  // Frosted capsule labels on big map
  if(cv===big){
   view={k,x,z};labels=[];
   // Keep labels readable even when the canvas is fitted to a phone.
   const pxScale=Math.max(W/cv.clientWidth,H/cv.clientHeight),small=pxScale>2.35;
   const fs=Math.max(14,pxScale*(small?10:11))/k;
   g.font='600 '+fs+'px -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif';
   g.textAlign='center';
   g.textBaseline='middle';
   for(const l of landmarks){
    const cat=categoryOf(l);
    if((districtFilter())&&l!==pin&&!matchesFilter(l,cat))continue;
    if(l.isCity) {
     if(Math.abs(l.x-x)*k>W*.56||Math.abs(l.z-z)*k>H*.56)continue;
     if(pin!==l&&((filter!=='all'&&!matchesFilter(l,cat))||zoom<(l.group==='campus' ? .55 : 2)))continue;
    }else if(small&&zoom<3.5&&!l.isHero&&!l.showcase&&l.kind!=='game'&&l.id!==1&&l.id!==4&&pin?.name!==l.name)continue;
    if(!l.isCity&&!l.isHero&&!l.showcase&&((zoom<3.5&&l.kind!=='game'&&([0,5,10,11,12].includes(l.id)||l.id>=13))||(zoom<7&&l.kind==='ride')))continue;
    if(l.isHero&&!l.showcase&&zoom<0.28&&pin?.name!==l.name&&!/Eco Park$|Biswa Bangla Gate|City Centre 2|Axis Mall|Technopolis|DLF IT Park|TCS Ecospace|Tata Medical|Aquatica|Uniworld City|New Town Bus Stand/i.test(l.name))continue;
    const isSel=l.isCity?pin===l:pin&&pin.name===l.name;
    if(l.kind==='street'){
     if(zoom<5&&!isSel)continue;
     g.save();g.translate(l.x,l.z);g.rotate(l.angle);g.scale(.8,.8);
     g.lineWidth=3/k;g.strokeStyle='#212a30';g.strokeText(l.name,0,0);
     g.fillStyle=isSel?'#ffbd88':'#c6d4de';g.fillText(l.name,0,0);g.restore();
     continue
    }
    dot(l.x,l.z,isSel?6:(l.showcase?5.5:l.isHero?5:4),isSel?'#ff6b57':l.showcase?'#7cf2cb':l.isCity?placeColour(l):l.isHero?'#63c5ff':cat.key==='games'?'#ffcc70':'#ffffff','#101418');
    const tw=g.measureText(l.name).width;
    const px=fs*.68,py=fs*.42,ly=l.z+(l.kind==='game'?1.22:-1.22)*fs;
    const rw=tw+px*2,rh=fs+py*1.3;
    if(l.kind!=='game'&&!l.isHero&&!l.showcase&&!isSel&&labels.some(q=>Math.abs(q.l.x-l.x)<(q.rw+rw)/2&&Math.abs(q.ly-ly)<(q.rh+rh)/2))continue;
    if((l.isHero||l.showcase)&&!isSel&&labels.some(q=>Math.abs(q.l.x-l.x)<(q.rw+rw)/2&&Math.abs(q.ly-ly)<(q.rh+rh)/2))continue;
    labels.push({l,ly,rw,rh});
    g.fillStyle=isSel?'rgba(255,255,255,0.96)':l.showcase?'rgba(14,34,30,0.9)':'rgba(18,22,26,0.82)';
    g.strokeStyle=isSel?'rgba(255,255,255,1)':l.showcase?'rgba(124,242,203,0.58)':'rgba(255,255,255,0.16)';
    g.lineWidth=1/k;
    g.beginPath();
    if(g.roundRect)g.roundRect(l.x-rw/2,ly-rh/2,rw,rh,rh/2);
    else g.rect(l.x-rw/2,ly-rh/2,rw,rh);
    g.fill();g.stroke();
    g.fillStyle=isSel?'#0e1216':'rgba(255,255,255,0.94)';
    g.fillText(l.name,l.x,ly+fs*.03);
   }
  }

  // Player directional arrow (always pointing UP on rotating GTA 5 radar!)
  g.save();
  g.translate(p.x,p.z);
  g.rotate(isMini?-heading:-heading);
  const cone=g.createRadialGradient(0,0,2/k,0,-16/k,26/k);
  cone.addColorStop(0,'rgba(255,255,255,0.22)');
  cone.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=cone;
  g.beginPath();g.moveTo(0,0);g.lineTo(-11/k,-24/k);g.arc(0,0,24/k,-Math.PI/2-.42,-Math.PI/2+.42);g.closePath();g.fill();
  g.beginPath();
  const s=isMini?9.5:10.5;
  g.moveTo(0,-s/k);g.lineTo(s*.72/k,s*.76/k);g.lineTo(0,s*.36/k);g.lineTo(-s*.72/k,s*.76/k);g.closePath();
  g.fillStyle='#ffffff';g.fill();
  g.lineWidth=2.1/k;g.strokeStyle='#0e1216';g.stroke();
  g.restore();
 }

 function render(strangers=[]){
  const p=player.root.position;
  if(pin&&(!previous||distance(p,previous)>.36)){updateRoute();previous={x:p.x,z:p.z}}
  $('radar').hidden=false;
  const radius=72;
  let nearCount=0;
  for(const r of remotes.values())if(Math.hypot(r.target.x-p.x,r.target.z-p.z)<=radius)nearCount++;
  for(const s of strangers)if(Math.hypot(s.x-p.x,s.z-p.z)<=radius)nearCount++;
  const badge=$('radarCount');
  if(badge){
   const txt=nearCount+' nearby';
   if(badge.dataset.count!==String(nearCount)){
    badge.dataset.count=String(nearCount);
    badge.lastChild.textContent=txt;
   }
  }
  draw(mini,6.2,p.x,p.z,player.root.rotation.y,strangers);
  if(!panel.hidden){
   draw(big,zoom,cx,cz,player.root.rotation.y,strangers);
   syncTelemetry();
  }
 }

 function clear(){
  pin=null;route=[];previous=null;guide([]);goal.textContent='';$('pickHere').hidden=true;$('addressDetail').textContent='';
  $('dest').textContent='Select a place';
  if($('destDist'))$('destDist').textContent='';
  $('travel').disabled=true;if($('teleport'))$('teleport').disabled=true;$('rename').hidden=true;
  list();
 }
 goal.onclick=clear;

 function select(p){
  clear();pin=p;$('dest').textContent=p.name;$('travel').disabled=false;if($('teleport'))$('teleport').disabled=false;
  $('pickHere').hidden=!p.building?.cluster;
  if(p.evidence)$('addressDetail').textContent=p.evidence;
  if(p.isCity)$('addressDetail').textContent=placeType(p)+' · Approx. street stop · '+(stamped(p)?'Stamped':'Press E or tap Stamp on arrival');
  if(p.isHero)$('addressDetail').textContent=p.description||'New Town landmark';
  if(p.kind==='game')$('addressDetail').textContent=p.garden+' · Play at the arch';
  if(p.kind==='street')$('addressDetail').textContent='Approximate map label · Game directions only';
  if(p.kind==='shop')$('addressDetail').textContent='Fictional shop · Game location';
  if(p.building&&!p.building.cluster)$('addressDetail').textContent='Public building · Illustrative rooms and terrace';
  if(p.building?.cluster)$('addressDetail').textContent=describe(p.building)+(p.building.name!==p.building.gameName?' · Local sign':p.building.provisional?' · Letter unknown':' · Approx. position');
  $('rename').hidden=!p.building;
  $('blockId').value=p.building&&p.name!==p.building.gameName?p.name:'';
  $('blockId').setCustomValidity('');
  list();render();
 }

 function open(){
  if(!openedOnce){openedOnce=true;zoom=.11;cx=-3200;cz=-1400;}
  panel.hidden=false;list();render();
 }
 $('mapBtn').onclick=open;mini.parentElement.onclick=open;$('mapX').onclick=()=>panel.hidden=true;
 $('zoomIn').onclick=()=>{zoom=Math.min(12,zoom*1.6);render()};
 $('zoomOut').onclick=()=>{zoom=Math.max(.11,zoom/1.6);if(zoom<=.15){zoom=.11;cx=-3200;cz=-1400}render()};
 if($('map3dBtn'))$('map3dBtn').onclick=()=>{panel.hidden=true;enter3D?.({x:cx,z:cz})};
 if($('cityView'))$('cityView').onclick=()=>{zoom=.11;cx=-3200;cz=-1400;render()};
 $('locate').onclick=()=>{zoom=4.2;cx=player.root.position.x;cz=player.root.position.z;render()};
 $('travel').onclick=()=>{if(pin){panel.hidden=true;previous=null;toast('Route set · '+pin.name)}};
 if($('teleport'))$('teleport').onclick=()=>{if(pin&&teleport){panel.hidden=true;teleport(pin);toast('Arrived at '+pin.name)}};
 $('walk').onclick=()=>{clear();render()};

 big.addEventListener('wheel',e=>{
  e.preventDefault();
  const factor=e.deltaY<0?1.22:1/1.22;
  zoom=Math.max(.11,Math.min(12,zoom*factor));
  render();
 },{passive:false});

 function building(b){
  const target=doorstep(b,valid);
  if(target)return select(target);
  toast('Choose another entrance on the map');
 }

 $('rename').onsubmit=e=>{
  e.preventDefault();if(!pin?.building)return;
  const input=$('blockId'),n=input.value.trim().toUpperCase().replace(/^([A-Z]+)[ -]?(\d+)$/,'$1-$2');
  if(n&&!/^[A-Z]{1,3}-[0-9]{1,3}$/.test(n))return toast('Use a block ID like M-86');
  if(!nameBlock(pin.building,n))return toast('That ID already belongs to another block.');
  document.dispatchEvent(new CustomEvent('blockchange',{detail:pin.building}));
  pin.name=pin.building.name;select(pin);input.blur();
  toast('Map and building signs updated');
 };

 const filterBtns=[...document.querySelectorAll('#mapFilters button')];
 filterBtns.forEach(btn=>{
  btn.onclick=()=>{
   filter=btn.dataset.filter;
   if(districtFilter()){
    zoom=.11;cx=-3200;cz=-1400;
    if(pin&&categoryOf(pin).key!==filter&&!route.length)clear();
   }
   filterBtns.forEach(b=>b.classList.toggle('active',b===btn));
   list();render();
  };
 });

 function list(){
  const full=parseAddress($('lookup').value);
  const q=(full?.b.gameName||$('lookup').value).trim().toLowerCase().replace(/block|[ ’'–\/-]/g,'').replace(/^([a-z])0+(?=\d)/,'$1');
  const places=$('places');places.replaceChildren();
  const pos=player.root.position;
  const all=[
   ...landmarks.filter(l=>l.showcase),
   ...landmarks.filter(l=>l.isHero&&!l.showcase),
   ...landmarks.slice(13).filter(l=>!l.isHero&&!l.isCity&&!l.showcase),
   ...landmarks.slice(0,13),
   ...landmarks.filter(l=>l.isCity),
   ...buildings
  ];
  if(districtFilter())all.sort((a,b)=>(b.showcase?1:0)-(a.showcase?1:0)||distance(pos,a)-distance(pos,b));
  let count=0;
  const priority=l=>l.gameName?.toLowerCase().replace('-','')===q?0:l.showcase?1:l.cluster?2:3;
  if(q)all.sort((a,b)=>priority(a)-priority(b)||(a.number||0)-(b.number||0));
  for(const l of all){
   if(/^[a-hj-o]$/.test(q)&&l.cluster!==q.toUpperCase()&&!l.name.toLowerCase().startsWith(q+'-'))continue;
   const cat=categoryOf(l);
   if(!matchesFilter(l,cat))continue;
   if(q&&![l.name,l.description||'',l.showcase?'campus walk study latest':'',l.isCity?placeType(l):'',l.group==='home'?'society residential apartment':'',l.group==='work'?'office':'',l.name.includes('Xavier')?'Xaviers College SXUK':'',l.isCity&&l.name.startsWith('Delhi Public School')?'DPS '+l.name.split(', ').at(-1):'',l.garden||'',l.gameName||'',l.cluster?l.family+' '+l.number+' '+l.bhk+' BHK':''].some(n=>n.toLowerCase().replace(/block|[ ’'–-]/g,'').includes(q)))continue;
   const b=document.createElement('button');
   b.type='button';
   if(l.isCity?pin===l:pin&&pin.name===l.name)b.classList.add('selected');
   const dist=Math.round(distance(pos,l));
   b.innerHTML='<span class="wp-dot" style="--dc:'+cat.dot+'"></span><span class="wp-name"></span><span class="wp-dist">'+dist+' u</span>';
   b.querySelector('.wp-name').textContent=l.showcase?'★ '+l.name:l.isCity?(stamped(l)?'✓ ':'')+l.name+' · '+placeType(l):l.cluster?l.name+' · '+(l.name!==l.gameName?'Local sign':l.family):l.name;
   b.onclick=()=>{cx=l.x;cz=l.z;zoom=l.gameName?8:l.showcase?1.8:l.isHero?1.2:l.kind==='street'?6:4.5;l.gameName?building(l):select(l)};
   places.appendChild(b);
   count++;
   if(!q&&filter==='all'&&places.children.length>=48)break;
  }
  if($('wpCount'))$('wpCount').textContent=String(count);
  places.scrollTop=0;
  if(!places.childElementCount){
   const empty=document.createElement('div');
   empty.className='wp-empty';
   empty.textContent=filter==='blocks'||filter==='all'&&/^[a-z]\d*$/.test(q)?
    'No match here. Some block letters are unknown. Try a staircase number, then choose Low or Tower. You can add your own local sign.':'No match. Try another name or filter.';
   places.appendChild(empty);
  }
 }
 $('lookup').oninput=list;list();

 big.onpointerdown=e=>{big.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cz]};
 big.onpointermove=e=>{if(!drag)return;let ratio=Math.max(big.width/big.clientWidth,big.height/big.clientHeight)/view.k;cx=Math.max(NEWTOWN_BOUNDS.minX,Math.min(NEWTOWN_BOUNDS.maxX,drag[2]-(e.clientX-drag[0])*ratio));cz=Math.max(NEWTOWN_BOUNDS.minZ,Math.min(NEWTOWN_BOUNDS.maxZ,drag[3]-(e.clientY-drag[1])*ratio));render()};
 big.onpointercancel=()=>drag=null;
 big.onpointerup=e=>{
  if(!drag)return;let [a,b]=drag;drag=null;
  if(Math.hypot(e.clientX-a,e.clientY-b)>6)return;
  let r=big.getBoundingClientRect(),ratio=Math.max(big.width/r.width,big.height/r.height)/view.k,x=cx+(e.clientX-r.left-r.width/2)*ratio,z=cz+(e.clientY-r.top-r.height/2)*ratio;
  const label=labels.slice().reverse().find(({l,ly,rw,rh})=>Math.abs(l.x-x)<rw/2&&Math.abs(ly-z)<rh/2);
  if(label)return select(label.l);
  const tower=buildings.find(b=>Math.abs((x-b.x)*Math.cos(b.a)+(z-b.z)*Math.sin(b.a))<b.w/2&&Math.abs((z-b.z)*Math.cos(b.a)-(x-b.x)*Math.sin(b.a))<b.d/2);
  if(tower&&!districtFilter())return building(tower);
  if(filter==='all'&&view.k>.45){
    const record=inspectFootprint(x,z,valid);
    if(record)return select(record);
  }
  let best=landmarks.filter(l=>!districtFilter()||categoryOf(l).key===filter).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
  if(!best||Math.hypot(best.x-x,best.z-z)>Math.max(12,18/view.k))best=null;
  if(best)return select(best);
  for(let i=0;i<35;i+=2)for(let j=0;j<16;j++){let X=x+i*Math.sin(j*.393),Z=z+i*Math.cos(j*.393);if(valid(X,Z))return select({x:X,z:Z,name:'New Town Pin'})}
  toast('Pick an open road or plaza in New Town');
 };
 render.route=b=>{cx=b.x;cz=b.z;zoom=6;building(b)};
 render.guideTo=p=>{
  panel.hidden=true;zoom=1;cx=p.x;cz=p.z;
  select(p);
  if(pin)toast('Route set · '+p.name)
 };
 render.locateTo=p=>{
  if(!p)return;
  panel.hidden=false;
  filter='all';
  filterBtns.forEach(b=>b.classList.toggle('active',b.dataset.filter==='all'));
  cx=p.x;cz=p.z;zoom=p.outline?1.8:1.3;
  select(p);
 };
 render.clear=clear;render.selected=()=>pin?.building;
 return render;
}
