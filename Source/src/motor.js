import {coupe} from './transport.js';
import {finish} from './finishes.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Original local profiles in metres, front along +Z. Merge trim into the body
// and share each model. Wheel positions rotate in the vertex shader.
const cache=new Map();
const lamp='#fff6d7',red='#bb2621',dark='#171b20',rubber='#202025',rim='#c5c6c0',chrome='#a6b6b9',glass='#263842';
function shell(kind,paint){
 const key=kind+paint;if(cache.has(key))return cache.get(key);
 const pos=[],nrm=[],rgb=[],props=[],axes=[],index=[],c=new T.Color();
 const hatch=kind==='hatchback',truck=kind==='truck',pickup=kind==='pickup';
 const suv=kind==='suv',van=kind==='van',auto=kind==='auto',utility=suv||van||auto||hatch;
 const offset=suv?.14:van?.38:auto?.32:0;
 const apply=(geo,col,rough=.47,ax=null)=>{
  const a=geo.attributes.position,b=geo.attributes.normal,start=pos.length/3;c.set(col);
  const shine=col===lamp?1:col===red?2:col===glass?3:col===paint?4:0;
  for(let i=0;i<a.count;i++){
   pos.push(a.getX(i),a.getY(i),a.getZ(i));nrm.push(b.getX(i),b.getY(i),b.getZ(i));
   rgb.push(c.r,c.g,c.b);props.push(rough,shine);axes.push(ax?.[0]||0,ax?.[1]||0)
  }
  if(geo.index)for(const i of geo.index.array)index.push(i+start);
  else for(let i=0;i<a.count;i++)index.push(start+i);
  geo.dispose()
 };
 function block(x,y,z,w,h,d,col,round=0,rx=0,ry=0,rz=0,ax){
  const g=round?new RoundedBoxGeometry(w,h,d,1,round):new T.BoxGeometry(w,h,d);
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);apply(g,col,col===rim?.24:.46,ax)
 }
 function tube(x,y,z,r,len,col,ax){
  const g=new T.CylinderGeometry(r,r,len,24).rotateZ(Math.PI/2).translate(x,y,z);
  apply(g,col,col===rubber?.88:.3,ax)
 }
 function skin(rows,col,rough){
  const points=[],idx=[];
  for(const [y,w,a,b,r] of rows){
   const start=points.length/3;
   for(const [X,Z,begin] of [[1,b,0],[-1,b,1],[-1,a,2],[1,a,3]]){
    for(let j=0;j<5;j++){
     const rad=(begin+j/4)*Math.PI*.5;
     points.push((w-r)*X+r*Math.cos(rad),y,Z+(Z===b?-r:r)+r*Math.sin(rad))
    }
   }
   if(start)for(let j=0;j<20;j++){
    const i=start+j,k=start+(j+1)%20;idx.push(i-20,i,k,k,k-20,i-20)
   }
  }
  const last=points.length/3-20;
  for(let i=1;i<19;i++)idx.push(0,i,i+1,last,last+i+1,last+i);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();apply(g,col,rough)
 }
 // Short overhang cab with a separate bed or ribbed freight body.
 if(truck||pickup){
  const roof=truck?2.51:1.93;
  block(0,.392,0,1.69,.28,5.09,dark,.035);
  skin([[.47,.93,-.25,2.536,.13],[.66,1.04,-.3,2.57,.146],[1.05,1.046,-.271,2.52,.151],[1.18,.987,-.25,2.38,.113]],paint,.28);
  skin([[1.16,.975,-.258,truck?2.386:1.88,.13],[roof-.09,.877,-.19,truck?2.121:1.24,.16]],glass,.14);
  block(0,roof,-.035+(truck?1:.55),1.89,.162,truck?2.39:1.55,paint,.079);
  block(0,.56,2.584,2.08,.249,.19,dark,.06);
  block(0,.91,2.56,1.14,.43,.075,dark,.03);
  for(let j=0;j<4;j++)block(0,.75+j*.1,2.61,1.08,.022,.03,chrome);
  if(truck){
   block(0,1.76,-1.52,2.096,2.22,2.57,'#dad8cd',.054);
   for(let j=0;j<10;j++)block(0,.89+j*.184,-2.821,2.04,.025,.04,chrome);
   block(0,1.25,-1.52,2.12,.22,2.67,paint);
  }else{
   block(0,.71,-1.49,2.065,.26,2.52,dark,.04);
   block(0,1.014,-2.664,2.058,.59,.144,paint,.066);
   block(0,1.176,-2.741,.392,.082,.03,dark,.015);
   block(0,1.77,-.39,1.77,.12,.122,chrome,.04);
  }
  block(0,.57,-2.71,2.135,.219,.167,dark,.025);
  block(0,.574,-2.804,.66,.15,.04,'#efd489',.01);
  for(const k of [-1,1]){
   if(truck){
    for(let j=0;j<14;j++)block(k*1.052,1.74,-.33-.18*j,.044,2.107,.026,chrome);
    block(k*.563,1.752,-2.864,.049,2.13,.048,chrome);
   }else{
    block(k*.96,1.026,-1.47,.18,.58,2.48,paint,.056);
    block(k*.96,1.328,-1.47,.18,.039,2.48,dark,.015);
    block(k*.831,1.475,-.39,.102,.64,.12,chrome,.039);
   }
   block(k*.871,.95,-2.767,.209,.44,.081,red,.027);
   block(k*.871,.901,-2.816,.205,.046,.026,lamp);
   block(k*.791,.992,2.521,.377,.179,.125,lamp,.04);
   block(k*.918,(roof+1.15)*.5,-.176,.154,roof-1.1,.176,paint,.044);
   block(k*.9,(roof+1.15)*.5,truck?2.23:1.53,.144,truck?1.41:1.015,.122,paint,.034,truck?-.2:-.692);
   block(k*1.1,1.39,1.47,.29,.219,.179,paint,.058);
   block(k*1.054,1.05,.046,.036,.061,.213,chrome);
   for(const z of (truck?[-2.137,-1.13,1.72]:[-1.77,1.72])){
    const axis=[.466,z];
    tube(k*.98,.466,z,.469,.34,rubber,axis);
    tube(k*1.153,.466,z,.316,.04,chrome,axis);
    tube(k*1.177,.466,z,.263,.03,dark,axis);
    for(let j=0;j<6;j++){
     const a=j*Math.PI/3;
     block(k*1.196,.466+.13*Math.cos(a),z+.13*Math.sin(a),.023,.224,.072,rim,0,a,0,0,axis);
    }
    tube(k*1.194,.466,z,.097,.062,chrome,axis);
   }
  }
 }else{
 const tail=utility?-2.01:-1.64,topRear=utility?-1.79:-.986,wind=van||auto?1.78:1.32,nose=van||auto?1.43:.58;
 const belt=.976+offset*.51,top=1.486+offset;
 skin([[.156,.772,-2.02,2.03,.27],[.24,.916,-2.16,2.169,.228],[.43,.95,-2.19,2.22,.245],[.704,.94,-2.171,2.206,.26],[.832,.921,-2.16,2.118,.251],[belt,.872,-2.053,wind,.167]],paint,.28);
 skin([[belt-.058,.865,tail-.121,wind+.058,.144],[belt+.091,.847,tail+.021,wind-.081,.14],[top-.06,.739,topRear,nose,.191],[top,.652,topRear+.064,nose-.018,.129]],glass,.16);
 skin([[top-.053,.741,topRear-.06,nose+.056,.167],[top+.012,.73,topRear-.091,nose+.018,.156],[top+.075,.61,topRear+.048,nose-.132,.25]],auto?'#e6b644':paint,.29);
 block(0,.235,0,1.885,.124,4.31,dark,.059);
 block(0,.54,2.216,1.09,.323,.046,dark,.034);
 for(let j=0;j<5;j++)block(0,.428+.052*j,2.249,1.039,.012,.016,j===4?chrome:'#333940');
 block(0,.735,2.211,1.14,.029,.031,chrome);
 block(0,.321,2.17,1.63,.089,.073,dark,.034);
 block(0,.316,-2.175,1.54,.133,.059,dark,.026);
 block(0,.771,-2.172,1.41,.041,.038,chrome);
 for(const side of [-1,1]){
  const z=side>0?2.262:-2.213;
  block(0,side>0?.446:.605,z,.585,.134,.035,side>0?'#e4e3d5':'#eedaa2',.016);
  for(let i=-3;i<=3;i++)block(i*.061,side>0?.451:.61,z+.02*side,.025,.056,.008,dark);
  block(side*.71,.734,2.134,.49,.183,.112,dark,.04,-.17,.42*side);
  block(side*.71,.737,2.15,.447,.127,.117,lamp,.035,-.17,.42*side);
  block(side*.71,.74,2.199,.412,.014,.021,chrome,0,-.17,.42*side);
  block(side*.73,.687,2.193,.366,.028,.048,chrome,.01,0,.34*side);
  block(side*.751,.722,-2.13,.381,.19,.103,red,.041,0,-side*.37);
  block(side*.746,.711,-2.172,.33,.04,.054,lamp,0,0,-side*.37);
  block(side*.814,.479,2.155,.11,.057,.095,lamp,.024);
  block(side*.966,belt+.131,wind-.289,.267,.128,.213,paint,.063);
  block(side*.997,belt+.135,wind-.388,.186,.081,.029,glass,.014);
  block(side*.914,.265,0,.061,.111,2.17,dark);
  block(side*.888,belt-.067,(tail+wind)/2,.04,.033,wind-tail,chrome);
  block(side*.804,(top+belt)/2,-.271,.061,top-belt+.01,.139,dark,0,0,0,side*.23);
  for(const [start,end] of [[tail,topRear],[wind,nose]]){
   const delta=end-start,dy=top-belt;
   block(side*.763,belt+dy*.5,(start+end)*.5,.082,Math.hypot(delta,dy),.089,paint,.024,Math.atan2(delta,dy),0,side*.178)
  }
  if(suv||van)block(side*.58,top+.118,-.507,.079,.069,2.15,chrome,.03);
  if(van)block(side*.841,belt+.318,-1.226,.067,.702,1.42,paint,.029);
  for(const j of [-1,1]){
   block(side*.923,belt-.174,j*.56-.511,.059,.036,.197,chrome,.013);
   const z=j*1.394,y=.364,axis=[y,z];
   tube(.941*side,y,z,.399,.064,dark);
   tube(.911*side,y,z,.359,.238,rubber,axis);
   tube(1.033*side,y,z,.246,.014,'#969a98',axis);tube(1.043*side,y,z,.226,.014,'#34373a',axis);
   for(let k=0;k<7;k++){
    const a=k*Math.PI*2/7;
    block(side*1.055,y+.123*Math.cos(a),z+.123*Math.sin(a),.021,.201,.047,rim,0,a,0,0,axis)
   }
   tube(1.062*side,y,z,.069,.039,chrome,axis)
  }
  block(side*.853,belt-.043,wind-.054,.047,.11,.27,dark,.02);
  for(const zz of [-1.024,-.265,.99])block(side*.937,.635,zz,.008,.446,.009,'#485052');
 }
 if(hatch||suv){
   block(0,top+.054,-1.91,1.57,.084,.402,paint,.037);
   block(0,top+.017,-2.11,.771,.029,.022,red);
   block(0,belt+.026,-2.148,1.502,.061,.047,dark,.014);
   block(0,.704,-2.19,1.547,.04,.024,red);
   block(0,.72,-2.225,.151,.078,.038,chrome,.017);
   for(const k of [-1,1]){
    block(k*.66,.263,-2.206,.243,.093,.081,chrome,.037);
    block(k*.66,.26,-2.241,.191,.066,.025,dark,.015);
   }
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,a,size] of [['position',pos,3],['normal',nrm,3],['color',rgb,3],['finish',props,2],['axle',axes,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,size));
 g.setIndex(index);g.computeBoundingSphere();cache.set(key,g);return g
}
const shader=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,envMap:finish('lighting'),envMapIntensity:.71});
shader.onBeforeCompile=function(s){
 s.vertexShader='attribute vec2 finish,axle; varying vec2 coat; uniform float rollAngle,steering;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
  #include <beginnormal_vertex>
  coat=finish;
  float angle=0.;
  #ifndef USE_INSTANCING
    angle=rollAngle*step(.01,axle.x);
  #endif
  mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  objectNormal.yz=spin*objectNormal.yz;
  float turn=steering*step(.01,axle.y);
  mat2 yawWheel=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
  objectNormal.xz=yawWheel*objectNormal.xz;
 `).replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.yz=axle+spin*(transformed.yz-axle);
  vec2 hub=vec2(sign(position.x)*(axle.x>.42?.98:.911),axle.y);
  transformed.xz=hub+yawWheel*(transformed.xz-hub);
 `);
 s.uniforms.steering={value:0};s.uniforms.brake={value:0};s.uniforms.rollAngle={value:0};s.uniforms.darkness={value:0};
 s.fragmentShader='varying vec2 coat; uniform float darkness,brake;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=coat.x;').replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  float tag=coat.y;
  if(tag==1.)totalEmissiveRadiance+=vec3(1.,.87,.62)*(.21+1.92*darkness);
  if(tag==2.)totalEmissiveRadiance+=vec3(.45,.02,.006)*(.59+darkness+brake*4.);
  if(tag>2.5){
    vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float towers=fract(atan(r.z,r.x)*5.5);
    float roof=.08+.22*fract(sin(floor(atan(r.z,r.x)*5.5)*36.9)*783.);
    float sky=smoothstep(roof-.055,roof+.04,r.y);
    float glint=smoothstep(.16,.25,towers)*(1.-smoothstep(.64,.76,towers));
    float windows=glint*step(.62,fract(r.y*47.))*(1.-sky)*step(0.,r.y);
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    float glass=1.-step(3.5,tag);
    totalEmissiveRadiance+=mix(vec3(.043,.045,.037),vec3(.48,.62,.72),sky)*(.084+edge*.37+glass*.179)*(1.-.78*darkness);
    totalEmissiveRadiance+=vec3(.94,.68,.38)*windows*glass*(.03+.087*darkness);
  }
 `);
 this.userData.program=s
};
function attach(mesh){
 mesh.receiveShadow=true;
 mesh.onBeforeRender=(renderer,scene,cam,g,mat)=>{
  const u=mat.userData.program?.uniforms;
  mat.envMapIntensity=.78-.64*(scene.userData.lightLevel||0);
  if(u){u.brake.value=mesh.userData.brake||0;u.steering.value=mesh.userData.steer||0;u.darkness.value=scene.userData.lightLevel||0;u.rollAngle.value=mesh.userData.roll||0;mat.uniformsNeedUpdate=true}
 }
}
const contact=new T.MeshBasicMaterial({color:'#101317',transparent:true,opacity:.48,depthWrite:false});
contact.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 uvFoot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nuvFoot=uv-.5;');
 s.fragmentShader='varying vec2 uvFoot;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.32,.5,max(abs(uvFoot.x),abs(uvFoot.y)));')
};
const shadow=new T.PlaneGeometry(2.82,5.72).rotateX(-Math.PI/2);
export function motor(scene,kind,paint,hero=false){
 if(hero&&kind==='car')return coupe(scene,paint,new T.Mesh(shadow,contact));
 const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35,envMap:finish('lighting'),envMapIntensity:.71});
 body.onBeforeCompile=shader.onBeforeCompile;
 const g=new T.Group(),m=new T.Mesh(shell(kind,paint),body),base=new T.Mesh(shadow,contact);
 attach(m);base.position.y=.027;g.add(m,base);scene.add(g);
 if(kind==='auto')g.scale.set(.81,1,.77);
 if(kind==='hatchback')g.scale.set(1,1.022,.894);
 if(kind==='pickup'||kind==='truck')base.scale.set(1.19,1,1.31);
 g.userData.control=(steer,brake)=>{m.userData.steer=steer*.37;m.userData.brake=brake?1:0};
 g.userData.roll=distance=>{m.userData.roll=distance/((kind==='pickup'||kind==='truck')?.466:.359)};
 return g
}
export function parkCars(scene,locations){
 const byCell=new Map(),dummy=new T.Object3D();
 for(const item of locations){
  const key=item.color+Math.floor(item.x/310);
  if(!byCell.has(key))byCell.set(key,[]);byCell.get(key).push(item)
 }
 for(const list of byCell.values()){
  const kind=list[0].x%3<1?'suv':'car';
  const g=shell(kind,list[0].color);
  const bodyMesh=new T.InstancedMesh(g,shader,list.length);attach(bodyMesh);
  const shadowMesh=new T.InstancedMesh(shadow,contact,list.length);
  list.forEach((item,i)=>{
   const {x,y,z,a}=item;
   item.kind=kind;item.mesh=bodyMesh;item.shadowMesh=shadowMesh;item.slot=i;
   dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.updateMatrix();bodyMesh.setMatrixAt(i,dummy.matrix);
   dummy.position.set(x,y+.025,z);dummy.updateMatrix();shadowMesh.setMatrixAt(i,dummy.matrix);
  });
  for(const m of [bodyMesh,shadowMesh]){m.computeBoundingSphere();m.userData.cell=true;scene.add(m)}
 }
}
