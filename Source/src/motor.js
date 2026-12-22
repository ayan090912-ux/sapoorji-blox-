import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Original local profiles in metres, front along +Z. Merge trim into the body
// and share each model. Wheel positions rotate in the vertex shader.
const cache=new Map();
const lamp='#fff6d7',red='#bb2621',dark='#171b20',rubber='#202025',rim='#c5c6c0',chrome='#a6b6b9',glass='#263842';
function shell(kind,paint){
 const key=kind+paint;if(cache.has(key))return cache.get(key);
 const pos=[],nrm=[],rgb=[],props=[],axes=[],index=[],c=new T.Color();
 const suv=kind==='suv',van=kind==='van',auto=kind==='auto',utility=suv||van||auto;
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
 const g=new T.BufferGeometry();
 for(const [key,a,size] of [['position',pos,3],['normal',nrm,3],['color',rgb,3],['finish',props,2],['axle',axes,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,size));
 g.setIndex(index);g.computeBoundingSphere();cache.set(key,g);return g
}
const shader=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.18});
shader.onBeforeCompile=function(s){
 s.vertexShader='attribute vec2 finish,axle; varying vec2 coat; uniform float rollAngle;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
  #include <beginnormal_vertex>
  coat=finish;
  float angle=0.;
  #ifndef USE_INSTANCING
    angle=rollAngle*step(.01,axle.x);
  #endif
  mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  objectNormal.yz=spin*objectNormal.yz;
 `).replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.yz=axle+spin*(transformed.yz-axle);
 `);
 s.uniforms.rollAngle={value:0};s.uniforms.darkness={value:0};
 s.fragmentShader='varying vec2 coat; uniform float darkness;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=coat.x;').replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  float tag=coat.y;
  if(tag==1.)totalEmissiveRadiance+=vec3(1.,.87,.62)*(.21+1.92*darkness);
  if(tag==2.)totalEmissiveRadiance+=vec3(.45,.02,.006)*(.31+darkness);
  if(tag>2.5){
    vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float sky=smoothstep(-.08,.39,r.y+.056*sin(r.x*25.));
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    float glass=1.-step(3.5,tag);
    totalEmissiveRadiance+=mix(vec3(.043,.045,.037),vec3(.48,.62,.72),sky)*(.052+edge*.33+glass*.117)*(1.-.83*darkness);
  }
 `);
 this.userData.program=s
};
function attach(mesh){
 mesh.receiveShadow=true;
 mesh.onBeforeRender=(renderer,scene,cam,g,mat)=>{
  const u=mat.userData.program?.uniforms;
  if(u){u.darkness.value=scene.userData.lightLevel||0;u.rollAngle.value=mesh.userData.roll||0;mat.uniformsNeedUpdate=true}
 }
}
const contact=new T.MeshBasicMaterial({color:'#101317',transparent:true,opacity:.48,depthWrite:false});
contact.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 uvFoot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nuvFoot=uv-.5;');
 s.fragmentShader='varying vec2 uvFoot;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.32,.5,max(abs(uvFoot.x),abs(uvFoot.y)));')
};
const shadow=new T.PlaneGeometry(2.82,5.72).rotateX(-Math.PI/2);
export function motor(scene,kind,paint){
 const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.18});
 body.onBeforeCompile=shader.onBeforeCompile;
 const g=new T.Group(),m=new T.Mesh(shell(kind,paint),body),base=new T.Mesh(shadow,contact);
 attach(m);base.position.y=.027;g.add(m,base);scene.add(g);
 if(kind==='auto')g.scale.set(.81,1,.77);
 g.userData.roll=distance=>{m.userData.roll=distance/.359};
 return g
}
export function parkCars(scene,locations){
 const byCell=new Map(),dummy=new T.Object3D();
 for(const item of locations){
  const key=item.color+Math.floor(item.x/310);
  if(!byCell.has(key))byCell.set(key,[]);byCell.get(key).push(item)
 }
 for(const list of byCell.values()){
  const g=shell(list[0].x%3<1?'suv':'car',list[0].color);
  for(const shape of [g,shadow]){
   const m=new T.InstancedMesh(shape,shape===g?shader:contact,list.length);if(shape===g)attach(m);
   list.forEach(({x,y,z,a},i)=>{dummy.position.set(x,y+(shape===g?0:.025),z);dummy.rotation.y=a;dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});
   m.computeBoundingSphere();m.userData.cell=true;scene.add(m)
  }
 }
}
