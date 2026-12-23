// Both the address preview and the in-flat map use the walkable plan.
export function floorMap(cv,q,player=null){
 const g=cv.getContext('2d'),w=cv.width,h=cv.height;
 const balcony=q.areas.find(a=>a.name==='Balcony');
 const extra=Math.max(0,balcony.z+balcony.d/2-q.d/2);
 const k=Math.min((w-34)/q.w,(h-44)/(q.d+extra));
 g.resetTransform();g.fillStyle='#132c2a';g.fillRect(0,0,w,h);
 g.save();g.translate(w/2,(h-extra*k)/2);g.scale(k,k);
 function box(x,z,W,D,color){
  g.fillStyle=color;g.fillRect(x-W/2,z-D/2,W,D)
 }
 for(const s of q.slab?.length?q.slab:[{x:0,z:0,w:q.w,d:q.d}])box(s.x,s.z,s.w,s.d,'#fcf1da');
 for(const a of q.areas){
  const c=a.name.startsWith('Bath')||a.name==='WC'?'#cbe1ec':a.name.startsWith('Bedroom')?'#f3dcc3':
   a.name==='Balcony'?'#cbe0b1':a.name==='Kitchen'?'#ceded8':'#fcf1da';
  box(a.x,a.z,a.w,a.d,c)
 }
 for(const s of q.solids)box(s.x,s.z,s.w,s.d,'#3d514d');
 for(const {x,z,w:W,d:D,name,m,r} of q.parts){
  if(m==='glass'&&D<.1)box(x,z,W,.1,'#70aeb9');
  if(!name)continue;
  box(x,z,W-.09,D-.09,['desk','table','wardrobe'].includes(name)?'#b9875e':'#faf9ed');
  if(name==='bed'){
   const s=r?-1:1;
   box(x,z+.31*s,W-.11,D-.72,'#9aabb6');
   for(const t of [-1,1])box(x+.39*t,z-.66*s,.64,.36,'#e8dac4')
  }
  if(name==='sofa')for(let i=-1;i<=1;i++)box(x,z+i*D*.302,W*.78,D*.29,'#cb906e');
  if(name==='kitchen')box(x+.42,z,.55,.39,'#78abb7')
 }
 for(const door of q.doors)if(door.label==='Landing')box(door.x,door.z,.26,1.24,'#c77236');
 for(const t of q.targets){
  if(t.kind!=='room'&&t.kind!=='back')continue;
  if(t.kind==='back'){
   // The player spawns just inside this door. Align the text with the
   // jamb so the marker can remain at its true position on both plans.
   const side=q.mirrored?-1:1;
   g.save();g.translate(t.x+side*.593,t.z);g.rotate(side*Math.PI/2);
   g.textAlign='center';g.textBaseline='middle';g.font='bold .36px system-ui';
   box(0,0,1.54,.46,'#ffe0c2');g.fillStyle='#6d3d1b';g.fillText('Entry',0,0,1.37);g.restore();
   continue
  }
  const area=q.areas.find(a=>a.name===t.name);
  const width=area?Math.min(3.9,area.w-.21):1.8;
  const text=t.name;
  const sz=Math.min(.48,30/k);
  g.textAlign='center';g.textBaseline='middle';g.font='bold '+sz+'px system-ui';
  const x=area&&(text.startsWith('Bedroom')||text==='Kitchen')?area.x:t.x;
  const y=text==='Kitchen'&&q.b.bhk===1?t.z+.25:t.z;
  const pad=Math.min(width,g.measureText(text).width+.26);
  box(x,y,pad,sz*1.38,'#fffdf2ed');
  g.fillStyle='#19362f';g.fillText(text,x,y,width-.12)
 }
 if(player){
  g.translate(player.x,player.z);g.rotate(-player.yaw);g.scale(.78,.78);
  g.fillStyle='#00875c';g.strokeStyle='#fff';g.lineWidth=.085;
  g.beginPath();g.moveTo(0,-.51);g.lineTo(-.35,.33);g.lineTo(0,.22);g.lineTo(.35,.33);g.closePath();g.fill();g.stroke()
 }
 g.restore()
}
