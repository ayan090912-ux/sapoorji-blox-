import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {heightOf,high} from './plans.js';

// 6 curated interior design themes so every flat looks distinctly styled
const FLAT_THEMES=[
 {name:'Warm Terracotta', wall:'#f3ebe0', accent:'#b35f44', cloth:'#a35b43', wood:'#8a593a', tile:'#c9b394', rug:'#a66047', art:'#d98657', cab:'#7f6653', lamp:'#ffdfb0'},
 {name:'Coastal Minimal', wall:'#f4f7f9', accent:'#4b738c', cloth:'#4f7791', wood:'#b89c7d', tile:'#dce3e6', rug:'#6c8c9e', art:'#4a90a4', cab:'#5c7a8a', lamp:'#f2f7ff'},
 {name:'Sage Courtyard',  wall:'#eff2eb', accent:'#6c8770', cloth:'#55735c', wood:'#74563d', tile:'#d4cbb8', rug:'#819b84', art:'#5b8c60', cab:'#6e7e6c', lamp:'#fff2d1'},
 {name:'Modern Charcoal', wall:'#eceef0', accent:'#3e454c', cloth:'#cf9c36', wood:'#4b4642', tile:'#cfd3d6', rug:'#52585e', art:'#e0a838', cab:'#454c52', lamp:'#ffedd0'},
 {name:'Sunlit Ochre',    wall:'#f5efe1', accent:'#c99642', cloth:'#b85d46', wood:'#9c6d42', tile:'#dfd3b8', rug:'#cc9c54', art:'#d46b42', cab:'#8a7352', lamp:'#ffe5a8'},
 {name:'Indigo Loft',     wall:'#eceff5', accent:'#3b4b75', cloth:'#475a8a', wood:'#5c4332', tile:'#d2d6dc', rug:'#5d6c8f', art:'#6378b5', cab:'#49587a', lamp:'#e8efff'},
];

// Build only the active landing or flat. Mesh instances share materials;
// release all buffers and canvas textures on a change of address.
export function interior(q,phase){
 const {b,floor,unit,w,d}=q,scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.04,48);
 const themeIdx=Math.abs(((b.number||1)*7)+unit*3+floor*5)%FLAT_THEMES.length;
 const th=FLAT_THEMES[themeIdx];
 const night=phase==='night',sunset=phase==='evening',lamp=night?1:sunset?.55:.1;
 const key=new T.DirectionalLight(sunset?'#ffd7a0':'#fff4d8',night?.22:1.75);
 key.position.set(-3,6,5);
 scene.add(new T.HemisphereLight(night?'#d5d9ef':'#fffaf1','#c7ab91',night?.95:1.95),key);
 for(const x of [-w*.27,w*.27]){
  const L=new T.PointLight(th.lamp,5+lamp*11,13);L.position.set(x,3.05,0);scene.add(L);
 }
 const objects=[],batches=new Map(),resources=new Set();
 function add(x,y,z,W,H,D,col,kind='paint',rotation=0,ry=0){
  const k=kind==='bar'?'paint':kind;
  if(!batches.has(k))batches.set(k,[]);
  batches.get(k).push([x,y,z,W,H,D,col,rotation,ry])
 }
 const cylinder=(x,y,z,W,H,c)=>add(x,y,z,W,H,W,c,'cyl');
 const soft=(x,y,z,W,H,D,c)=>add(x,y,z,W,H,D,c,'soft');
 const wood=th.wood,white='#f0ece2',steel='#a8aca8',black='#303534',cloth=th.cloth;
 for(const p of q.parts){
  if(!p.name){
   let c=p.c;
   if(unit&&p.m==='wall')c=Math.abs(p.x-w/2)<.2?th.accent:th.wall;
   else if(unit&&p.m==='tile')c=th.tile;
   add(p.x,p.y,p.z,p.w,p.h,p.d,c,p.m,p.rotate);continue
  }
  const {x,z,w:W,d:D}=p;
  add(x,.016,z,W+.08,.008,D+.08,'#674e3d','shade');
  switch(p.name){
   case 'bed':{
    const dir=p.r?-1:1;
    add(x,.23,z,W,.34,D,wood,'wood');soft(x,.485,z,W,.25,D,'#f2e8d7');
    add(x,.64,z-dir*D/2,.08+W,1.05,.088,'#684733','wood');
    soft(x,.59,z+dir*.34,W+.05,.161,D*.61,cloth);
    for(let j=-1;j<=1;j+=2)soft(x+j*.344,.672,z-dir*.563,.64,.157,.404,white);
    for(let j=0;j<4;j++)add(x,.675,z+dir*(.67+.041*j),W,.009,.015,'#dccfb8');
    break;
   }
   case 'wardrobe':
    add(x,1.058,z,W,2.116,D,wood,'wood');add(x,1,z+D/2,.03,.27,.045,steel);break;
   case 'desk':case 'table':
    for(const a of [-1,1])for(const b of [-1,1])add(x+a*W*.39,.38,z+b*D*.35,.046,.76,.046,black);
    add(x,.779,z,W,.078,D,wood,'wood');
    add(x,.85,z,.32,.065,.235,'#8c4432');add(x,.893,z,.31,.018,.23,white);
    cylinder(x+.12,.98,z+.1,.11,.16,'#537674');break;
   case 'sofa':
    soft(x,.29,z,W,.37,D,cloth);soft(x+W*.41,.687,z,.198,.82,D,cloth);
    for(let j of [-1,1]){
     soft(x-.06,.508,z+j*D*.22,W*.74,.17,D*.425,cloth);
     soft(x+.18,.792,z+j*D*.222,.22,.57,D*.44,cloth);
     soft(x,.51,z+j*(D*.5-.06),W,.436,.145,cloth);
     soft(x-.017,.761,z+j*D*.295,.197,.355,.355,j===1?'#ca8f55':white)
    }break;
   case 'kitchen':{
    const dir=p.r?-1:1,N=4;
    add(x,.443,z,W,.87,D,'#735446','wood');
    for(let i=0;i<N;i++){
     const X=x-W*.5+W/N*(i+.5);
     add(X,.444,z+dir*D*.5,W/N-.019,.752,.045,th.cab);
     add(X,.752,z+dir*(D*.5+.038),.18,.025,.047,steel)
    }
    add(x,.917,z,W+.024,.073,D+.064,b.t===2?'#595553':'#302f2b','stone');
    add(x+.34,.96,z,.66,.026,.416,steel,'metal');add(x+.34,.978,z,.55,.022,.335,'#5e6563');
    cylinder(x+.34,1.16,z-dir*.247,.035,.42,steel);
    add(x+.34,1.352,z-dir*.166,.04,.039,.2,steel);
    for(let i=0;i<2;i++)cylinder(x-.73+i*.388,.982,z,.288,.058,black);
    if(dir===-1)for(const k of [-1,1])add(x+k*.471,2.13,z+.142,.91,.725,.392,'#bcac8c');
    break
   }
   case 'bath':
    soft(x,.342,z,.504,.424,.726,'#f5f4e9');soft(x,.96,z+(p.r?-.3:.3),.513,.56,.211,'#f6f6ee');
    soft(x,.578,z,.536,.081,.713,'#d7d7cd');add(x,1.18,z+(p.r?-.232:.232),.093,.034,.108,steel);break;
   case 'planter':
    add(x,.227,z,W,.445,D,'#a6674c');
    for(let j=-3;j<=3;j++){
     const X=x+.187*j;cylinder(X,.661,z,.036,.54,'#576a42');
     for(let k=0;k<7;k++)add(X+.088*Math.sin(k*4),.68+.082*k,z+.12*Math.cos(k),.097,.524,.207,k%2?'#486b42':'#6e8846','soft',Math.sin(k*4)*.79);
    }
  }
 }
 if(q.gym){/* dedicated fixtures */}else if(!unit){
  // Authentic Shukhobrishti corridor & lift lobby flooring pattern:
  // Granite perimeter border + ivory vitrified center + sandstone runner + diamond lift medallions
  for(const s of [-1,1]){
   // Outer dark granite border strips along both corridor walls
   add(0,.005,s*(d/2-.38),w-.22,.010,.56,'#59534c','stone');
   add(0,.006,s*(d/2-.72),w-.22,.011,.08,'#b59876'); // brass/sandstone pinstripe
   // Wall protective dado / wainscoting band (classic Indian township corridor)
   add(0,.58,s*(d/2-.095),w-.24,1.12,.03,'#d7cec0');
   add(0,1.15,s*(d/2-.098),w-.24,.065,.045,'#7c6c5c');
   // Center runner pin-stripes
   add(0,.006,s*.72,w-5.2,.011,.075,'#6b5d4f');
  }
  // Central runner infill (warm sandstone/granite accent between stairs)
  add(0,.004,0,w-5.2,.008,1.38,'#d1ba9a','tile');
  // Diamond lift lobby medallions directly in front of Lift A/B & center bay
  for(const mx of (high(b)?[-w*.32,0,w*.32]:[0])){
   add(mx,.008,0,1.05,.012,1.05,'#4d4741','stone',0,Math.PI/4);
   add(mx,.010,0,.62,.013,.62,'#e8e0cf','tile',0,Math.PI/4);
  }
  // Coir doormats & dark granite thresholds at every flat entrance door
  for(const dr of q.targets)if(dr.kind==='flat'){
   const dz=dr.z>0?d/2-.24:-d/2+.24;
   add(dr.x,.009,dz,1.38,.014,.32,'#46423d','stone');
   add(dr.x,.014,dz+(dr.z>0?-.32:.32),.88,.018,.52,'#7a5a3a'); // woven coir doormat
   // Subtle white doorbell switch box beside each flat door
   add(dr.x+.72,1.34,dz,.09,.13,.04,'#f2efe8');
   add(dr.x+.72,1.34,dz+(dr.z>0?-.02:.02),.035,.04,.02,'#e0b848');
  }
  // Real high-rise corridor safety & service fixtures
  for(const k of [-1,1]){
   add(k*w*.292,3.41,0,1.19,.041,.235,'#fff4db','light');
  }
  add(0,3.41,0,1.19,.041,.235,'#fff4db','light');
  // Red Fire-Hose Cabinet beside left core
  add(-w*.36,1.35,-d/2+.16,.78,1.12,.14,'#b82924');
  add(-w*.36,1.38,-d/2+.235,.54,.62,.02,'#d5e6eb','glass');
  // Electrical Meter / DB Shaft Panel beside right core
  add(w*.36,1.42,-d/2+.16,.92,1.42,.12,'#6f7572','metal');
  add(w*.36,1.42,-d/2+.225,.02,1.36,.02,'#343937');
  // Society Noticeboard (ground lobby & upper floor landings)
  add(0,1.48,-d/2+.135,1.65,1.02,.06,'#1f3f36');
  add(-.36,1.58,-d/2+.17,.36,.44,.015,'#f7f4eb');
  add(.12,1.50,-d/2+.17,.42,.36,.015,'#fff2cc');
  add(.50,1.62,-d/2+.17,.26,.30,.015,'#e8f3fa');
  // Glowing green EXIT signs above stair entries
  for(const st of q.targets)if(st.kind==='stairs'){
   add(st.x+(st.x<0?-.1:.1),2.58,st.z,.58,.24,.06,'#15a35a','light');
  }
  // Numbered storey markers are mounted above the circulation line.
  q.doors.push({label:floor?'LEVEL '+String(floor).padStart(2,'0'):'GROUND',angle:0,x:0,y:2.85,z:-d/2+.16})
 }else{
  // Room-specific realistic Shukhobrishti flooring inlays (wood beds, anti-skid bath, slate kitchen, terracotta balcony)
  for(const ar of q.areas){
   if(ar.name.startsWith('Bedroom'))add(ar.x,.008,ar.z,ar.w-.28,.012,ar.d-.28,wood,'wood');
   else if(ar.name.startsWith('Bath'))add(ar.x,.008,ar.z,ar.w-.22,.012,ar.d-.22,'#b8c0c2','tile');
   else if(ar.name==='Kitchen')add(ar.x,.008,ar.z,ar.w-.22,.012,ar.d-.22,'#6f6e6b','stone');
   else if(ar.name==='Balcony')add(ar.x,.010,ar.z,ar.w-.18,.012,ar.d-.18,'#ba7a56','tile');
  }
  for(let i=0;i<3;i++)for(let k of [-1,1])cylinder((i-1)*w*.312,3.41,k*d*.275,.22,.045,'#fff4cd');
  const hall=q.areas.find(a=>['Hall','Showroom','Lounge'].includes(a.name));
  const X=hall.x,Z=hall.z;
  const balcony=q.areas.find(a=>a.name==='Balcony');
  const bx=balcony.x,bz=balcony.z-balcony.d/2;
  cylinder(X,3.15,Z,.065,.62,black);cylinder(X,2.86,Z,.34,.14,'#534139');
  for(let i=0;i<3;i++){
   const blade=new T.Mesh(new T.BoxGeometry(.18,.037,1.05),new T.MeshStandardMaterial({color:'#594130'}));
   resources.add(blade.material);resources.add(blade.geometry);scene.add(blade);objects.push(blade)
  }
  for(const s of [-1,1])for(let j=0;j<8;j++)add(bx+s*(1.18+j*.058),1.28,bz-.102, .068,2.52,.041+.044*(j%2),j%2?'#d2b896':'#bfa17c')
  // Curated flat styling: themed area rug, framed artwork above sofa, potted indoor plant & TV
  add(X,.012,Z,Math.min(3.4,hall.w*.62),.018,Math.min(2.6,hall.d*.52),th.rug);
  add(X,.018,Z,Math.min(3.1,hall.w*.54),.014,Math.min(2.3,hall.d*.45),th.wall);
  add(X,.022,Z,Math.min(2.7,hall.w*.46),.012,Math.min(1.9,hall.d*.38),th.rug);
  // Framed artwork mounted above the sofa on hall's right partition wall
  const sofa=q.parts.find(o=>o.name==='sofa');
  if(sofa){
   const wx=sofa.x+sofa.w/2+.06;
   add(wx,2.08,sofa.z,.05,.96,1.38,wood,'wood');
   add(wx-.02,2.08,sofa.z,.04,.82,1.22,th.art);
   add(wx-.03,2.18,sofa.z-.22,.04,.32,.46,white);
  }
  // Potted indoor plant tucked neatly in the corner next to the balcony
  const px=bx+Math.min(1.5,balcony.w*.38),pz=bz-.48;
  cylinder(px,.26,pz,.38,.52,'#a6674c');
  cylinder(px,.78,pz,.06,.56,'#4b5d39');
  for(let k=0;k<5;k++)soft(px+.16*Math.cos(k*1.25),1.1+.1*(k%2),pz+.16*Math.sin(k*1.25),.28,.34,.22,k%2?'#3d7843':'#5b944f');
  // Cozy Roblox-style apartment finishing touches: ceiling cornice trim, warm floor lamp & sheer curtains
  add(0,3.38,-d/2+.18,w-.3,.12,.14,'#f8f4ec');
  add(0,3.38,d/2-.18,w-.3,.12,.14,'#f8f4ec');
  // Standing floor lamp beside the sofa
  if(sofa){
   const lx=sofa.x,lz=sofa.z-sofa.d/2-.38;
   cylinder(lx,.04,lz,.42,.08,black);
   cylinder(lx,.92,lz,.05,1.76,black);
   cylinder(lx,1.82,lz,.48,.34,th.lamp);
  }
  // Balcony sheer curtains flanking the sliding glass door
  for(const s of [-1,1])add(bx+s*1.28,1.35,bz-.18,.34,2.46,.12,th.wall);
  // Kitchen mini-fridge & microwave accent
  const kProp=q.parts.find(o=>o.name==='kitchen');
  if(kProp){
   add(kProp.x-kProp.w/2+.42,1.22,kProp.z,.48,.36,.38,'#e8ecef','metal');
   add(kProp.x-kProp.w/2+.42,1.22,kProp.z+(kProp.r?-.2:.2),.26,.22,.04,'#1e2328');
  }
 }
 for(const p of q.doors){
  const wide=p.label.length>5,cv=document.createElement('canvas');cv.width=384;cv.height=96;
  const ctx=cv.getContext('2d');ctx.fillStyle='#20312c';ctx.fillRect(0,0,384,96);
  ctx.strokeStyle='#cdb48a';ctx.lineWidth=3;ctx.strokeRect(5,5,374,86);
  ctx.fillStyle='#fff6da';ctx.font='bold 55px system-ui';ctx.textAlign='center';ctx.fillText(p.label,192,68,349);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(wide?1.11:.645,wide?.29:.205),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  m.position.set(p.x,p.y||1.67,p.z);m.rotation.y=p.angle;
  scene.add(m);resources.add(m.geometry);resources.add(m.material);resources.add(tex)
 }
 const dummy=new T.Object3D(),tint=new T.Color();
 for(const [kind,items] of batches){
  const geo=kind==='soft'?new RoundedBoxGeometry(1,1,1,2,.129):kind==='cyl'?new T.CylinderGeometry(.5,.5,1,16):new T.BoxGeometry();
  const mat=kind==='light'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:kind==='metal'?.32:kind==='tile'&&b.t===2?.31:.75,metalness:kind==='metal'?.46:0});
  if(kind==='shade'){mat.transparent=true;mat.opacity=.31}
  if(kind!=='light'){
   mat.customProgramCacheKey=()=>kind+'-inside-'+b.t;
   mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 roomP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     roomP=(instanceMatrix*vec4(position,1.)).xyz;
    `);
    s.fragmentShader='varying vec3 roomP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 pt=roomP;
     float grain=fract(sin(dot(floor((pt.xz+pt.y)*193.),vec2(3.145,17.132)))*2382.54);
     diffuseColor.rgb*=.963+.059*grain;
     ${kind==='wall'?'diffuseColor.rgb*=.63+.37*smoothstep(.0,.5,min(pt.y,3.45-pt.y));':''}
     ${kind==='wood'?'diffuseColor.rgb*=.86+.11*sin(197.*(pt.x+pt.z)+2.*sin(pt.y*7.+pt.x*26.));':''}
     ${kind==='tile'?`
      vec2 t=abs(fract(pt.xz/${b.t===0?'.39':'.61'})-.5);
      diffuseColor.rgb*=.96-.14*smoothstep(.483,.499,max(t.x,t.y));
      float edge=min(${(w/2).toFixed(3)}-abs(pt.x),${(d/2).toFixed(3)}-abs(pt.z));
      diffuseColor.rgb*=.72+.28*smoothstep(0.,.5,edge);
     `:''}
    `)
   }
  }
  if(kind==='glass'){mat.emissive.set(night?'#172231':'#b9d4db');mat.emissiveIntensity=night?.16:.87}
  const mesh=new T.InstancedMesh(geo,mat,items.length);
  items.forEach(([x,y,z,W,H,D,col,rz,ry],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(W,H,D);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,tint.set(col))
  });
  resources.add(geo);resources.add(mat);resources.add(mesh);scene.add(mesh)
 }
 return {scene,draw(renderer,p,time){
  if(objects.length){
   const hall=q.areas.find(a=>['Hall','Showroom','Lounge'].includes(a.name));
   objects.forEach((o,i)=>{const a=time*3+i*2.0944;o.position.set(hall.x+Math.sin(a)*.58,2.85,hall.z+Math.cos(a)*.58);o.rotation.y=a})
  }
  camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?68:60;camera.updateProjectionMatrix();
  camera.position.set(p.x,p.eye+p.bob,p.z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true
 },dispose(){for(const r of resources)r.dispose();scene.clear()}}
}

// Map the panorama into the selected building's actual transform. No off-site skybox.
export function placeCamera(camera,q,p){
 const {b,roof,unit}=q;
 const c=Math.cos(b.a),s=Math.sin(b.a),count=Math.ceil(b.perFloor/2);
 let x=p.x,z=p.z,y=heightOf(b)+1.62,angle=-b.a;
 if(!roof){
  const front=!b.cluster||unit<=count,sign=front?1:-1;
  const n=b.cluster?(front?count:b.perFloor-count):2;
  const col=front?unit:unit-count;
  const balc=q.targets.find(t=>t.kind==='room'&&t.name==='Balcony');
  x=sign*((col-(n+1)*.5)*b.w/(n+.55)+(p.x-(balc?balc.x:0))*.16);
  z=sign*(b.d/2+2.19+(p.z-q.d*.5)*.16);y=5.52+(q.floor-1)*2.75;
  if(!front)angle+=Math.PI
 }
 camera.position.set(b.x+c*x-s*z,y+(p.eye-1.62)+p.bob,b.z+s*x+c*z);
 camera.rotation.set(p.pitch,angle+p.yaw,0,'YXZ');
 camera.fov=camera.aspect<1?68:60;camera.updateProjectionMatrix()
}
