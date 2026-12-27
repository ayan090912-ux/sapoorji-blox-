import {person} from './person.js';
import {pavement} from './pond.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {atBuilding,stepHeightAt} from './garden.js';
import {amityGroundAt} from './amityPilot.js';
import {kolkataGroundAt} from './newtown.js';
import {isEnclosed,isTwoWheeler} from './vehicles.js';
import {contour,portrait} from './tailoring.js';
import {makeNameplate} from './roblox.js';
import {makeGroceryBag} from './sanitation.js';

// Gender selects a starting look on this device. Only appearance crosses the network.
export const presets={male:0,female:1,other:2};
export const skinTones=['#f3c59f','#dc9b70','#b87552','#834a35','#563124'];
export const styles=['Short','Ponytail','Cap','Bob','Spiky','Curls','Helmet Lv.3','Headphones','Beanie'];
export const bodyStyles=['Classic','Compact','Athletic'];
export const outfitStyles=['Field jacket','Tactical Vest','T-Shirt','Button-down','Track top'];
export const bagStyles=['None','School Bag','Lv.2 Pack','Tote Bag'];
export const hairColors=['#241a1d','#101014','#5a3624','#8c3b28','#c9974c','#a9b0b8'];
export const pantColors=['#202c3d','#25272b','#39473a','#8f7e63','#355175'];
export const shoeColors=['#f5f2ea','#1f2228','#c94a3f','#e0b354','#5ca996'];
export const eyewearStyles=['None','Glasses','Shades','Face Mask'];
export const moods=['Smile','Cool','Happy'];

// Shared rounded geometry cache (zero z-fighting, silky bevels across every avatar)
const _rGeoCache=new Map();
function rGeo(w,h,d,r=.06,seg=2){
 const key=`${w}|${h}|${d}|${r}|${seg}`;
 if(!_rGeoCache.has(key))_rGeoCache.set(key,new RoundedBoxGeometry(w,h,d,seg,r));
 return _rGeoCache.get(key);
}

// Shared procedural AnimationClips (module-level cache so all avatars share clips).
let sharedClips=null;
const _q=new THREE.Quaternion(),_e=new THREE.Euler();
const quat=(x,y,z)=>{_e.set(x,y,z,'XYZ');_q.setFromEuler(_e);return [_q.x,_q.y,_q.z,_q.w]};
const qTrack=(name,times,angles)=>{
 const vals=[];
 for(const [x,y,z] of angles)vals.push(...quat(x,y,z));
 return new THREE.QuaternionKeyframeTrack(name+'.quaternion',times,vals);
};
const pTrack=(name,times,positions)=>{
 const vals=[];
 for(const [x,y,z] of positions)vals.push(x,y,z);
 return new THREE.VectorKeyframeTrack(name+'.position',times,vals);
};

function getClips(){
 if(sharedClips)return sharedClips;
 const HIP_Y=1.06;

 // 1. IDLE (4.2s natural relaxed stance — arms close to hips, subtle weight shift, chest breathing & micro head glance)
 const it=[0,1.05,2.1,3.15,4.2];
 const idle=new THREE.AnimationClip('idle',4.2,[
  pTrack('hips',it,[[0,HIP_Y,0],[.014,HIP_Y+.014,0],[0,HIP_Y,0],[-.014,HIP_Y+.014,0],[0,HIP_Y,0]]),
  qTrack('hips',it,[[0,.03,.022],[0,.01,-.01],[0,-.03,-.022],[0,-.01,.01],[0,.03,.022]]),
  qTrack('spine',it,[[.03,-.02,-.014],[-.018,.02,.008],[.03,.02,.014],[-.018,-.02,-.008],[.03,-.02,-.014]]),
  qTrack('head',it,[[.01,.06,0],[-.02,-.035,.018],[.015,-.055,0],[-.01,.045,-.014],[.01,.06,0]]),
  qTrack('upperArmL',it,[[.04,0,-.042],[-.035,0,-.038],[.04,0,-.042],[-.025,0,-.038],[.04,0,-.042]]),
  qTrack('forearmL',it,[[-.22,0,0],[-.28,0,0],[-.22,0,0],[-.26,0,0],[-.22,0,0]]),
  qTrack('upperArmR',it,[[-.035,0,.042],[.04,0,.038],[-.035,0,.042],[.03,0,.038],[-.035,0,.042]]),
  qTrack('forearmR',it,[[-.24,0,0],[-.30,0,0],[-.24,0,0],[-.28,0,0],[-.24,0,0]]),
  qTrack('thighL',it,[[.01,0,.02],[.03,0,.01],[.02,0,.01],[.01,0,.02],[.01,0,.02]]),
  qTrack('shinL',it,[[.04,0,0],[.05,0,0],[.04,0,0],[.06,0,0],[.04,0,0]]),
  qTrack('thighR',it,[[-.01,0,-.01],[.01,0,-.02],[-.02,0,-.02],[.01,0,-.01],[-.01,0,-.01]]),
  qTrack('shinR',it,[[.04,0,0],[.06,0,0],[.04,0,0],[.05,0,0],[.04,0,0]])
 ]);

 // 2. WALK (0.88s UE5-inspired 9-keyframe biomechanical gait — heel strike, load absorb, mid-stance rise, toe-off, elbow lag)
 const wt=[0,.11,.22,.33,.44,.55,.66,.77,.88];
 const walk=new THREE.AnimationClip('walk',.88,[
  pTrack('hips',wt,[[0,HIP_Y-.026,0],[.010,HIP_Y-.036,0],[.019,HIP_Y+.034,0],[.011,HIP_Y+.012,0],[0,HIP_Y-.026,0],[-.010,HIP_Y-.036,0],[-.019,HIP_Y+.034,0],[-.011,HIP_Y+.012,0],[0,HIP_Y-.026,0]]),
  qTrack('hips',wt,[[.035,.115,.032],[.042,.075,.038],[.020,0,-.024],[.026,-.065,-.030],[.035,-.115,-.032],[.042,-.075,-.038],[.020,0,.024],[.026,.065,.030],[.035,.115,.032]]),
  qTrack('spine',wt,[[.065,-.125,-.026],[.072,-.080,-.030],[.052,0,.018],[.058,.068,.024],[.065,.125,.026],[.072,.080,.030],[.052,0,-.018],[.058,-.068,-.024],[.065,-.125,-.026]]),
  qTrack('head',wt,[[-.035,.065,0],[-.030,.040,.008],[-.018,0,0],[-.026,-.040,-.008],[-.035,-.065,0],[-.030,-.040,-.008],[-.018,0,0],[-.026,.040,.008],[-.035,.065,0]]),
  qTrack('thighL',wt,[[-.46,0,.012],[-.28,0,.008],[.05,0,0],[.28,0,.006],[.44,0,0],[.34,0,.008],[.12,0,.010],[-.24,0,.012],[-.46,0,.012]]),
  qTrack('shinL',wt,[[.05,0,0],[.24,0,0],[.12,0,0],[.18,0,0],[.38,0,0],[.76,0,0],[.68,0,0],[.28,0,0],[.05,0,0]]),
  qTrack('thighR',wt,[[.44,0,0],[.34,0,-.008],[.12,0,-.010],[-.24,0,-.012],[-.46,0,-.012],[-.28,0,-.008],[.05,0,0],[.28,0,-.006],[.44,0,0]]),
  qTrack('shinR',wt,[[.38,0,0],[.76,0,0],[.68,0,0],[.28,0,0],[.05,0,0],[.24,0,0],[.12,0,0],[.18,0,0],[.38,0,0]]),
  qTrack('upperArmL',wt,[[.38,0,-.044],[.22,0,-.040],[0,0,-.038],[-.22,0,-.040],[-.40,0,-.044],[-.26,0,-.040],[0,0,-.038],[.20,0,-.040],[.38,0,-.044]]),
  qTrack('forearmL',wt,[[-.22,0,0],[-.32,0,0],[-.44,0,0],[-.60,0,0],[-.72,0,0],[-.58,0,0],[-.40,0,0],[-.28,0,0],[-.22,0,0]]),
  qTrack('upperArmR',wt,[[-.40,0,.044],[-.26,0,.040],[0,0,.038],[.20,0,.040],[.38,0,.044],[.22,0,.040],[0,0,.038],[-.22,0,.040],[-.40,0,.044]]),
  qTrack('forearmR',wt,[[-.72,0,0],[-.58,0,0],[-.40,0,0],[-.28,0,0],[-.22,0,0],[-.32,0,0],[-.44,0,0],[-.60,0,0],[-.72,0,0]])
 ]);

 // 3. RUN (0.52s UE5-inspired 9-keyframe athletic sprint — dynamic contact dip, aerial drive, crisp counter-rotation)
 const rt=[0,.065,.13,.195,.26,.325,.39,.455,.52];
 const run=new THREE.AnimationClip('run',.52,[
  pTrack('hips',rt,[[0,HIP_Y-.068,0],[.010,HIP_Y-.022,0],[.016,HIP_Y+.088,0],[.009,HIP_Y+.032,0],[0,HIP_Y-.068,0],[-.010,HIP_Y-.022,0],[-.016,HIP_Y+.088,0],[-.009,HIP_Y+.032,0],[0,HIP_Y-.068,0]]),
  qTrack('hips',rt,[[.21,.165,.042],[.19,.095,.020],[.16,0,-.034],[.19,-.090,-.040],[.21,-.165,-.042],[.19,-.095,-.020],[.16,0,.034],[.19,.090,.040],[.21,.165,.042]]),
  qTrack('spine',rt,[[.25,-.205,0],[.26,-.115,0],[.27,0,0],[.26,.115,0],[.25,.205,0],[.26,.115,0],[.27,0,0],[.26,-.115,0],[.25,-.205,0]]),
  qTrack('head',rt,[[-.18,.082,0],[-.16,.042,0],[-.14,0,0],[-.16,-.042,0],[-.18,-.082,0],[-.16,-.042,0],[-.14,0,0],[-.16,.042,0],[-.18,.082,0]]),
  qTrack('thighL',rt,[[-.88,0,0],[-.46,0,0],[.12,0,0],[.52,0,0],[.76,0,0],[.54,0,0],[.18,0,0],[-.40,0,0],[-.88,0,0]]),
  qTrack('shinL',rt,[[.20,0,0],[.34,0,0],[.22,0,0],[.46,0,0],[.72,0,0],[1.26,0,0],[1.18,0,0],[.58,0,0],[.20,0,0]]),
  qTrack('thighR',rt,[[.76,0,0],[.54,0,0],[.18,0,0],[-.40,0,0],[-.88,0,0],[-.46,0,0],[.12,0,0],[.52,0,0],[.76,0,0]]),
  qTrack('shinR',rt,[[.72,0,0],[1.26,0,0],[1.18,0,0],[.58,0,0],[.20,0,0],[.34,0,0],[.22,0,0],[.46,0,0],[.72,0,0]]),
  qTrack('upperArmL',rt,[[.78,0,-.07],[.42,0,-.06],[0,0,-.06],[-.44,0,-.06],[-.84,0,-.07],[-.48,0,-.06],[0,0,-.06],[.42,0,-.06],[.78,0,-.07]]),
  qTrack('forearmL',rt,[[-1.16,0,0],[-1.26,0,0],[-1.34,0,0],[-1.42,0,0],[-1.48,0,0],[-1.40,0,0],[-1.28,0,0],[-1.20,0,0],[-1.16,0,0]]),
  qTrack('upperArmR',rt,[[-.84,0,.07],[-.48,0,.06],[0,0,.06],[.42,0,.06],[.78,0,.07],[.42,0,.06],[0,0,.06],[-.44,0,.06],[-.84,0,.07]]),
  qTrack('forearmR',rt,[[-1.48,0,0],[-1.40,0,0],[-1.28,0,0],[-1.20,0,0],[-1.16,0,0],[-1.26,0,0],[-1.34,0,0],[-1.42,0,0],[-1.48,0,0]])
 ]);

 // 8. FUMBLE / STAGGER (0.65s dynamic stumble recovery on bumps, trips & accidents!)
 const ft=[0,.14,.32,.49,.65];
 const fumble=new THREE.AnimationClip('fumble',.65,[
  pTrack('hips',ft,[[0,HIP_Y,0],[.05,HIP_Y-.14,-.06],[-.04,HIP_Y-.10,.04],[.02,HIP_Y-.04,0],[0,HIP_Y,0]]),
  qTrack('hips',ft,[[0,0,0],[.22,.16,.14],[-.12,-.14,-.12],[.08,.05,.04],[0,0,0]]),
  qTrack('spine',ft,[[0,0,0],[-.32,.18,.18],[.28,-.16,-.14],[.10,.06,.05],[0,0,0]]),
  qTrack('head',ft,[[0,0,0],[.26,-.24,-.12],[-.20,.20,.14],[-.06,0,0],[0,0,0]]),
  qTrack('thighL',ft,[[0,0,0],[-.64,0,-.12],[.36,0,-.08],[-.22,0,-.03],[0,0,0]]),
  qTrack('shinL',ft,[[0,0,0],[.92,0,0],[.46,0,0],[.22,0,0],[0,0,0]]),
  qTrack('thighR',ft,[[0,0,0],[.42,0,.14],[-.56,0,.10],[.18,0,.04],[0,0,0]]),
  qTrack('shinR',ft,[[0,0,0],[.54,0,0],[.88,0,0],[.26,0,0],[0,0,0]]),
  qTrack('upperArmL',ft,[[0,0,0],[-.75,0,-.95],[-.22,0,-.62],[.10,0,-.22],[0,0,-.04]]),
  qTrack('forearmL',ft,[[0,0,0],[-.92,0,0],[-.56,0,0],[-.34,0,0],[-.22,0,0]]),
  qTrack('upperArmR',ft,[[0,0,0],[-.18,0,.92],[-.78,0,.68],[.10,0,.22],[0,0,.04]]),
  qTrack('forearmR',ft,[[0,0,0],[-.62,0,0],[-1.05,0,0],[-.36,0,0],[-.22,0,0]])
 ]);

 // 4. JUMP (expressive heroic mid-air pose)
 const jump=new THREE.AnimationClip('jump',.8,[
  pTrack('hips',[0,.4,.8],[[0,HIP_Y+.04,0],[0,HIP_Y+.08,0],[0,HIP_Y+.04,0]]),
  qTrack('spine',[0,.4,.8],[[.14,0,0],[.05,0,0],[.14,0,0]]),
  qTrack('head',[0,.8],[[-.10,0,0],[-.10,0,0]]),
  qTrack('thighL',[0,.4,.8],[[-.58,0,0],[-.72,0,0],[-.58,0,0]]),
  qTrack('shinL',[0,.4,.8],[[.82,0,0],[1.02,0,0],[.82,0,0]]),
  qTrack('thighR',[0,.4,.8],[[.24,0,0],[.14,0,0],[.24,0,0]]),
  qTrack('shinR',[0,.4,.8],[[.42,0,0],[.58,0,0],[.42,0,0]]),
  qTrack('upperArmL',[0,.8],[[-.45,0,-.52],[-.45,0,-.52]]),
  qTrack('forearmL',[0,.8],[[-.72,0,0],[-.72,0,0]]),
  qTrack('upperArmR',[0,.8],[[-.45,0,.52],[-.45,0,.52]]),
  qTrack('forearmR',[0,.8],[[-.72,0,0],[-.72,0,0]])
 ]);

 // 5. SIT (relaxed bench/sofa posture)
 const sit=new THREE.AnimationClip('sit',2.4,[
  pTrack('hips',[0,1.2,2.4],[[0,HIP_Y-.42,0],[0,HIP_Y-.41,0],[0,HIP_Y-.42,0]]),
  qTrack('spine',[0,1.2,2.4],[[.04,0,0],[.01,0,0],[.04,0,0]]),
  qTrack('head',[0,1.2,2.4],[[.02,.04,0],[0,-.04,0],[.02,.04,0]]),
  qTrack('thighL',[0,2.4],[[-1.38,0,0],[-1.38,0,0]]),
  qTrack('shinL',[0,2.4],[[1.36,0,0],[1.36,0,0]]),
  qTrack('thighR',[0,2.4],[[-1.38,0,0],[-1.38,0,0]]),
  qTrack('shinR',[0,2.4],[[1.36,0,0],[1.36,0,0]]),
  qTrack('upperArmL',[0,2.4],[[-.35,0,-.15],[-.35,0,-.15]]),
  qTrack('forearmL',[0,2.4],[[-.58,0,0],[-.58,0,0]]),
  qTrack('upperArmR',[0,2.4],[[-.35,0,.15],[-.35,0,.15]]),
  qTrack('forearmR',[0,2.4],[[-.58,0,0],[-.58,0,0]])
 ]);

 // 6. RIDE (cycle/bike riding posture)
 const ride=new THREE.AnimationClip('ride',.72,[
  pTrack('hips',[0,.36,.72],[[0,HIP_Y+.12,0],[0,HIP_Y+.14,0],[0,HIP_Y+.12,0]]),
  qTrack('spine',[0,.72],[[.24,0,0],[.24,0,0]]),
  qTrack('head',[0,.72],[[-.20,0,0],[-.20,0,0]]),
  qTrack('thighL',[0,.36,.72],[[-1.08,0,0],[-.52,0,0],[-1.08,0,0]]),
  qTrack('shinL',[0,.36,.72],[[1.05,0,0],[.48,0,0],[1.05,0,0]]),
  qTrack('thighR',[0,.36,.72],[[-.52,0,0],[-1.08,0,0],[-.52,0,0]]),
  qTrack('shinR',[0,.36,.72],[[.48,0,0],[1.05,0,0],[.48,0,0]]),
  qTrack('upperArmL',[0,.72],[[-1.12,0,-.12],[-1.12,0,-.12]]),
  qTrack('forearmL',[0,.72],[[-.26,0,0],[-.26,0,0]]),
  qTrack('upperArmR',[0,.72],[[-1.12,0,.12],[-1.12,0,.12]]),
  qTrack('forearmR',[0,.72],[[-.26,0,0],[-.26,0,0]])
 ]);

 // 7. PET (gentle crouch + patting stroke for street dogs & cats!)
 const pet=new THREE.AnimationClip('pet',1.0,[
  pTrack('hips',[0,.5,1.0],[[0,HIP_Y-.22,0],[0,HIP_Y-.24,0],[0,HIP_Y-.22,0]]),
  qTrack('spine',[0,.5,1.0],[[.42,0,0],[.48,0,0],[.42,0,0]]),
  qTrack('head',[0,.5,1.0],[[-.12,0,0],[-.18,0,0],[-.12,0,0]]),
  qTrack('thighL',[0,1.0],[[-.52,0,0],[-.52,0,0]]),
  qTrack('shinL',[0,1.0],[[.72,0,0],[.72,0,0]]),
  qTrack('thighR',[0,1.0],[[-.52,0,0],[-.52,0,0]]),
  qTrack('shinR',[0,1.0],[[.72,0,0],[.72,0,0]]),
  qTrack('upperArmL',[0,1.0],[[-.22,0,-.15],[-.22,0,-.15]]),
  qTrack('forearmL',[0,1.0],[[-.38,0,0],[-.38,0,0]]),
  qTrack('upperArmR',[0,.25,.5,.75,1.0],[[-1.08,0,.08],[-1.18,0,.04],[-1.05,0,.08],[-1.18,0,.04],[-1.08,0,.08]]),
  qTrack('forearmR',[0,.25,.5,.75,1.0],[[-.25,0,0],[-.48,0,0],[-.22,0,0],[-.48,0,0],[-.25,0,0]])
 ]);

 sharedClips={idle,walk,run,jump,sit,ride,pet,fumble};
 return sharedClips;
}

export function makeAvatar(scene,color='#3b7fca',skin=skinTones[1],style=0){
 if(!scene.userData.software)return person(scene,color,skin,style,getClips());
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);scene.add(root);

 const paint=(c,r=.38,m=.05)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const shirt=paint(color,.40,.04),skinM=paint(skin,.42,.02),hair=paint(hairColors[0],.50,.03),fringe=paint(hairColors[0],.46,.03),
   pants=paint(pantColors[0],.46,.03),shoeM=paint(shoeColors[0],.38,.05),ink=paint('#141418',.3),
   white=paint('#faf8f5',.36),rubber=paint('#22262d',.65),gold=paint('#f0c250',.25,.65),
   packM=paint('#2b323b',.56,.06),strapM=paint('#1e232a',.62,.04),
   frameM=paint('#16181f',.28,.45),
   lensGlass=new THREE.MeshStandardMaterial({color:'#c8e6ff',roughness:.08,metalness:.25,transparent:true,opacity:.28}),
   lensShade=new THREE.MeshStandardMaterial({color:'#0c1117',roughness:.08,metalness:.8});

 const sphere=new THREE.SphereGeometry(.5,20,14),cube=new THREE.BoxGeometry(1,1,1),torus=new THREE.TorusGeometry(.5,.08,8,18);
 const cyl=new THREE.CylinderGeometry(.5,.5,1,24);
 function mesh(g,m,p,s,parent){const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);parent.add(o);o.castShadow=false;return o;}
 const round=(m,p,s,parent)=>mesh(sphere,m,p,s,parent);
 const block=(m,p,s,parent)=>mesh(cube,m,p,s,parent);
 // Real chamfered RoundedBoxGeometry helper (zero overlapping z-fighting!)
 const rPart=(m,p,s,parent,rad=.065,seg=2)=>{
  const o=new THREE.Mesh(rGeo(s[0],s[1],s[2],Math.min(rad,Math.min(...s)*.38),seg),m);
  o.position.set(...p);parent.add(o);o.castShadow=false;return o;
 };


 
 const bone=(name,parent,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b};
 const hips=bone('hips',body,0,1.06,0);
 const spine=bone('spine',hips,0,.04,0);
 const head=bone('head',spine,0,.84,0);

 // Scale the rig to match the building entrances.
 body.scale.set(.44,.715,.43);
 head.scale.set(.55,.368,.59);

 // Fitted outerwear and layered collar.
 // Filter the weave away outside close portrait views.
 for(const cloth of [shirt,pants]){
  cloth.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 localThread;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalThread=position;');
   shader.fragmentShader='varying vec3 localThread;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 weave=vec2(localThread.x+localThread.z,localThread.y)*124.;
    float nearFade=1.-smoothstep(.26,.67,max(fwidth(weave.x),fwidth(weave.y)));
    diffuseColor.rgb*=1.+nearFade*.086*sin(6.283*weave.x)*sin(6.283*weave.y);
   `);
  };
 }
 shirt.roughness=.88;pants.roughness=.9;skinM.roughness=.66;
 contour(spine,shirt,[[.012,.393,.211],[.08,.421,.241],[.16,.396,.213],[.29,.373,.207],[.54,.448,.261],[.65,.493,.245],[.723,.455,.211],[.768,.253,.174],[.775,.199,.151]],24);
 contour(hips,pants,[[-.16,.332,.168],[-.095,.40,.23],[.034,.397,.216],[.075,.367,.19]]);
 contour(spine,skinM,[[.71,.173,.15],[.81,.14,.131],[.951,.127,.139]]);
 const zip=new THREE.Group(),hood=new THREE.Group();spine.add(zip,hood);
 contour(spine,rubber,[[.738,.217,.188],[.764,.196,.163],[.778,.164,.148]]);
 round(shirt,[0,.72,-.164],[.769,.235,.405],hood);
 const seam=(parent,mat,points,r=.008)=>{
  const path=new THREE.CatmullRomCurve3(points.map(pt=>new THREE.Vector3(...pt)));
  mesh(new THREE.TubeGeometry(path,10,r,5),mat,[0,0,0],[1,1,1],parent);
 };
 seam(zip,rubber,[[0,.05,.24],[0,.28,.213],[0,.55,.267],[0,.65,.251],[0,.73,.193]],.013);
 rPart(gold,[0,.631,.265],[.035,.064,.021],zip,.009,1);
 for(const k of [-1,1]){
  seam(hood,white,[[k*.114,.74,.172],[k*.135,.656,.248],[k*.124,.5,.262]]);
  seam(zip,rubber,[[k*.17,.136,.201],[k*.237,.216,.175],[k*.30,.285,.131]],.009);
 }
 rPart(white,[-.245,.547,.218],[.098,.032,.012],zip,.005,1).rotation.y=-.37;
 
 // Stylized everyday & BGMI tactical backpack options
 const bagGroups=bagStyles.map(()=>{const g=new THREE.Group();spine.add(g);return g});
 // 1: School Bag
 rPart(packM,[0,.40,-.30],[.54,.54,.20],bagGroups[1],.07,2);
 rPart(strapM,[0,.29,-.405],[.44,.22,.055],bagGroups[1],.025,2);
 block(gold,[0,.37,-.438],[.15,.03,.02],bagGroups[1]);
 for(const k of [-1,1]){
  rPart(strapM,[k*.28,.56,-.22],[.09,.44,.05],bagGroups[1],.02,1);
  rPart(strapM,[k*.28,.745,0],[.09,.055,.46],bagGroups[1],.02,1);
  rPart(strapM,[k*.28,.52,.22],[.09,.46,.05],bagGroups[1],.02,1);
 }
 // 2: BGMI Lv.2 Tactical Military Backpack
 const milM=paint('#4a5443',.74,.05),milDark=paint('#2d332a',.8);
 rPart(milM,[0,.40,-.33],[.62,.62,.28],bagGroups[2],.06,2);
 rPart(milDark,[0,.74,-.33],[.46,.16,.22],bagGroups[2],.06,2); // sleeping roll
 rPart(milDark,[0,.30,-.48],[.48,.26,.08],bagGroups[2],.03,1); // front utility pouch
 for(const k of [-1,1]){
  rPart(milDark,[k*.34,.36,-.34],[.10,.26,.16],bagGroups[2],.02,1); // side pouches
  rPart(milDark,[k*.28,.56,-.22],[.10,.46,.06],bagGroups[2],.02,1);
  rPart(milDark,[k*.28,.745,0],[.10,.06,.48],bagGroups[2],.02,1);
  rPart(milDark,[k*.28,.52,.22],[.10,.48,.05],bagGroups[2],.02,1);
 }
 // 3: Casual Canvas Tote Bag (slung on shoulder)
 rPart(paint('#d9c7a6',.86),[0.46,.22,-.06],[.16,.44,.38],bagGroups[3],.03,1);

 // Classic Vest & Outfit overlays (on spine)
 const vestGroup=new THREE.Group();spine.add(vestGroup);
 rPart(paint('#3b4036',.78,.08),[0,.42,0],[.95,.54,.54],vestGroup,.07,2);
 for(const k of [-1,0,1])rPart(paint('#2b2f28',.85),[k*.24,.30,.28],[.19,.18,.07],vestGroup,.02,1); // ammo/utility pouches
 for(const k of [-1,1])rPart(paint('#2b2f28',.85),[k*.28,.74,0],[.16,.08,.48],vestGroup,.02,1);
 const kurtaHem=new THREE.Group();spine.add(kurtaHem);
 contour(kurtaHem,shirt,[[-.285,.476,.262],[-.244,.479,.266],[-.109,.45,.265],[.075,.422,.245],[.143,.392,.214]]);
 contour(kurtaHem,gold,[[-.264,.48,.267],[-.25,.481,.268]]);
 for(let j=0;j<3;j++)round(gold,[0,.668-.067*j,.256],[.033,.022,.027],kurtaHem);
 const trackStripe=new THREE.Group();spine.add(trackStripe);
 for(const k of [-1,1])seam(trackStripe,white,[[k*.14,.751,.133],[k*.28,.652,.185],[k*.38,.57,.149],[k*.421,.55,.094]],.019);

 const face=portrait({head,skinM,hair,ink,white,paint,round});
 const mouthGroups=face.mouths;
 
 // Eyewear & BGMI Face Mask (None / Glasses / Shades / Face Mask)
 const eyeGroups=eyewearStyles.map(()=>{const g=new THREE.Group();head.add(g);return g});
 for(const gi of [1,2]){
  const grp=eyeGroups[gi];
  const lensM=gi===1?lensGlass:lensShade;
  for(const side of [-1,1]){
   const rim=mesh(torus,frameM,[side*.185,.49,.485],[.25,.22,.22],grp);
   rim.rotation.y=side*-.04;
   if(gi===2)block(lensM,[side*.185,.49,.485],[.23,.17,.04],grp);
   else block(lensM,[side*.185,.49,.48],[.21,.15,.02],grp);
   block(frameM,[side*.43,.50,.24],[.035,.038,.50],grp);
  }
  block(frameM,[0,.505,.492],[.13,.035,.035],grp);
 }
 // 3: Tactical Half Face Mask (BGMI style)
 rPart(paint('#1b1e23',.72),[0,.24,.40],[.66,.32,.30],eyeGroups[3],.08,2);
 for(const s of [-1,1])block(paint('#323740',.6),[s*.22,.24,.54],[.12,.04,.04],eyeGroups[3]);

 // Swept crown and sideburns.
 round(hair,[0,.765,-.036],[.939,.462,1.014],head);
 round(hair,[0,.542,-.217],[.89,.739,.621],head);
 const looks=styles.map(()=>{const g=new THREE.Group();head.add(g);return g});
 for(let i=-3;i<=3;i++){
  const lock=round(i%2?fringe:hair,[i*.101,.824-.012*i*i,.245-.014*i*i],[.259,.328,.455],looks[0]);
  lock.rotation.z=-.67+i*.04;lock.rotation.x=.36;
 }
 for(const k of [-1,1])round(hair,[k*.39,.606,.084],[.117,.38,.411],head);
 
 // 1: High Ponytail
 round(hair,[0,.82,-.56],[.455,.48,.48],looks[1]);
 rPart(shirt,[0,.74,-.52],[.34,.14,.28],looks[1],.05,1);
 round(fringe,[0,.384,-.598],[.403,.803,.364],looks[1]).rotation.x=-.12;
 for(const k of [-1,1]){
  round(hair,[k*.414,.538,-.065],[.16,.524,.48],looks[1]);
  round(fringe,[k*.223,.79,.29],[.538,.237,.36],looks[1]).rotation.z=-.37*k;
  round(gold,[k*.50,.36,.10],[.11,.11,.11],looks[1]);
 }
 // 2: Baseball Cap
 rPart(shirt,[0,.86,-.02],[1.06,.38,1.02],looks[2],.12,2);
 rPart(white,[0,.73,.46],[.96,.08,.56],looks[2],.03,2);
 rPart(gold,[0,.88,.50],[.22,.16,.06],looks[2],.02,1);
 // 3: Sleek Bob
 rPart(hair,[0,.84,-.02],[1.08,.34,1.02],looks[3],.11,2);
 for(const k of [-1,1]){
  round(hair,[k*.441,.423,-.048],[.264,.939,.74],looks[3]);
  rPart(fringe,[k*.25,.78,.36],[.46,.20,.26],looks[3],.06,2);
 }
 rPart(hair,[0,.30,-.32],[1.04,.50,.38],looks[3],.09,2);
 // 4: Spiky Textured
 for(let i=-2;i<=2;i++){
  const spike=mesh(new THREE.ConeGeometry(.22,.54,6),i%2?fringe:hair,[i*.17,1.02-Math.abs(i)*.05,.18-Math.abs(i)*.04],[1,1,1],looks[4]);
  spike.rotation.z=-i*.22;spike.rotation.x=.22;
 }
 for(let i=-1;i<=1;i++){
  const back=mesh(new THREE.ConeGeometry(.22,.46,6),hair,[i*.21,.94,-.18],[1,1,1],looks[4]);
  back.rotation.x=-.42;back.rotation.z=-i*.22;
 }
 for(const k of [-1,1])rPart(hair,[k*.48,.58,.04],[.13,.38,.40],looks[4],.04,1);
 // 5: Curly Afro / Clouds
 const puffOffsets=[
  [0,1.02,0,.43],[.34,.92,.14,.37],[-.34,.92,.14,.37],
  [.28,.94,-.22,.37],[-.28,.94,-.22,.37],[0,.90,.32,.33],
  [.46,.68,.02,.33],[-.46,.68,.02,.33],[.40,.66,-.28,.35],
  [-.40,.66,-.28,.35],[0,.78,-.42,.38],[.16,1.10,-.08,.31],[-.16,1.10,-.08,.31]
 ];
 for(const [px,py,pz,r] of puffOffsets)round(hair,[px,py,pz],[r,r*.92,r],looks[5]);
 // 6: BGMI Iconic Level 3 Spetsnaz Helmet!
 const helmM=paint('#383e45',.42,.55),visorM=paint('#191d22',.28,.65);
 rPart(helmM,[0,.64,-.02],[1.14,.74,1.12],looks[6],.24,3);
 rPart(helmM,[0,.40,.08],[1.16,.38,1.02],looks[6],.10,2); // lower cheek shield
 rPart(visorM,[0,.50,.56],[.94,.30,.12],looks[6],.04,2); // steel visor plate
 block(paint('#0a0c0e',.2),[0,.51,.625],[.68,.065,.03],looks[6]); // iconic horizontal eye slit!
 // 7: Over-Ear Studio Headphones
 rPart(hair,[0,.84,-.04],[.98,.26,.94],looks[7],.10,2);
 const hpM=paint('#1f2328',.32,.4),hpAcc=paint('#e0483e',.35,.2);
 rPart(hpM,[0,.98,0],[1.06,.11,.18],looks[7],.04,2);
 for(const k of [-1,1]){
  mesh(cyl,hpM,[k*.55,.52,0],[.22,.34,.34],looks[7]).rotation.z=Math.PI/2;
  mesh(cyl,hpAcc,[k*.61,.52,0],[.14,.20,.20],looks[7]).rotation.z=Math.PI/2;
 }
 // 8: Cozy Knitted Beanie
 rPart(shirt,[0,.76,-.02],[1.06,.50,1.04],looks[8],.18,3);
 rPart(paint('#24292e',.85),[0,.64,.0],[1.10,.16,1.08],looks[8],.06,2);

 const sleeves=[];
 const [upperArmL,upperArmR]=[-1,1].map(k=>bone('upperArm'+(k<0?'L':'R'),spine,.453*k,.669,0));
 const [forearmL,forearmR]=[upperArmL,upperArmR].map((u,i)=>{
  const f=bone(i?'forearmR':'forearmL',u,0,-.34,0);
  contour(u,shirt,[[-.222,.15,.15],[-.18,.164,.169],[-.09,.157,.172],[.008,.161,.173],[.059,.117,.142],[.083,.074,.087],[.09,.031,.044]]);
  sleeves.push(contour(u,shirt,[[-.386,.126,.144],[-.324,.128,.136],[-.304,.146,.144],[-.27,.129,.134],[-.177,.159,.161]]));
  sleeves.push(contour(f,shirt,[[-.29,.094,.107],[-.25,.097,.109],[-.23,.117,.121],[-.13,.128,.138],[-.043,.147,.146],[.043,.109,.122]]));
  if(!i)contour(f,rubber,[[-.29,.11,.122],[-.246,.11,.122]]);
  round(skinM,[0,-.352,.023],[.166,.209,.208],f);
  round(skinM,[i?-.053:.053,-.335,.105],[.086,.116,.085],f).rotation.x=-.36;
  return f;
 });
 const [thighL,thighR]=[-1,1].map(k=>bone('thigh'+(k<0?'L':'R'),hips,.204*k,-.06,0));
 const [shinL,shinR]=[thighL,thighR].map((u,i)=>{
  const leg=bone(i?'shinR':'shinL',u,0,-.42,0);
  contour(u,pants,[[-.467,.151,.159],[-.42,.147,.17],[-.382,.165,.173],[-.34,.156,.167],[-.151,.187,.203],[-.052,.202,.215],[.056,.178,.194]]);
  contour(leg,pants,[[-.354,.119,.144],[-.294,.147,.156],[-.259,.13,.146],[-.13,.157,.17,-.025],[-.054,.143,.14],[.054,.154,.169]]);
  contour(leg,shoeM,[[-.466,.175,.305,.113],[-.416,.177,.301,.108],[-.382,.16,.226,.059],[-.299,.134,.166,-.016]]);
  contour(leg,rubber,[[-.514,.154,.28,.117],[-.492,.181,.321,.112],[-.465,.181,.321,.112]]);
  contour(leg,white,[[-.47,.181,.321,.112],[-.442,.181,.32,.112]]);
  for(let j=0;j<3;j++)block(white,[0,-.325-j*.024,.155+j*.058],[.18,.014,.019],leg);
  return leg
 });
 
 // Held props attached to right forearm bone + Natural Grocery Bag
 const props=['chai','lime','singara','cake'].map((kind,i)=>{
  const g=new THREE.Group();forearmR.add(g);g.position.set(0,-.42,.2);g.scale.set(.87,.62,.87);
  if(i===3){
   const tube=new THREE.CylinderGeometry(.5,.5,1,12);
   mesh(tube,white,[0,0,0],[.5,.04,.5],g);
   mesh(tube,paint('#75381b'),[0,.11,0],[.39,.19,.39],g);
   mesh(tube,white,[0,.215,0],[.4,.04,.4],g);
   round(paint('#ac2539'),[0,.27,0],[.11,.11,.11],g)
  }else if(i===2)mesh(new THREE.ConeGeometry(.5,1,5),paint('#e39a34'),[0,.09,0],[.49,.49,.49],g);
  else{
   const tea=paint(i?'#d5da74':'#bd602f');
   mesh(new THREE.CylinderGeometry(.5,.35,1,12),tea,[0,.095,0],[.39,.42,.39],g);
   mesh(new THREE.CylinderGeometry(.5,.5,1,12),white,[0,.296,0],[.42,.052,.42],g);
   mesh(new THREE.CylinderGeometry(.5,.5,1,12),paint(i?'#a3b435':'#7b3d1f'),[0,.329,0],[.355,.02,.355],g);
  }
  g.visible=false;return g;
 });
 const groceryBag=makeGroceryBag();
 groceryBag.position.set(0,-.42,.10);
 groceryBag.scale.set(1.25,1.0,1.25);
 forearmR.add(groceryBag);

 const sh=new THREE.Mesh(new THREE.CircleGeometry(.34,22),new THREE.MeshBasicMaterial({color:'#192420',transparent:true,opacity:.26,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;scene.add(sh);

 let nameplate=null;
 function setLabel(text,accent='#ffffff'){
  if(nameplate){root.remove(nameplate);nameplate.material.map?.dispose();nameplate.material.dispose();nameplate=null}
  if(!text)return;
  const sp=makeNameplate(text,accent);
  if(sp){sp.position.set(0,1.95,0);root.add(sp);nameplate=sp}
 }

 // AnimationMixer + smooth crossfading actions
 const clips=getClips();
 const mixer=new THREE.AnimationMixer(body);
 const actions={};
 for(const [name,clip] of Object.entries(clips)){
  actions[name]=mixer.clipAction(clip);
 }
 let currentState='idle';
 actions.idle.play();
 let lastT=null,bank=0,squash=1,prevJump=0;

 function setState(next,fade=.18,speedScale=1){
  const action=actions[next]||actions.idle;
  action.timeScale=speedScale;
  if(next===currentState)return;
  const prev=actions[currentState];
  action.reset().setEffectiveWeight(1).play();
  if(prev)prev.crossFadeTo(action,fade,false);
  currentState=next;
 }

 let baseScaleX=.44,baseScaleY=.715,baseScaleZ=.43;
 function dress(c,st,tone,extras={}){
  shirt.color.set(c);skinM.color.set(tone);
  looks.forEach((g,i)=>g.visible=i===st);
  if(extras.hairColor){
   hair.color.set(extras.hairColor);
   fringe.color.set(extras.hairColor).offsetHSL(0,-.02,.04);
  }
  if(extras.pantColor)pants.color.set(extras.pantColor);
  if(extras.shoeColor)shoeM.color.set(extras.shoeColor);
  if(typeof extras.eyewear==='number')eyeGroups.forEach((g,i)=>g.visible=i===extras.eyewear);
  else eyeGroups.forEach((g,i)=>g.visible=i===0);
  if(typeof extras.mood==='number')mouthGroups.forEach((g,i)=>g.visible=i===extras.mood);
  else mouthGroups.forEach((g,i)=>g.visible=i===0);
  // Bag style (default School Bag = 1)
  const bg=typeof extras.bag==='number'?extras.bag:1;
  bagGroups.forEach((g,i)=>g.visible=i===bg);
  // Outfit style (0 Field jacket, 1 Tactical Vest, 2 T-Shirt, 3 Button-down, 4 Track top)
  const os=typeof extras.outfit==='number'?extras.outfit:0;
  vestGroup.visible=os===1;
  for(const sleeve of sleeves)sleeve.material=os===2?skinM:shirt;
  hood.visible=os===0;zip.visible=os===0||os===4;
  kurtaHem.visible=os===3;
  trackStripe.visible=os===4;
  // Body style (0 Classic, 1 Roblox R15 compact, 2 GTA 5 Smooth athletic)
  const bs=typeof extras.body==='number'?extras.body:0;
  if(bs===2){baseScaleX=.45;baseScaleY=.80;baseScaleZ=.40;head.scale.set(.50,.33,.56);sh.material.opacity=.34;}
  else if(bs===0){baseScaleX=.42;baseScaleY=.77;baseScaleZ=.39;head.scale.set(.546,.357,.59);sh.material.opacity=.26;}
  else{baseScaleX=.44;baseScaleY=.715;baseScaleZ=.43;head.scale.set(.55,.368,.59);sh.material.opacity=.26;}
 }
 dress(color,style,skin);

 return {
  root,body,shirt,shadow:sh,hairGroups:looks,bones:{hips,spine,head,upperArmL,forearmL,upperArmR,forearmR,thighL,shinL,thighR,shinR},mixer,actions,dress,setLabel,
  update(t,walking=false,jump=0,waving=false,sitting=false,item='',ride='',sip=0,running=false,turnRate=0,speedRatio=1,petting=false){
   const dt=lastT===null?1/60:Math.max(0,Math.min(.08,t-lastT));
   lastT=t;

   root.visible=!isEnclosed(ride);sh.visible=root.visible;
   const pedaling=isTwoWheeler(ride);
   props.forEach((prop,i)=>{
    prop.visible=['chai','lime','singara','cake'][i]===item&&!ride;
    prop.position.set(0,-.42,.2+.04*sip);
    prop.rotation.x=1.6+.68*sip;
   });
   groceryBag.visible=item==='grocery_bag'&&!ride;

   const {x,z}=root.position;
   const stairY=stepHeightAt(x,z)??amityGroundAt(x,z)??kolkataGroundAt(x,z);
   const deck=Math.abs(x-711)<2.6&&z>=598.2&&z<615.8;
   const ground=stairY!==null?stairY:(atBuilding(x,z,.15)?.172:deck?.293:((x-711)/10)**2+((z-606.8)/6.2)**2<1?.26:pavement(x,z)||(x>397&&x<1140&&Math.abs(z-342)<3.05?.136:0)||(Math.abs(x-711)<4&&z>547&&z<629?.156:.058));
   sh.position.set(x,ground+.014,z);
   const sScale=Math.max(.55,1-jump*.16);
   sh.scale.setScalar(sScale);
   body.position.y=ground-.041+jump;
   if(nameplate)nameplate.position.y=ground+1.95;

   // Crisp landing squash & spring-back feel
   if(prevJump>.18&&jump<=.02)squash=.84;
   prevJump=jump;
   squash+=(1-squash)*Math.min(1,dt*14);
   const stretch=jump>.15?Math.min(1.08,1+jump*.03):1;
   body.scale.set(baseScaleX*(2-squash),baseScaleY*squash*stretch,baseScaleZ*(2-squash));

   // Choose locomotion clip with speed-matched timeScale (zero foot-sliding!)
   if(pedaling)setState('ride',.16,walking?1.35:.25);
   else if(petting)setState('pet',.12,1);
   else if(sitting)setState('sit',.20,1);
   else if(jump>.12)setState('jump',.12,1);
   else if(walking&&running)setState('run',.14,Math.max(.75,Math.min(1.35,speedRatio)));
   else if(walking)setState('walk',.16,Math.max(.65,Math.min(1.4,speedRatio)));
   else setState('idle',.24,1);

   mixer.update(dt);face.blink(t);

   // Smooth banking into quick turns (forward lean + subtle lateral tilt)
   const targetBank=THREE.MathUtils.clamp(-turnRate*.16,-.18,.18);
   bank+=(targetBank-bank)*Math.min(1,dt*12);
   body.rotation.z=bank;

   // Additive pose overrides for waving & holding/sipping drinks
   if(waving){
    upperArmR.rotation.z=2.35+Math.sin(t*10)*.24;
    upperArmR.rotation.x=-.25;
    forearmR.rotation.x=-.55+Math.sin(t*10)*.18;
   }else if(item==='grocery_bag'&&!ride){
    upperArmR.rotation.x=.06;
    upperArmR.rotation.z=.10;
    forearmR.rotation.x=-.14;
   }else if(item&&!ride){
    upperArmR.rotation.x=-.95-sip*.55;
    upperArmR.rotation.z=-.12-sip*.28;
    forearmR.rotation.x=-.65-sip*.55;
   }
  },
  dispose(){
   mixer.stopAllAction();
   scene.remove(root,sh);
   const resources=new Set([sh.material,sh.geometry]);
   root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}});
   resources.forEach(o=>o.dispose());
  }
 };
}
