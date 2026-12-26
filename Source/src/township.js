import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import packed from './facade.json' with {type:'json'};
import {buildings} from './layout.js';
import {roofPlan,heightOf,high} from './plans.js';

// Local coordinates use the footprint basis. Each opening is set into a
// deeper plaster bay. The small metal parts only exist near the viewer.
const ivory='#f1efe9',cream='#e4d8c0',trim='#ebe6da',dark='#43474a';
export function elevations(b,id,box,software,details){
 const {x,z,a,w,d,t,floors}=b,c=Math.cos(a),s=Math.sin(a),base=3.85,H=floors*2.75,Y=base+H,mid=base+H/2;
 const tall=high(b),F=d/2;
 // Authentic Shukhobrishti tower & Spandan facade palette verified from on-site footage:
 // chalk off-white (#f1efe9 / #f0eee8), soft apricot-sand (#e8c79b / #e8d3b2), cool slate (#4f606e)
 const sand=(tall?['#f0eee8','#e8c79b','#e9dfd0','#f1efe9']:['#edeae2','#e8d3b2','#f0eee8','#e5cfb0'])[Math.floor(b.z/30+id/5)%4];
 const coreSlate=tall?(id%2?'#4f606e':'#5d6e7c'):'#525e68';
 function B(u,y,v,W,h,D,col){box(x+c*u-s*v,y,z+s*u+c*v,W,h,D,col,-a)}
 function fit(name,u,y,v,dir,scale=1,sy=1){
  details.push({name,x:x+c*u-s*v,y,z:z+s*u+c*v,angle:-a+(dir<0?Math.PI:0),scale,sy})
 }
 const bay=tall?w*.173:w*.212,outer=tall?w*.395:w*.373;
 const opening=tall?2.96:2.12;
 B(0,mid,0,w,H,d,sand);
 B(0,3.792,0,w+.21,.242,d+.49,'#b9b6a8');
 B(0,1.82,0,4,3.65,5,'#aea896');
 B(0,.536,0,4.02,.938,5.02,'#76716a');
 for(const sign of [-1,1]){
  const P=(u,y,v,W,h,D,col)=>B(u,y,(F+v)*sign,W,h,D,col);
  // Stilt columns (crisp pale concrete matching site photos)
  const colTone=tall?'#ebe9e2':'#dfdbd2';
  for(let j=-2;j<=2;j++){
   const u=j*(w/2-1)*.5;
   P(u,1.925,-.5,.7,3.85,.7,colTone);
   P(u,.456,-.5,.727,.792,.73,'#888373');
   P(u,3.68,-d/4,1.01,.45,d/2,'#b7b09f')
  }
  B(0,1.69,sign*2.54,3.13,3.12,.13,'#34342c');
  P(0,4.477,.511,2.57,1.31,1.61,tall?'#4f606e':'#8f8b80');
  P(0,3.722,1.4,4.86,.135,2.932,'#354445');
  P(0,3.572,2.851,2.16,.909,.146,'#283831');
  P(0,5.123,.83,2.96,.123,1.64,ivory);
  // Open-sided landings and recessed central stair stack.
  const throat=tall?w*.098:2.68;
  P(0,mid+.68,.021,throat,H-1.36,.059,coreSlate);
  P(0,mid+.68,.054,throat*.876,H-1.36,.016,'#383b35');
  for(const k of [-1,1]){
   P(k*(throat/2+.111),mid+.41,.562,.234,H+.82,1.19,tall?ivory:sand);
   P(k*outer,mid+.245,.582,tall?w*.17:w*.226,H+.49,1.22,ivory);
   P(k*outer,Y+.435,.67,tall?w*.181:w*.229,.163,1.45,'#e7e4d6');
   P(k*(outer-(tall?.092:.12)*w),mid,.467,.13,H,.976,tall?coreSlate:'#b6a37e');
   // The tall cores have additional vertical stacks of bedroom openings.
   if(tall){
    P(k*w*.282,mid+.41,.427,w*.078,H+.82,.93,ivory);
    P(k*w*.089,mid+.34,.347,w*.066,H+.68,.74,ivory);
    P(k*w*.468,mid,.736,.14,H,1.49,trim)
   }
   const joinedSide=(sign===-1&&b.joinLeft)||(sign===1&&b.joinRight);
   if(!joinedSide)B(sign*(w/2+.028),mid, k*d*.3,.076,H,.119,'#b29c75')
  }
  const joinedEnd=(sign===-1&&b.joinLeft)||(sign===1&&b.joinRight);
  if(!joinedEnd){
   // Exposed end elevations get service chases & drip caps; joined party walls stay flush
   const end=sign*(w/2+.06);
   B(end,mid,0,.164,H,d*.226,ivory);
   for(const k of [-1,1]){
    B(end+sign*.126,mid,k*d*.093,.096,H,.097,'#afa794');
    B(end,mid,k*d*.402,.151,H,.196,trim)
   }
   B(end,Y+.11,0,.52,.21,d*.252,ivory);
  }
  P(0,Y+.64,.545,throat+.49,.322,1.31,sand);
  P(0,Y+.856,.566,throat+.56,.111,1.34,ivory);
  for(let f=0;f<floors;f++){
   const y=base+2.75*f;
   if(f>0){
    P(0,y+.316,.553,throat,.682,1.09,sand);
    P(0,y+.96,1.011,throat,.046,.046,dark);
    P(0,y+.786,1.011,.039,.351,.046,dark)
   }
   for(const k of [-1,1]){
    const n=Math.abs((id*37+f*193+13*k+sign*31)*43);
    const glass=n%5?'#53727b':'#637c86';
    const u=k*outer,bx=k*bay;
    // White projecting bay with a narrow aluminium window and horizontal grooves.
    P(u,y+1.429,1.206,1.54,1.393,.089,glass);
    P(u,y+2.233,1.37,1.93,.111,.546,ivory);
    if(!tall&&f===0)P(u,y+.378,1.31,w*.231,.76,.298,cream);
    else if(!tall||f%2===0)P(u,y+.561,1.199,1.59,.036,.041,'#afa994');
    fit('SM_SlidingReveal',u,y+.614,sign*(F+1.21),sign);
    if(tall){
     P(k*w*.282,y+1.376,.921,w*.05,1.34,.074,'#486c82');
     P(k*w*.089,y+1.433,.737,w*.039,1.21,.09,glass);
     if(f%2===0)P(k*w*.282,y+2.116,1.06,w*.059,.124,.385,ivory)
    }
    // True slab, shadowed glazing, returns and hand rails.
    P(bx,y+1.334,.054,opening,2.573,.12,'#70695a');
    P(bx,y+1.169,.145,opening*.84,2.115,.088,n%6?'#3c5660':'#637c86');
    P(bx,y+.086,.794,opening+.084,.17,1.58,ivory);
    P(bx,y+1.087,1.503,opening,.054,.071,'#373a37');
    for(const edge of [-1,1])P(bx+edge*opening*.487,y+1.395,.553,.133,2.74,1.14,edge===k?ivory:sand);
    fit('SM_Loggia',bx,y+.007,sign*(F+.036),sign,opening/2.51);
    if(n%9===0){
     P(bx+.3,y+.961,1.578,.657,.821,.043,n%2?'#916858':'#586f7d');
     P(bx-.32,y+.948,1.565,.52,.764,.036,'#beb8ad')
    }
    if(n%7===1)fit('PottedPalm',bx+opening*.29*sign,y+.17,sign*(F+1.07),sign,.9+(n%3)*.09,.73+(n%5)*.13);
    if((tall&&n%4===1)||(!tall&&f>0&&n%6===2)){
     fit('Condenser',u+.07,y+.385,sign*(F+1.84),sign);
     P(u+.07,y+.38,1.539,.91,.517,.528,'#bebaae');
     P(u+.07,y+.385,1.81,.717,.367,.037,'#555950')
    }
    if(!joinedEnd&&(tall||id%3!==1||k===1)){
     B(sign*(w/2+.058),y+1.52,k*d*.272,.139,1.294,1.421,'#44565e');
     B(sign*(w/2+.158),y+2.248,k*d*.272,.37,.092,1.632,ivory);
     if(n%3!==2)B(sign*(w/2+.109),y+.824,k*d*.272,.247,.081,1.514,trim)
    }
   }
  }
  for(const k of [-1,1]){
   P(k*bay,Y+.088,.801,opening+.14,.19,1.639,ivory);
   // Signature tall-tower rooftop open pergola crown visible on skyline facades
   if(tall){
    P(k*bay,Y+1.46,.72,opening+.28,.16,1.58,ivory);
    for(const m of [-1,0,1])P(k*bay+m*(opening*.44),Y+.76,1.38,.14,1.24,.18,ivory);
   }
  }
 }
 // Common terrace. These coordinates also drive walkable area and collision.
 const deck=heightOf(b);
 B(0,Y+.058,0,w,.164,d,'#ada698');
 for(const side of [-1,1]){
  B(0,deck+.493,side*(F-.071),w,.992,.163,'#ded8c3');
  B(0,deck+1.012,side*(F-.071),w+.043,.09,.25,'#f3f1e6');
  if(!((side===-1&&b.joinLeft)||(side===1&&b.joinRight))){
   B(side*(w*.5-.079),deck+.488,0,.164,.989,d,'#e1dece');
   B(side*(w*.5-.079),deck+1.02,0,.249,.093,d,'#eee7d9');
  }
 }
 for(const e of roofPlan(b).blocks){
  if(e.name==='Stairs'){
   B(e.x,deck+1.347,e.z,2.716,2.694,2.958,'#e8e6df');
   B(e.x,deck+2.906,e.z,2.961,.12,3.234,ivory);
   if(software)B(e.x,deck+1.111,e.z+1.51,1.22,2.22,.139,'#645b51');
   else fit('SM_StairHead',e.x,deck,e.z,1)
  }else{
   B(e.x,deck+.163,e.z,e.w,.324,e.d,'#6d7169');
   B(e.x,deck+1.111,e.z,e.w-.06,1.722,e.d-.056,'#d5d5cb');
   B(e.x,deck+2.018,e.z,e.w+.096,.138,e.d+.077,'#eeeae2');
   B(e.x,deck+2.157,e.z,.846,.14,.82,'#696961');
   for(const k of [-.44,.44]){
    B(e.x+k,deck+1.03,e.z-1.102,.108,2.061,.116,'#969488');
    B(e.x+k,deck+2.101,e.z-.938,.137,.147,.461,'#969488')
   }
  }
 }
}
function decode(name){
 const u=Uint8Array.from(atob(packed[name]),c=>c.charCodeAt(0)),v=new DataView(u.buffer);
 const pos=[],color=[],rough=[],c=new T.Color();
 for(let i=0;i<u.length;i+=10){
  for(let j=0;j<6;j+=2)pos.push(v.getInt16(i+j,true)/2000);
  color.push(...c.setRGB(u[i+6]/255,u[i+7]/255,u[i+8]/255,T.SRGBColorSpace).toArray());
  rough.push(u[i+9]/255)
 }
 const g=new T.BufferGeometry();
 for(const [k,a,n] of [['position',pos,3],['color',color,3],['finish',rough,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
 g.computeVertexNormals();return g
}
// A single instanced shell keeps the distant streets inhabited past the
// high-detail draw distance. It fits inside the near facade at every LOD.
function distantWings(scene){
 const mat=new T.MeshStandardMaterial({color:'#eceae2',roughness:.90});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 bayUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float count=abs(normal.x)>.9?2.:length(instanceMatrix[0].xyz)>24.?9.:6.;
   bayUV=vec2(uv.x*count,uv.y*round(length(instanceMatrix[1].xyz)/2.75));
  `);
  s.fragmentShader='varying vec2 bayUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=abs(fract(bayUV)-.5);
   float win=(1.-smoothstep(.168,.245,q.x))*(1.-smoothstep(.21,.31,q.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.084,.113,.12),win);
  `)
 };
 const shell=new T.InstancedMesh(new T.BoxGeometry(),mat,buildings.length),d=new T.Object3D();
 buildings.forEach((b,i)=>{
  d.position.set(b.x,3.85+b.floors*1.375,b.z);d.rotation.y=-b.a;
  d.scale.set(b.w-.12,2.75*b.floors-.12,b.d-.12);d.updateMatrix();shell.setMatrixAt(i,d.matrix)
 });
 shell.name='Distant wings';scene.add(shell)
}
function fixture(name){
 const parts=[];
 function add(g,x,y,z,hex,r=.65){
  g.translate(x,y,z);g.deleteAttribute('uv');
  const n=g.attributes.position.count,c=new T.Color(hex),colors=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.toArray(colors,i*3);
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  g.setAttribute('finish',new T.BufferAttribute(new Float32Array(n).fill(r),1));parts.push(g)
 }
 if(name==='Condenser'){
  add(new T.CylinderGeometry(.18,.18,.034,22).rotateX(Math.PI/2),.115,0,.007,'#282e2e');
  for(let i=1;i<=5;i++)add(new T.TorusGeometry(i*.035,.005,4,24),.115,0,.032,'#b2b5ab',.37);
  for(let i=-3;i<=3;i++)add(new T.BoxGeometry(.181,.017,.05),-.219,.04*i,.005,'#96978b');
  for(const s of [-1,1])add(new T.BoxGeometry(.054,.069,.59),s*.331,-.277,-.319,'#777669')
 }else{
  add(new T.CylinderGeometry(.198,.127,.357,14),0,.178,0,'#ad6845');
  add(new T.CylinderGeometry(.212,.212,.047,14),0,.347,0,'#c88a63');
  for(let i=0;i<12;i++){
   const t=i*2.4,dist=i%2?.174:.116;
   add(new T.SphereGeometry(1,7,5).scale(.077,.327,.037).rotateZ(i%2?-.79:-.49).rotateY(-t),
    Math.cos(t)*dist,.569+(i%2?.008:.091),Math.sin(t)*dist,['#637d34','#375738','#749148'][i%3])
  }
 }
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g
}
export function fittings(scene,items,mobile){
 distantWings(scene);
 const groups=[],dummy=new T.Object3D();
 for(const name of [...Object.keys(packed),'PottedPalm','Condenser']){
  const mat=new T.MeshStandardMaterial({vertexColors:true});
  mat.onBeforeCompile=s=>{
   s.vertexShader='attribute float finish; varying float wear;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwear=finish;');
   s.fragmentShader='varying float wear;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=wear;')
  };
  const mesh=new T.InstancedMesh(packed[name]?decode(name):fixture(name),mat,name==='SM_StairHead'?90:(mobile?150:390));
  mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.count=0;scene.add(mesh);
  groups.push([mesh,items.filter(p=>p.name===name)])
 }
 let X=-200,Z=-200;
 return ({x,z})=>{
  if((X-x)**2+(Z-z)**2<12)return;X=x;Z=z;
  for(const [mesh,batch] of groups){
   const near=[];
   for(const p of batch){p.r=(p.x-x)**2+(p.z-z)**2;if(p.r<(mobile?36:55)**2)near.push(p)}
   near.sort((a,b)=>a.r-b.r);mesh.count=0;
   for(const p of near.slice(0,mesh.instanceMatrix.count)){
    dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.angle;dummy.scale.set(p.scale,p.sy,1);
    dummy.updateMatrix();mesh.setMatrixAt(mesh.count++,dummy.matrix)
   }
   mesh.instanceMatrix.needsUpdate=true
  }
 }
}
