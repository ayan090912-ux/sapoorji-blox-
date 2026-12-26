// CC0 MakeHuman meshes and fitted clothes. Packed format and credits in ART.md.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {makeNameplate} from './roblox.js';
import {makeGroceryBag} from './sanitation.js';
import {isTwoWheeler,isEnclosed,isCycleKind} from './vehicles.js';
import {atBuilding} from './garden.js';
import {pavement} from './pond.js';
import {finish} from './finishes.js';
import people from './people.json' with {type:'json'};

const library=new Map();
function geometry(sex,key){
 const id=sex+key;
 if(library.has(id))return library.get(id);
 const [n,data]=people[sex][key],bytes=Uint8Array.from(atob(data),s=>s.charCodeAt(0));
 const g=new T.BufferGeometry(),xyz=Float32Array.from(new Int16Array(bytes.buffer,0,n*3),v=>v/10000);
 const idx=new Uint8Array(n*4),weights=new Uint8Array(n*4);
 for(let i=0;i<n;i++){
  const j=i*4,r=10*n+j;
  idx[j]=bytes[r];idx[j+1]=bytes[r+1];weights[j+1]=bytes[r+2];weights[j]=255-weights[j+1]
 }
 g.setAttribute('position',new T.BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bytes.buffer,6*n,n*2),2,true));
 g.setAttribute('skinIndex',new T.BufferAttribute(idx,4));
 g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,14*n),1));g.computeVertexNormals();
 if(key==='skin'){
  const [ex,ey,ez]=people[sex].eye;
  const smile=new Float32Array(n*3),blink=new Float32Array(n*3);
  for(let i=0;i<n*3;i+=3){
   const x=Math.abs(xyz[i]),y=xyz[i+1],z=xyz[i+2];
   if(z<ez-.01)continue;
   const weight=Math.exp(-(((x-.023)/.013)**2+((y-ey+.068)/.016)**2));
   smile[i]=Math.sign(xyz[i])*.003*weight;smile[i+1]=.005*weight;
   if(Math.abs(x-ex)<.019&&Math.abs(y-ey)<.011)blink[i+1]=(ey-y)*.9
  }
  g.morphTargetsRelative=true;g.morphAttributes.position=[new T.BufferAttribute(smile,3),new T.BufferAttribute(blink,3)]
 }
 g.userData.shared=true;library.set(id,g);return g
}

export function person(scene,color,tone,style,clips){
 const root=new T.Group(),body=new T.Group();root.add(body);scene.add(root);
 const bones=[],named={};
 function bone(id,parent,x,y,z=0){
  const b=new T.Bone();b.position.set(x,y,z);b.name=id;parent.add(b);bones.push(b);named[id]=b;return b
 }
 const hips=bone('hips',body,0,.95),spine=bone('spine',hips,0,.06),head=bone('head',spine,0,.54,.03);
 for(const s of [-1,1]){
  const k=s===1?'R':'L',u=bone('upperArm'+k,spine,.192*s,.415,.006);
  bone('forearm'+k,u,0,-.28)
 }
 for(const s of [-1,1]){
  const k=s===1?'R':'L',u=bone('thigh'+k,hips,.11*s,-.015);
  bone('shin'+k,u,0,-.415)
 }
 const {upperArmR:arm,forearmR:wrist}=named;
 body.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(bones),mixer=new T.AnimationMixer(body);
 const actions={};
 for(const [name,source] of Object.entries(clips)){
  const c=source.clone();
  for(const track of c.tracks)if(track.name==='hips.position')for(let j=1;j<track.values.length;j+=3){
   track.values[j]=.95+(track.values[j]-1.06)*(name==='sit'?.83:.68)
  }
  actions[name]=mixer.clipAction(c)
 }
 let current='idle';actions.idle.play();
 const mat=(color,roughness=.76,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const phys=(name,rough,opts={})=>{
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:rough,metalness:0,...opts});
  m.name=name;m.side=T.DoubleSide;
  if(name)m.map=finish(name);
  return m
 };
 // High-end PBR character materials: natural skin sheen, matte woven fabric, glossy cornea, soft hair highlight
 const skin=phys('',.44,{sheen:.42,sheenRoughness:.62,sheenColor:new T.Color('#f59a78'),envMapIntensity:.68});
 const shirt=phys('shirt5',.86,{sheen:.48,sheenRoughness:.78,sheenColor:new T.Color('#e2e8f0'),envMapIntensity:.46});
 const pants=phys('shirt2',.89,{sheen:.34,sheenRoughness:.84,sheenColor:new T.Color('#c8d2dc'),envMapIntensity:.40});
 const shoe=phys('shoes',.42,{clearcoat:.34,clearcoatRoughness:.34,envMapIntensity:.72});
 // Keep the luminance of stitching, laces and creases when dyeing the shoes.
 shoe.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 leather=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=clamp(pow(dot(leather,vec3(.3,.59,.11)),.58)*3.0,.045,1.0);
  `)
 };
 const hair=phys('',.56,{sheen:.28,sheenRoughness:.54,sheenColor:new T.Color('#8c7a6b'),clearcoat:.10,clearcoatRoughness:.62,envMapIntensity:.38});
 const brows=phys('brow',.68,{});
 const eyes=phys('eyes',.06,{clearcoat:1.0,clearcoatRoughness:.03,envMapIntensity:1.35});
 for(const m of [hair,brows]){m.alphaTest=.29;m.alphaToCoverage=true}
 function piece(key,material){
  const m=new T.SkinnedMesh(geometry('male',key),material);
  m.name=key;m.bind(skeleton,new T.Matrix4());m.castShadow=true;m.receiveShadow=true;
  // Use fixed conservative bounds when off screen. No per-frame CPU skinning.
  m.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.45);m.frustumCulled=true;body.add(m);return m
 }
 const parts={skin:piece('skin',skin),arms:piece('arms',skin),eyes:piece('eyes',eyes),brow:piece('brow',brows),
  pants:piece('pants',pants),shoes:piece('shoes',shoe),hair:piece('short01',hair),shirt:piece('shirt5',shirt)};
 const dark=mat('#242934',.58),metal=mat('#53545a',.27,.56),gold=mat('#c09454',.29,.67);
 const mesh=(g,m,parent,x,y,z)=>{
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o
 };
 const box=(par,m,x,y,z,w,h,d,r=.01)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),m,par,x,y,z);
 const groups=(p,n)=>Array.from({length:n},()=>{const g=new T.Group();p.add(g);return g});
 const looks=groups(head,9),eyewear=groups(head,4),bags=groups(spine,4),layers=groups(spine,5);
 const hairNames=['short01','ponytail01','short03','bob01','short02','afro01','short03','short01','short03'];
 const clothName=['shirt5','shirt2','shirt6','shirt3','shirt2'];
 const accent=mat('#937052'),canvas=mat('#3a3b39'),stripe=mat('#ece3d3');
 for(const k of [1,2,3]){
  const p=bags[k],m=k===3?accent:k===2?canvas:dark;
  box(p,m,0,.219,-.173,.295,.39,.155,.059);
  box(p,m,0,.173,-.248,.241,.17,.06,.022);
  for(const s of [-1,1]){
   box(p,m,.122*s,.36,-.087,.042,.22,.074).rotation.x=.25;
   box(p,m,.12*s,.441,.012,.04,.044,.174);
   box(p,m,.123*s,.307,.106,.035,.252,.018).rotation.x=-.11;
   box(p,metal,.123*s,.29,.121,.039,.027,.009)
  }
  box(p,metal,0,.246,-.28,.21,.005,.006);box(p,gold,.077,.231,-.284,.008,.031,.007);
  if(k===2)for(let i=0;i<4;i++)box(p,dark,0,.116+i*.031,-.28,.203,.015,.012)
 }
 box(layers[1],canvas,0,.236,.066,.337,.317,.168,.05);
 for(const s of [-1,1])for(let i=0;i<3;i++)box(layers[1],dark,s*.074,.15+i*.073,.155,.122,.059,.043);
 for(const s of [-1,1])box(layers[4],stripe,s*.123,.404,.075,.021,.137,.026).rotation.x=-.5;
 const lens=mat('#182126',.12,.52),clear=mat('#96b6c6',.13,.21);clear.transparent=true;clear.opacity=.16;
 for(const i of [1,2]){
  const p=eyewear[i];
  for(const s of [-1,1]){
   const rim=mesh(new T.TorusGeometry(.025,.0019,7,30),metal,p,s*.032,0,.029);rim.scale.y=.83;
   const disc=mesh(new T.CircleGeometry(.025,32),i===1?clear:lens,p,s*.032,0,.029);disc.scale.y=.83;
   box(p,metal,s*.066,.002,-.019,.003,.004,.102).rotation.y=-s*.15
  }
  box(p,metal,0,0,.029,.016,.004,.003)
 }
 box(eyewear[3],dark,0,-.054,.015,.124,.077,.063,.028);
 for(const i of [2,6,8]){
  const shell=mesh(new T.SphereGeometry(.096,32,18,0,Math.PI*2,0,i===6?1.98:1.38),i===6?metal:dark,looks[i],0,.022,-.07);
  shell.scale.set(1,i===8?1.25:1,1.24)
 }
 box(looks[2],dark,0,.036,.065,.16,.009,.098).rotation.x=.18;
 box(looks[6],lens,0,.009,.026,.17,.056,.04,.018);
 for(const s of [-1,1])box(looks[7],dark,s*.086,-.016,-.069,.038,.083,.069,.019);
 mesh(new T.TorusGeometry(.096,.008,8,28,Math.PI),metal,looks[7],0,.003,-.067).scale.y=1.24;
 const cup=mesh(new T.CylinderGeometry(.047,.038,.106,16),accent,wrist,0,-.335,.05);
 const bag=makeGroceryBag();bag.position.set(0,-.35,.035);bag.scale.setScalar(.62);wrist.add(bag);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.11,.99),new T.MeshBasicMaterial({color:0x1c1815,transparent:true,opacity:.48,depthWrite:false}));
 shadow.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 groundUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundUV=uv-.5;');
  s.fragmentShader='varying vec2 groundUV;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=pow(1.-smoothstep(.01,.50,length(groundUV)),2.);')
 };
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 let label,lastT,mood=0,height=1,width=1,bank=0,prevJump=0,landDip=0;
 function setLabel(text,accent){
  if(label){label.removeFromParent();label.material.map?.dispose();label.material.dispose();label=null}
  if(!text)return;
  label=makeNameplate(text,accent);if(label){label.position.set(0,2,0);root.add(label)}
 }
 const show=(list,n)=>list.forEach((g,i)=>g.visible=i===n);
 function dress(c,st,tint,opt={}){
  const sex=opt.gender==='other'?'other':opt.gender==='female'||(!opt.gender&&[1,3].includes(st))?'female':'male';
  const outfit=opt.outfit??0;
  const shape=opt.body??0;
  height=(sex==='female'?.94:sex==='other'?.97:1)*[1,.954,1.024][shape];
  width=(sex==='female'?.934:sex==='other'?.965:1)*[1,.943,1.085][shape];
  for(const [key,m] of Object.entries(parts))m.geometry=geometry(sex,key==='hair'?hairNames[st]:key==='shirt'?clothName[outfit]:key);
  const [,y,z]=people[sex].eye;
  for(const g of [...looks,...eyewear])g.position.set(0,y-1.55,z-.03);
  parts.arms.visible=outfit===2;parts.hair.visible=st!==6;
  skin.map=finish(sex==='female'?'skinfemale':'skinmale');skin.color.set(tint).lerp(new T.Color(0xffffff),.04).multiplyScalar(1.08);
  hair.map=finish(hairNames[st]);hair.color.set(opt.hairColor||'#211917').multiplyScalar(1.95);
  brows.color.copy(hair.color);
  shirt.map=finish(clothName[outfit]);shirt.color.set(c).multiplyScalar(outfit===0?1.65:1.12);
  pants.color.set(opt.pantColor||'#364256').multiplyScalar(1.85);
  shoe.color.set(opt.shoeColor||'#ddd8cd').multiplyScalar(1.05);
  show(looks,st);show(eyewear,opt.eyewear||0);show(layers,outfit);show(bags,opt.bag??0);
  mood=opt.mood??0;
  parts.skin.morphTargetInfluences[0]=[.46,0,1][mood];
 }
 // Match the animated crank to the distance travelled by the wheels.
 // Solve two links in the sagittal plane, avoiding the fuel tank on bikes.
 function mount(kind,t,travel){
  const cycle=isCycleKind(kind),scoot=kind==='scooter';
  const theta=cycle?(travel??t*4)/.84:0;
  hips.position.set(0,(cycle?1.028:.944)/height,-.178/width);
  spine.rotation.x=kind==='sportbike'?.41:.29;head.rotation.x=-spine.rotation.x*.88;
  for(const side of [-1,1]){
   const k=side===1?'R':'L',thigh=named['thigh'+k],shin=named['shin'+k];
   const targetY=(cycle?.299+side*.136*Math.cos(theta):.351)+.08;
   const targetZ=cycle?.136*side*Math.sin(theta):scoot?.165:-.055;
   const dz=(targetZ-.051)/width-hips.position.z,dy=hips.position.y-.015-targetY/height;
   const bend=2*Math.acos(T.MathUtils.clamp(Math.hypot(dz,dy)/.83,0,1));
   thigh.rotation.set(-Math.atan2(dz,dy)-bend/2,0,side*(cycle?.06:.26));
   shin.rotation.set(bend,0,-side*(cycle?.052:.098));
   const arm=named['upperArm'+k],wrist=named['forearm'+k];
   const reach=.472/width-.475*Math.sin(spine.rotation.x);
   const drop=hips.position.y+.06+.415*Math.cos(spine.rotation.x)-1.047/height;
   const elbow=2*Math.acos(T.MathUtils.clamp(Math.hypot(reach,drop)/.628,0,1));
   arm.rotation.set(-Math.atan2(reach,drop)+elbow/2-spine.rotation.x,0,side*.184);
   wrist.rotation.set(-elbow,0,0)
  }
 }
 dress(color,style,tone);
 return {body,root,shirt,shadow,bones:named,actions,mixer,hairGroups:looks,dress,setLabel,
  update(t,walking=false,jump=0,wave=false,sitting=false,item='',ride='',sip=0,running=false,turn=0,pace=1,petting=false,travel,fumbling=false){
   const dt=lastT==null?1/60:Math.min(.09,Math.max(t-lastT,0));lastT=t;
   const riding=isTwoWheeler(ride),{x,z}=root.position;
   const deck=Math.abs(x-711)<2.6&&z>576&&z<617;
   const ground=atBuilding(x,z,.15)?.177:deck?.293:pavement(x,z)||.126;
   shadow.visible=root.visible=!isEnclosed(ride);
   // UE5-style soft dynamic shadow scale & opacity when jumping
   const air=T.MathUtils.clamp(jump/2.2,0,1);
   shadow.position.set(x,ground+.009,z);shadow.scale.set(.94+air*.32,1.16+air*.32,1);
   shadow.material.opacity=.48*(1-air*.48);
   // Smooth landing knee-absorb dip when returning from a jump
   if(prevJump>.25&&jump<=.02)landDip=Math.min(.14,prevJump*.09);
   prevJump=jump;
   landDip*=Math.exp(-dt*11);
   body.position.y=riding?.11:ground+jump-landDip;body.scale.set(width,height,width);
   const next=fumbling&&actions.fumble?'fumble':riding?'ride':petting?'pet':sitting?'sit':jump>.12?'jump':walking?(running?'run':'walk'):'idle';
   if(next!==current){
    const fade=next==='fumble'?.08:next==='jump'?.10:(current==='walk'&&next==='run'||current==='run'&&next==='walk')?.24:.20;
    const a=actions[next];a.reset().setEffectiveWeight(1).play();actions[current].crossFadeTo(a,fade,false);current=next
   }
   actions[next].timeScale=next==='fumble'?1.15:walking?T.MathUtils.clamp(pace*1.12,.76,1.52):riding?0:1;
   mixer.update(dt);
   if(riding)mount(ride,t,travel);
   bank+=(-T.MathUtils.clamp(turn*.14,-.14,.14)-bank)*Math.min(1,dt*12);body.rotation.z=bank;
   // Natural ribcage breathing expansion & subtle life on face/blinking
   const breath=1+Math.sin(t*1.85)*.014;
   spine.scale.set(breath,1,breath);
   parts.skin.morphTargetInfluences[0]=Math.max(0,[.46,0,1][mood]+Math.sin(t*.9)*.06);
   parts.skin.morphTargetInfluences[1]=Math.max(0,1-Math.abs(t%3.9-1.8)*15);
   bag.visible=item==='grocery_bag'&&!ride;cup.visible=!!item&&!bag.visible&&!ride;
   if(wave){
    arm.rotation.z=2.43+Math.sin(t*8)*.24;wrist.rotation.x=-.78
   }else if(cup.visible){arm.rotation.x=-.67-sip*.61;wrist.rotation.x=-1.02-sip*.34}
  },
  dispose(){
   mixer.stopAllAction();skeleton.dispose();root.removeFromParent();shadow.removeFromParent();
   shadow.material.dispose();shadow.geometry.dispose();setLabel('');
   body.traverse(o=>{if(o.isMesh){if(!o.geometry.userData.shared)o.geometry.dispose();o.material.dispose()}})
  }
 }
}
