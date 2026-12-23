// Living township ecosystem: street dogs, street cats (pettable + follow!),
// cows, goats, rabbits, squirrels, ducks, swans, koi fish, peacocks,
// scattering pigeons & crows, soaring parakeets/egrets, butterflies & fireflies.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {lake} from './layout.js';

const _rCache=new Map();
const rGeo=(w,h,d,r=.04)=>{
 const k=`${w}|${h}|${d}|${r}`;
 if(!_rCache.has(k))_rCache.set(k,new RoundedBoxGeometry(w,h,d,1,Math.min(r,Math.min(w,h,d)*.38)));
 return _rCache.get(k);
};
const _mCache=new Map();
const mat=(c,r=.9,emissive=null,ei=0)=>{
 const k=c+'|'+r+'|'+(emissive||'')+'|'+ei;
 if(!_mCache.has(k)){
  const o=new T.MeshStandardMaterial({color:c,roughness:r,metalness:0});
  if(emissive){o.emissive=new T.Color(emissive);o.emissiveIntensity=ei;}
  _mCache.set(k,o);
 }
 return _mCache.get(k);
};
const sphereGeo=new T.SphereGeometry(.5,14,10);
const pawsShadow=new T.CircleGeometry(1,20);
const soft=new T.MeshBasicMaterial({color:'#251d1a',transparent:true,opacity:.23,depthWrite:false});
const tails=new Map();
function plumage(tail,cat,color,accent){
 const curve=new T.CatmullRomCurve3((cat?[[0,0,0],[0,.09,-.065],[.026,.29,-.105],[.055,.41,-.064],[.048,.425,.01]]:[[0,0,0],[0,.105,-.14],[0,.255,-.215],[0,.35,-.14],[0,.32,-.057]]).map(a=>new T.Vector3(...a)));
 if(!tails.has(cat))tails.set(cat,new T.TubeGeometry(curve,14,cat?.023:.036,8,false));
 addPart(tail,tails.get(cat),color,0,0,0);
 const tip=curve.getPoint(1),d=cat?.054:.083;
 addPart(tail,sphereGeo,accent,tip.x,tip.y,tip.z,d,d,d);
}
function contact(root,cat){
 const shade=new T.Mesh(pawsShadow,soft);shade.rotation.x=-Math.PI/2;
 shade.scale.set(cat?.152:.22,cat?.317:.49,1);shade.position.y=.015;root.add(shade);
}
const coneGeo=new T.ConeGeometry(.5,1,6);
const cylGeo=new T.CylinderGeometry(.5,.5,1,8);

function addPart(parent,geo,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,rough=.91){
 const m=new T.Mesh(geo,mat(color,rough));
 m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);
 m.castShadow=true;m.receiveShadow=true;
 parent.add(m);return m;
}
function addBox(parent,color,x,y,z,w,h,d,r=.04,rx=0,ry=0,rz=0){
 const m=new T.Mesh(rGeo(w,h,d,r),mat(color,.91));
 m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
 m.castShadow=true;m.receiveShadow=true;
 parent.add(m);return m;
}

function makeDog(color='#c48c4f',accent='#e6d8c3'){
 const g=new T.Group(),body=new T.Group();g.add(body);
 // Continuous organic Indian Indie torso (smooth bridged ribcage + waist + haunches, matte fur)
 addPart(body,cylGeo,color,0,.44,.01,.28,.54,.31,Math.PI/2);
 addPart(body,sphereGeo,color,0,.46,.19,.34,.34,.38); // chest/shoulders
 addPart(body,sphereGeo,color,0,.43,-.18,.30,.30,.38); // rounded haunches
 addPart(body,sphereGeo,accent,0,.39,.25,.24,.24,.25); // soft pale brisket
 // Tapered neck smoothly joined into skull
 addPart(body,cylGeo,color,0,.56,.34,.19,.24,.20,-.42);
 const head=new T.Group();head.position.set(0,.66,.44);body.add(head);
 addPart(head,sphereGeo,color,0,.04,0,.26,.24,.28); // cranium
 addPart(head,cylGeo,accent,0,-.02,.14,.11,.19,.13,Math.PI/2); // sleek muzzle
 addPart(head,sphereGeo,'#18181b',0,.01,.24,.062,.05,.052,.0,.0,.0,.28); // slightly glossy nose
 for(const s of [-1,1]){
  // Natural dark brown almond eyes (eliminating cartoon anime dots)
  addPart(head,sphereGeo,'#2b1a12',s*.078,.075,.11,.040,.036,.030,0,0,0,.22);
  addPart(head,sphereGeo,'#0e0e10',s*.080,.076,.122,.022,.024,.018,0,0,0,.15);
  // Folded Indian Pariah ears
  addPart(head,sphereGeo,'#5e3e24',s*.13,.09,-.01,.065,.15,.11,.18,0,s*.40);
 }
 // Muted woven collar + brass tag
 addPart(body,cylGeo,'#215c5a',0,.56,.35,.26,.055,.24,.5);
 addPart(body,sphereGeo,'#c99c38',0,.47,.42,.055,.055,.025,0,0,0,.35);
 // Curved feathered Indie tail
 const tail=new T.Group();tail.position.set(0,.49,-.36);body.add(tail);
 plumage(tail,false,color,accent);contact(g,false);
 // 4 articulated tapered legs + grounded paws
 const legs=[];
 for(const [lx,lz,rear] of [[-.10,.22,false],[.10,.22,false],[-.10,-.23,true],[.10,-.23,true]]){
  const leg=new T.Group();leg.position.set(lx,.36,lz);body.add(leg);
  if(rear)addPart(leg,sphereGeo,color,0,-.06,0,.115,.20,.14);
  addPart(leg,cylGeo,color,0,-.10,0,.092,.21,.095,-.10);
  addPart(leg,cylGeo,color,0,-.23,0,.068,.20,.072,.08);
  addPart(leg,sphereGeo,accent,0,-.33,.025,.088,.055,.115);
  legs.push(leg);
 }
 return {root:g,body,head,tail,legs};
}

function makeCat(color='#e68a3e',accent='#fff5e6'){
 const g=new T.Group(),body=new T.Group();g.add(body);
 // Sleek rounded feline torso + haunches
 addPart(body,sphereGeo,color,0,.30,.10,.24,.23,.32);
 addPart(body,sphereGeo,color,0,.31,-.12,.22,.22,.28);
 addPart(body,sphereGeo,accent,0,.24,.14,.16,.14,.20);
 const head=new T.Group();head.position.set(0,.43,.28);body.add(head);
 addPart(head,sphereGeo,color,0,.02,0,.22,.19,.20);
 addPart(head,sphereGeo,accent,0,-.02,.10,.12,.08,.09); // cheek puffs
 addPart(head,sphereGeo,'#f09da6',0,.0,.14,.042,.032,.035); // pink nose
 for(const s of [-1,1]){
  addPart(head,sphereGeo,'#ffffff',s*.054,.052,.12,.009,.012,.008);
  for(let i=0;i<3;i++)addPart(body,sphereGeo,'#67422e',s*.089,.355,-.115+i*.09,.039,.107,.026,0,0,s*.38);
  addPart(head,sphereGeo,'#2f7a44',s*.06,.045,.09,.042,.048,.03);
  addPart(head,sphereGeo,'#141418',s*.06,.045,.11,.02,.035,.015); // vertical pupil
  addPart(head,coneGeo,color,s*.08,.13,0,.075,.11,.065,0,0,-s*.12); // ears
  addPart(head,coneGeo,'#f0b3ba',s*.08,.125,.02,.04,.07,.03,0,0,-s*.12); // inner pink ear
  // Subtle whiskers
  for(const wy of [-.02,.01])addBox(head,'#f5f2eb',s*.13,wy,.10,.10,.008,.008,0,0,0,s*.12);
 }
 // Graceful S-curved cat tail
 const tail=new T.Group();tail.position.set(0,.34,-.25);body.add(tail);
 plumage(tail,true,color,accent);contact(g,true);
 const legs=[];
 for(const [lx,lz] of [[-.07,.16],[.07,.16],[-.07,-.16],[.07,-.16]]){
  const leg=new T.Group();leg.position.set(lx,.22,lz);body.add(leg);
  addBox(leg,color,0,-.10,0,.058,.22,.058,.025);
  addPart(leg,sphereGeo,accent,0,-.20,.02,.068,.048,.085); // dainty paw
  legs.push(leg);
 }
 return {root:g,body,head,tail,legs};
}

function makeCow(color='#e6dfd3',spot='#4d3c31'){
 const g=new T.Group(),body=new T.Group();g.add(body);
 addPart(body,cylGeo,color,0,1.02,0,.68,1.18,.70,Math.PI/2);
 addPart(body,sphereGeo,color,0,1.06,.48,.74,.74,.68);
 addPart(body,sphereGeo,color,0,1.02,-.52,.72,.70,.68);
 addPart(body,sphereGeo,spot,.24,1.12,.16,.38,.36,.52);
 addPart(body,sphereGeo,spot,-.22,1.00,-.36,.40,.38,.52);
 addPart(body,cylGeo,color,0,1.18,.76,.38,.42,.38,-.55);
 const head=new T.Group();head.position.set(0,1.24,.94);body.add(head);
 addPart(head,sphereGeo,color,0,.02,0,.40,.38,.46);
 addPart(head,sphereGeo,'#cfa999',0,-.09,.22,.28,.22,.24);
 for(const s of [-1,1]){
  addPart(head,sphereGeo,'#18181b',s*.14,.08,.20,.05,.046,.035,0,0,0,.22);
  addPart(head,sphereGeo,color,s*.24,.04,.02,.18,.08,.11,0,0,-s*.25);
  addPart(head,coneGeo,'#c4b9a3',s*.15,.25,-.02,.06,.18,.06,0,0,-s*.35);
 }
 const tail=new T.Group();tail.position.set(0,1.14,-.82);body.add(tail);
 addPart(tail,cylGeo,color,0,-.26,-.04,.055,.52,.055,.12);
 addPart(tail,sphereGeo,spot,0,-.54,-.06,.11,.14,.11);
 const shade=new T.Mesh(pawsShadow,soft);shade.rotation.x=-Math.PI/2;shade.scale.set(.52,.98,1);shade.position.y=.018;g.add(shade);
 const legs=[];
 for(const [lx,lz] of [[-.24,.50],[.24,.50],[-.24,-.50],[.24,-.50]]){
  const leg=new T.Group();leg.position.set(lx,.70,lz);body.add(leg);
  addPart(leg,cylGeo,color,0,-.34,0,.15,.66,.15);
  addPart(leg,cylGeo,'#2d2926',0,-.66,0,.16,.10,.16);
  legs.push(leg);
 }
 return {root:g,body,head,tail,legs};
}

function makeGoat(color='#d8cfc0'){
 const g=new T.Group(),body=new T.Group();g.add(body);
 addBox(body,color,0,.58,0,.38,.36,.78,.10);
 const head=new T.Group();head.position.set(0,.78,.42);body.add(head);
 addBox(head,color,0,.02,0,.24,.24,.30,.07);
 for(const s of [-1,1]){
  addPart(head,coneGeo,'#9c9282',s*.08,.20,-.04,.05,.16,.05,-.35,0,-s*.2);
  addPart(head,sphereGeo,'#18181b',s*.08,.05,.14,.035,.035,.03);
 }
 const tail=new T.Group();tail.position.set(0,.68,-.38);body.add(tail);
 addBox(tail,color,0,.08,-.06,.06,.16,.06,.02,.45,0,0);
 const legs=[];
 for(const [lx,lz] of [[-.12,.26],[.12,.26],[-.12,-.26],[.12,-.26]]){
  const leg=new T.Group();leg.position.set(lx,.42,lz);body.add(leg);
  addBox(leg,color,0,-.21,0,.085,.42,.085,.025);
  legs.push(leg);
 }
 return {root:g,body,head,tail,legs};
}

function makeRabbit(color='#f5efe6'){
 const g=new T.Group(),body=new T.Group();g.add(body);
 addPart(body,sphereGeo,color,0,.18,0,.28,.24,.34);
 addPart(body,sphereGeo,color,0,.27,.16,.20,.19,.20);
 addPart(body,sphereGeo,'#ffffff',0,.17,-.18,.12,.12,.12); // cotton tail
 for(const s of [-1,1]){
  addPart(body,sphereGeo,color,s*.06,.42,.13,.06,.20,.05,0,0,-s*.12);
  addPart(body,sphereGeo,'#18181b',s*.06,.29,.25,.03,.03,.03);
 }
 return {root:g,body};
}

function makeSquirrel(){
 const g=new T.Group(),body=new T.Group();g.add(body);
 addPart(body,sphereGeo,'#8f6239',0,.11,0,.13,.12,.26);
 addPart(body,sphereGeo,'#a8794c',0,.15,.13,.11,.10,.11);
 const tail=new T.Group();tail.position.set(0,.16,-.10);body.add(tail);
 addPart(tail,sphereGeo,'#7a4f2b',0,.10,-.08,.11,.22,.16,-.45);
 return {root:g,body,tail};
}

function makeDuck(white=false){
 const g=new T.Group();
 const c=white?'#faf8f2':'#5b7346',headC=white?'#faf8f2':'#245e3d';
 addPart(g,sphereGeo,c,0,.14,0,.44,.28,.62);
 addPart(g,sphereGeo,headC,0,white?.42:.32,.24,.22,white?.34:.22,.22);
 addBox(g,'#eb9828',0,white?.44:.30,.38,.12,.06,.16,.02); // beak
 return {root:g};
}

function makePeacock(){
 const g=new T.Group();
 addPart(g,sphereGeo,'#1a5c7a',0,.48,0,.38,.36,.58);
 addPart(g,cylGeo,'#117a9b',0,.78,.24,.10,.46,.10,-.15);
 addPart(g,sphereGeo,'#117a9b',0,1.02,.29,.16,.15,.18);
 addBox(g,'#e6b83c',0,.99,.40,.06,.05,.12,.01);
 // Ornate iridescent fan tail
 const fan=new T.Group();fan.position.set(0,.56,-.28);g.add(fan);
 for(let i=-4;i<=4;i++){
  const a=i*.24;
  const f=addBox(fan,i%2?'#1c9c6b':'#2471a3',Math.sin(a)*.45,Math.cos(a)*.45,-.02,.18,.62,.04,.02,0,0,-a);
  addPart(f,sphereGeo,'#f0c243',0,.20,.03,.08,.09,.03);
 }
 return {root:g,fan};
}

function makeBird(color='#5a626a',wingColor='#3e454c',scale=1){
 const g=new T.Group();g.scale.setScalar(scale);
 addPart(g,sphereGeo,color,0,0,0,.22,.16,.38);
 const wL=new T.Group(),wR=new T.Group();
 wL.position.set(-.09,.02,0);wR.position.set(.09,.02,0);g.add(wL,wR);
 addBox(wL,wingColor,-.22,0,0,.42,.04,.22,.01);
 addBox(wR,wingColor,.22,0,0,.42,.04,.22,.01);
 return {root:g,wL,wR};
}

function makeHeart(){
 const g=new T.Group();
 const m=mat('#ff4f79',.3,'#ff2e63',.65);
 const a=new T.Mesh(sphereGeo,m);a.position.set(-.09,.08,0);a.scale.setScalar(.20);
 const b=new T.Mesh(sphereGeo,m);b.position.set(.09,.08,0);b.scale.setScalar(.20);
 const c=new T.Mesh(coneGeo,m);c.position.set(0,-.05,0);c.rotation.x=Math.PI;c.scale.set(.32,.26,.20);
 g.add(a,b,c);g.visible=false;return g;
}

export function wildlife(scene,world,clear=()=>true){
 const dogs=[],cats=[],cows=[],goats=[],rabbits=[],squirrels=[],ducks=[],fish=[],groundBirds=[],skyBirds=[],butterflies=[],fireflies=[],peacocks=[];
 const petPoints=[];
 const hearts=[];

 // 1. Street Dogs (12 friendly Indies across Garden Walk, C-Gate Market, J-Gate & lanes)
 const dogData=[
  ['Bruno',702,554,'#d49b5a','#f2e6d5'],
  ['Tiger',721,563,'#b8763e','#e8d5b7'],
  ['Moti',1156,580,'#d4c2a8','#8a6342'],
  ['Sheru',1182,580,'#2e2a27','#c9935a'],
  ['Rani',1174,572,'#c9935a','#f5efe6'],
  ['Chintu',748,616,'#8c5e3a','#e8d8c0'],
  ['Rocky',688,546,'#d8ccb8','#5c4a3d'],
  ['Simba',215,480,'#cf8c42','#fff2de'],
  ['Buddy',755,730,'#e8d5b7','#a36b3c'],
  ['Kalu',924,552,'#262426','#5c524a'],
  ['Golu',455,546,'#d49b5a','#ffffff'],
  ['Max',1142,462,'#9c6b43','#f0e2cf'],
 ];
 for(const [name,x,z,c1,c2] of dogData){
  const m=makeDog(c1,c2);m.root.position.set(x,.06,z);scene.add(m.root);
  const h=makeHeart();scene.add(h);
  const d={kind:'dog',name,homeX:x,homeZ:z,x,z,angle:Math.random()*6.28,tx:x,tz:z,wait:Math.random()*3,happyUntil:0,follow:false,heart:h,heartT:0,...m};
  dogs.push(d);
  const pt={x,z,type:'pet',petRef:d,name:name+' (Street Dog)',description:'Friendly neighbourhood Indie dog. Press E to pet or let them follow you!'};
  petPoints.push(pt);world.points.push(pt);d.point=pt;
 }

 // 2. Street Cats (10 cute strays near shops, benches & residential porches)
 const catData=[
  ['Milo',725,543,'#e68a3e','#fff5e6'],
  ['Luna',759,734,'#242429','#ffffff'],
  ['Chikoo',1169,586,'#f2e6d5','#b86b3a'],
  ['Simi',1189,588,'#8c9196','#dce0e3'],
  ['Billi',794,625,'#d4a359','#fff5e6'],
  ['Oreo',452,543,'#1e1e24','#ffffff'],
  ['Kiki',932,544,'#e68a3e','#f5c68c'],
  ['Neko',210,492,'#c99c72','#ffffff'],
  ['Ginger',706,579,'#d96c2b','#fff0db'],
  ['Snow',636,545,'#f7f5f0','#e8d8c8'],
 ];
 for(const [name,x,z,c1,c2] of catData){
  const m=makeCat(c1,c2);m.root.position.set(x,.06,z);scene.add(m.root);
  const h=makeHeart();scene.add(h);
  const c={kind:'cat',name,homeX:x,homeZ:z,x,z,angle:Math.random()*6.28,tx:x,tz:z,wait:Math.random()*4,happyUntil:0,follow:false,heart:h,heartT:0,...m};
  cats.push(c);
  const pt={x,z,type:'pet',petRef:c,name:name+' (Street Cat)',description:'Neighbourhood cat. Press E to pet & cuddle!'};
  petPoints.push(pt);world.points.push(pt);c.point=pt;
 }

 // 3. Grazing Cows (6 along outer green edges & South Park verge)
 const cowSpots=[[1128,842,'#f2ede4','#4a3b32'],[1148,864,'#8c583a','#e8ded0'],[1020,836,'#f5f2eb','#262320'],[632,208,'#b87c4a','#f2e6d5'],[788,248,'#f2ede4','#7d4b32'],[1215,612,'#f5f2eb','#524136']];
 for(const [x,z,c1,c2] of cowSpots){
  const m=makeCow(c1,c2);m.root.position.set(x,.06,z);scene.add(m.root);
  cows.push({x,z,homeX:x,homeZ:z,angle:Math.random()*6.28,phase:Math.random()*6.28,...m});
 }

 // 4. Goats (6 grazing near outer lawns & market corner)
 for(const [x,z,c] of [[1162,616,'#d8cfc0'],[1198,616,'#4d4640'],[1116,872,'#ece6dc'],[1036,804,'#9e8468'],[642,272,'#f2ede4'],[776,204,'#594f46']]){
  const m=makeGoat(c);m.root.position.set(x,.06,z);scene.add(m.root);
  goats.push({x,z,homeX:x,homeZ:z,angle:Math.random()*6.28,phase:Math.random()*6.28,...m});
 }

 // 5. Rabbits (8 hopping around gardens & play garden)
 for(let i=0;i<8;i++){
  const [hx,hz]=i<4?[635+(i-1.5)*5,541+(i%2)*4]:[925+(i-5)*6,494+(i%2)*5];
  const m=makeRabbit(i%3===0?'#f5efe6':i%3===1?'#c9b6a3':'#8a7e72');
  m.root.position.set(hx,.06,hz);scene.add(m.root);
  rabbits.push({homeX:hx,homeZ:hz,x:hx,z:hz,angle:i,phase:i*1.3,...m});
 }

 // 6. Palm Squirrels (8 scurrying near trees)
 for(let i=0;i<8;i++){
  const hx=675+i*12,hz=550+(i%2?8:-6);
  const m=makeSquirrel();m.root.position.set(hx,.06,hz);scene.add(m.root);
  squirrels.push({homeX:hx,homeZ:hz,x:hx,z:hz,angle:i,phase:i*1.7,...m});
 }

 // 7. Ducks & White Swans swimming on the pond
 for(let i=0;i<8;i++){
  const isSwan=i>=6;
  const base=lake[i%lake.length];
  const m=makeDuck(isSwan);m.root.position.set(base[0],.16,base[1]);
  if(isSwan)m.root.scale.setScalar(1.38);
  scene.add(m.root);
  ducks.push({cx:base[0],cz:base[1],rx:isSwan?11:8+i%4,rz:5+i%3,speed:.18+(i%3)*.06,phase:i*.9,...m});
 }

 // 8. Koi / Pond Fish gliding just under water surface
 const koiColors=['#ff6b2b','#ffd23f','#f5f2eb','#e63946'];
 for(let i=0;i<14;i++){
  const base=lake[i%lake.length];
  const m=addPart(scene,sphereGeo,koiColors[i%koiColors.length],base[0],.12,base[1],.28,.12,.68);
  fish.push({mesh:m,cx:base[0],cz:base[1],rx:6+i%5,rz:3.5+(i%3),speed:.55+(i%4)*.12,phase:i*1.1});
 }

 // 9. Peacocks in South Park & East Garden
 for(const [x,z] of [[1138,848],[928,498]]){
  const m=makePeacock();m.root.position.set(x,.06,z);scene.add(m.root);
  peacocks.push({x,z,phase:x,...m});
 }

 // 10. Ground Pigeons & Crows (peck around plaza & scatter into air when approached!)
 for(let i=0;i<16;i++){
  const isCrow=i%3===0;
  const hx=i<10?702+Math.sin(i*1.7)*22:1172+Math.cos(i*2.1)*14;
  const hz=i<10?555+Math.cos(i*1.3)*14:584+Math.sin(i*1.9)*12;
  const m=makeBird(isCrow?'#1f2328':'#8a96a3',isCrow?'#15181c':'#58636e',isCrow?1.15:.85);
  m.root.position.set(hx,.14,hz);scene.add(m.root);
  groundBirds.push({homeX:hx,homeZ:hz,x:hx,y:.14,z:hz,vx:0,vy:0,vz:0,flying:false,angle:i,...m});
 }

 // 11. Soaring Parakeets, Egrets & Sparrows above pond & towers
 const skyPalettes=[['#39a853','#2b8a3e',1.0],['#f5f7fa','#dce2e8',1.45],['#8d6e63','#5d4037',.8]];
 for(let i=0;i<14;i++){
  const [c,wc,sc]=skyPalettes[i%skyPalettes.length];
  const m=makeBird(c,wc,sc);scene.add(m.root);
  skyBirds.push({cx:680+(i%5)*70,cz:510+(i%4)*55,r:30+(i%4)*16,h:14+(i%5)*5,speed:.14+(i%4)*.04,phase:i*.8,...m});
 }

 // 12. Butterflies (day) & glowing Fireflies (evening/night)
 const bCols=['#ff9f43','#ff6b81','#54a0ff','#feca57'];
 for(let i=0;i<18;i++){
  const g=new T.Group();
  const c=bCols[i%bCols.length];
  const wL=addBox(g,c,-.08,0,0,.15,.02,.14,.01);
  const wR=addBox(g,c,.08,0,0,.15,.02,.14,.01);
  const hx=680+(i%6)*16,hz=545+Math.floor(i/6)*18;
  g.position.set(hx,1.2,hz);scene.add(g);
  butterflies.push({root:g,wL,wR,hx,hz,phase:i*1.3});
 }
 const fMat=mat('#ffe87c',.2,'#ffdf4d',1.8);
 for(let i=0;i<24;i++){
  const m=new T.Mesh(sphereGeo,fMat);m.scale.setScalar(.11);m.visible=false;
  const hx=690+(i%8)*12,hz=575+Math.floor(i/8)*14;
  m.position.set(hx,1.2,hz);scene.add(m);
  fireflies.push({mesh:m,hx,hz,phase:i*.9});
 }

 const pets=[...dogs,...cats];
 function call(index,p){
  if(!index)return null;
  const a=index===2?cats[0]:dogs[0];
  a.follow=true;a.stay=false;a.happyUntil=0;
  placeBeside(a,p);return a;
 }
 function placeBeside(a,p){
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6+Math.PI*.44;
   const x=p.x+Math.sin(angle)*1.49,z=p.z+Math.cos(angle)*1.49;
   if(clear(x,z)){a.x=x;a.z=z;a.angle=angle+Math.PI;return}
  }
  a.x=p.x;a.z=p.z;
 }
 function pet(animal){
  if(!animal)return '';
  animal.happyUntil=performance.now()+3500;
  animal.heartT=1;
  animal.follow=!animal.follow;
  animal.stay=!animal.follow;
  return animal.follow
   ? `❤ You petted ${animal.name}! ${animal.name} is now following you.`
   : `❤ You petted ${animal.name}. ${animal.name} will stay here.`;
 }

 function tick(p,t,dt,phase,car=false){
  const now=performance.now(),day=phase!=='night',dusk=phase==='evening'||phase==='night';

  // Update Street Dogs & Cats (wander, sit, wag tail, jump happily & follow player!)
  for(const a of pets){
   const dx=p.x-a.x,dz=p.z-a.z,dist=Math.hypot(dx,dz);
   if(a.follow&&car){
    a.root.visible=a.heart.visible=false;a.riding=true;continue;
   }
   if(a.riding){a.riding=false;placeBeside(a,p)}
   a.root.visible=dist<88;
   if(!a.root.visible&&!a.follow){a.heart.visible=false;continue}
   if(a.follow&&!a.fetchTo&&(dist>28||a.stuck>1.65)){placeBeside(a,p);a.root.visible=true;a.stuck=0}
   const happy=now<a.happyUntil,cat=a.kind==='cat';
   if(!a.follow&&!a.stay&&(a.wait-=dt)<=0){
    const ang=Math.random()*6.28,rad=2+Math.random()*6;
    a.tx=a.homeX+Math.cos(ang)*rad;a.tz=a.homeZ+Math.sin(ang)*rad;a.wait=3+Math.random()*4;
   }
   const goal=a.fetchTo||(a.follow?p:{x:a.tx,z:a.tz});
   const gap=Math.hypot(goal.x-a.x,goal.z-a.z);
   const stop=a.fetchTo?.21:a.follow?1.65:.35;
   const cruise=a.fetchTo?7.8:a.follow?Math.min(11,2.6+gap*.53):cat?1.4:1.9;
   const speed=Math.min(cruise,Math.max(.28,(gap-stop)*6));
   let moving=false;
   if(!a.stay&&gap>stop+.02&&(!happy||a.follow)){
    const step=Math.min(gap-stop,dt*speed);
    const angle=Math.atan2(goal.x-a.x,goal.z-a.z);
    for(const offset of [0,.74,-.74,1.46,-1.46]){
     const dir=angle+offset,x=a.x+Math.sin(dir)*step,z=a.z+Math.cos(dir)*step;
     if(!clear(x,z))continue;
     a.x=x;a.z=z;moving=true;
     a.angle+=Math.atan2(Math.sin(dir-a.angle),Math.cos(dir-a.angle))*(1-Math.exp(-14*dt));
     a.stride=(a.stride||0)+step*(cat?7.8:5.75);break;
    }
    a.stuck=moving?0:(a.stuck||0)+dt;
   }
   a.root.position.set(a.x,.122,a.z);a.root.rotation.y=a.angle;
   a.body.position.y=happy?Math.abs(Math.sin(t*9))*.106:moving?.024*Math.abs(Math.sin(a.stride)):0;
   a.legs.forEach((leg,i)=>{
    const phase=(a.stride||0)+(i===1||i===2?Math.PI:0);
    leg.rotation.x=moving?Math.sin(phase)*.61:0;
    leg.position.y=(cat?.22:.36)+(moving?Math.max(0,Math.cos(phase))*.046:0);
   });
   // Gentle breathing chest pulse + head turn toward player when close!
   a.body.scale.y=1+Math.sin(t*2.6+a.homeX)*.025;
   if(dist<5.5&&!moving&&!happy){
    const targetH=Math.atan2(dx,dz)-a.angle;
    a.head.rotation.y=Math.max(-.65,Math.min(.65,Math.atan2(Math.sin(targetH),Math.cos(targetH))));
   }else{
    a.head.rotation.y*=.9;
   }
   // Tail wag! Faster when petted or following!
   a.tail.rotation.y=Math.sin(t*(happy?18:moving?9:4))*(happy?.65:.32);
   a.head.rotation.x=happy?-.25:Math.sin(t*1.6+a.homeX)*.08;

   // Sync interactive E prompt position
   a.point.x=a.x;a.point.z=a.z;
   a.point.name=a.follow?`${a.name} · Stay`:`Pet ${a.name}`;

   // Floating heart burst when petted
   if(a.heartT>0){
    a.heartT=Math.max(0,a.heartT-dt*.75);
    a.heart.visible=true;
    a.heart.position.set(a.x,1.2+(1-a.heartT)*.9,a.z);
    a.heart.rotation.y=t*3;
    a.heart.scale.setScalar(.8+Math.sin(a.heartT*Math.PI)*.6);
   }else a.heart.visible=false;
  }

  // Cows & Goats gentle grazing
  for(const c of cows){
   c.root.rotation.y=c.angle+Math.sin(t*.12+c.phase)*.35;
   c.head.rotation.x=.28+Math.sin(t*1.4+c.phase)*.18;
   c.tail.rotation.z=Math.sin(t*3.2+c.phase)*.28;
  }
  for(const g of goats){
   g.root.rotation.y=g.angle+Math.sin(t*.25+g.phase)*.5;
   g.head.rotation.x=.22+Math.sin(t*2.4+g.phase)*.20;
   g.tail.rotation.y=Math.sin(t*5+g.phase)*.35;
  }
  // Hopping Rabbits
  for(const r of rabbits){
   const a=t*.55+r.phase;
   r.x=r.homeX+Math.cos(a)*2.6;r.z=r.homeZ+Math.sin(a)*2.6;
   r.root.position.set(r.x,.06+Math.abs(Math.sin(t*4.5+r.phase))*.24,r.z);
   r.root.rotation.y=-a;
  }
  // Scurrying Squirrels
  for(const s of squirrels){
   const a=t*1.1+s.phase;
   s.x=s.homeX+Math.cos(a)*3.5;s.z=s.homeZ+Math.sin(a*1.3)*2.0;
   s.root.position.set(s.x,.06+Math.abs(Math.sin(t*8+s.phase))*.08,s.z);
   s.root.rotation.y=Math.atan2(-Math.sin(a)*3.5,Math.cos(a*1.3)*2.6);
   s.tail.rotation.x=Math.sin(t*7+s.phase)*.18;
  }
  // Ducks & Swans swimming on pond
  for(const d of ducks){
   const a=t*d.speed+d.phase;
   const x=d.cx+Math.cos(a)*d.rx,z=d.cz+Math.sin(a)*d.rz;
   d.root.position.set(x,.15+Math.sin(t*2.4+d.phase)*.025,z);
   d.root.rotation.y=Math.atan2(-Math.sin(a)*d.rx,Math.cos(a)*d.rz);
  }
  // Koi Fish gliding underwater
  for(const f of fish){
   const a=t*f.speed+f.phase;
   f.mesh.position.set(f.cx+Math.cos(a)*f.rx,.115,f.cz+Math.sin(a)*f.rz);
   f.mesh.rotation.y=Math.atan2(-Math.sin(a)*f.rx,Math.cos(a)*f.rz);
  }
  // Peacocks gentle fan shimmer
  for(const pk of peacocks){
   pk.fan.rotation.z=Math.sin(t*1.2+pk.phase)*.06;
   pk.root.rotation.y=Math.sin(t*.3+pk.phase)*.5;
  }
  // Ground Pigeons & Crows scatter when approached!
  for(const b of groundBirds){
   const dist=Math.hypot(p.x-b.x,p.z-b.z);
   if(!b.flying&&dist<4.6){
    b.flying=true;
    const dx=b.x-p.x,dz=b.z-p.z,l=Math.max(.1,Math.hypot(dx,dz));
    b.vx=(dx/l)*7+(Math.random()-.5)*3;b.vz=(dz/l)*7+(Math.random()-.5)*3;b.vy=5.5+Math.random()*2;
   }
   if(b.flying){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=1.2*dt;
    b.wL.rotation.z=Math.sin(t*22+b.angle)*.85;
    b.wR.rotation.z=-Math.sin(t*22+b.angle)*.85;
    b.root.rotation.y=Math.atan2(b.vx,b.vz);
    if(b.y>14){
     // Gently return home after flying off
     b.flying=false;b.x=b.homeX;b.y=.14;b.z=b.homeZ;b.vx=b.vy=b.vz=0;
     b.wL.rotation.z=b.wR.rotation.z=0;
    }
   }else{
    b.y=.14+Math.abs(Math.sin(t*5+b.angle))*.03;
    b.root.rotation.x=Math.sin(t*3.2+b.angle)>.6?.35:0; // pecking!
   }
   b.root.position.set(b.x,b.y,b.z);
  }
  // Soaring birds
  for(const b of skyBirds){
   const a=t*b.speed+b.phase;
   b.root.position.set(b.cx+Math.cos(a)*b.r,b.h+Math.sin(t*.7+b.phase)*1.6,b.cz+Math.sin(a)*b.r*.65);
   b.root.rotation.y=Math.atan2(-Math.sin(a)*b.r,Math.cos(a)*b.r*.65);
   const flap=Math.sin(t*7+b.phase)*.55;
   b.wL.rotation.z=flap;b.wR.rotation.z=-flap;
  }
  // Butterflies (day) & Fireflies (evening/night)
  for(const bf of butterflies){
   bf.root.visible=day;if(!day)continue;
   bf.root.position.set(bf.hx+Math.sin(t*.9+bf.phase)*2.2,1.15+Math.sin(t*2.1+bf.phase)*.45,bf.hz+Math.cos(t*.8+bf.phase)*2.2);
   const f=Math.sin(t*18+bf.phase)*.75;bf.wL.rotation.z=f;bf.wR.rotation.z=-f;
  }
  for(const ff of fireflies){
   ff.mesh.visible=dusk;if(!dusk)continue;
   ff.mesh.position.set(ff.hx+Math.sin(t*.6+ff.phase)*2.4,1.25+Math.sin(t*1.4+ff.phase)*.55,ff.hz+Math.cos(t*.5+ff.phase)*2.4);
  }
 }

 return {dogs,cats,cows,goats,rabbits,squirrels,ducks,fish,peacocks,pet,tick,call};
}
