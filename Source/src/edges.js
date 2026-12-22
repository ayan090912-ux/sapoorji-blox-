import * as T from 'three';
import {buildings} from './layout.js';
import {atApproach,atBuilding} from './garden.js';
import {stoneFinish} from './surface.js';
// Street-scale embellishments only. No new obstacles, route points or lot boundaries.
const hash=n=>{const x=Math.sin(n*76.387+81.81)*41899.173;return x-Math.floor(x)};
function kerb(){
 const pos=[],index=[],rgb=[];
 // Haunch, bevelled arris and sloping rear face, origin at the asphalt edge.
 const section=[[0,-.14],[0,.069],[.024,.096],[.161,.096],[.184,.074],[.184,-.14]];
 for(const k of [-.5,.5])for(const [z,y] of section){
  pos.push(k,y,z);const v=y<0?.29:y<.07?.72:1;rgb.push(v,v,v)
 }
 for(let j=0;j<5;j++)index.push(j,j+1,j+6,j+1,j+7,j+6);
 for(const i of [0,6])for(let j=1;j<5;j++)index.push(i,i+j,i+j+1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.setIndex(index);g.computeVertexNormals();return g
}
function clump(){
 const pos=[],rgb=[];
 for(let i=0;i<39;i++){
  const a=i*2.4,x=Math.sin(a)*hash(i)*.47,z=Math.cos(a)*hash(i*2)*.4;
  const h=.25+.67*hash(i*3),c=Math.cos(a)*.013,s=Math.sin(a)*.013;
  pos.push(x-c,0,z-s,x+3*s,h,z+5*c,x+c,0,z+s);
  const v=hash(i+52)*.58+.69;
  rgb.push(.37,.29,.23,v,v,.78*v,.45,.47,.42)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g
}
export function streetEdges(scene,lanes,borders,trees,lights,mobile){
 function pool(name,geometry,mat,count){
  const m=new T.InstancedMesh(geometry,mat,count);m.name=name;m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m
 }
 const mat=new T.MeshStandardMaterial({roughness:.89,vertexColors:true,side:T.DoubleSide});
 stoneFinish(mat);
 const edge=pool('Kerbstones',kerb(),mat,mobile?380:820);
 const cover=pool('Grass tufts',clump(),new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),mobile?230:475);
 const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.02,.14,-.5,0,.02,0,.5,0,0,-.02,.15,.5],3));
 shape.setIndex([0,1,2,1,3,2,3,4,2,4,0,2]);shape.computeVertexNormals();
 const litter=pool('Dry leaves',shape,new T.MeshLambertMaterial({side:T.DoubleSide}),mobile?315:850);
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.7,color:'#21190f',polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 shade.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 contact;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncontact=uv-.5;');
  s.fragmentShader='varying vec2 contact;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.04,.5,length(contact));')
 };
 const ao=pool('Ground contact',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shade,mobile?750:1700);
 const lines=[];
 for(const [start,end,z,half,y] of lanes){
  const n=Math.ceil((end-start)/.91),step=(end-start)/n;
  const entries=z===494?buildings.filter(b=>b.z===468||b.z===520):[];
  for(const k of [-1,1])for(let j=0;j<n;j++){
   const x=start+step*(j+.5),Z=z+half*k;
   if((z===494&&k===1||z===548&&k===-1)&&[426,865].some(t=>Math.abs(x-t)<3.25))continue;
   if(z===494&&Math.abs(x-709)<3.7)continue;
   if(z!==494&&atBuilding(x,Z,.13))continue;
   const crossing=entries.length?entries.some(b=>Math.sign(b.z-z)===k&&Math.abs(b.x-x)<2.33):atApproach(x,Z,.16);
   lines.push({x,z:Z,k,y,step,crossing})
  }
 }
 const dummy=new T.Object3D(),col=new T.Color();
 function add(m,x,y,z,w,h,d,a,c){
  if(m.count>=m.instanceMatrix.count)return;
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,0);dummy.updateMatrix();
  m.setMatrixAt(m.count,dummy.matrix);
  if(c)m.setColorAt(m.count,col.set(c));m.count++
 }
 function contact(x,z,w,d,y){add(ao,x,y,z,w,1,d,0)}
 const groups=[edge,litter,cover,ao],kerbAlt=['#dedad0','#3a3f42','#d4cfc3','#454a4d'];
 let X=Infinity,Z=Infinity;
 return ({x,z})=>{
  if((x-X)**2+(z-Z)**2<6.25)return;
  X=x;Z=z;for(const m of groups)m.count=0;
  const dist=q=>(q.x-x)**2+(q.z-z)**2;
  const near=(list,R)=>list.filter(p=>dist(p)<R*R).sort((a,b)=>dist(a)-dist(b));
  for(const p of near(lines,mobile?34:58)){
   const {x,z,y,k,step,crossing}=p,t=x*2.78+z;
   const age=hash(t);
   // Crisp alternating township kerb blocks (off-white / charcoal) for authentic street edges
   const kCol=kerbAlt[(Math.abs(Math.round(x/step))+Math.floor(age*2))%4];
   add(edge,x,y-.002,z,step-.012,crossing?.18:.98+.04*age,1.08,k===1?0:Math.PI,kCol);
   if(crossing||dist(p)>(mobile?17:29)**2)continue;
   const floor=Math.abs(z-494)<4?.071:-.013;
   if(age<.63)add(cover,x,floor,z+k*(.6+age*.19),.59,.059+age*.093,.28,t,'#7b853e');
   for(let j=0;j<Math.floor(hash(t*2)*6);j++){
    const r=hash(j+t*4),a=hash(t+j+4);
    const size=.063+.096*a;
    add(litter,x+(r-.5)*step,y+.006,z-k*(.014+.86*r*r*r),size,size*.62,size*.49,a*6.28,r<.28?'#96774b':a<.35?'#a69a54':'#6e5438')
   }
  }
  for(const p of near(trees,mobile?28:49)){
   const h=Math.abs(p.z-494)<11?.073:Math.abs(p.z-420)<4?.09:.001;
   contact(p.x,p.z,3.31*p.s,2.53*p.s,h);contact(p.x,p.z,.99*p.s,.93*p.s,h+.001)
  }
  for(const p of near(lights,mobile?20:45))if(p.kind==='road'){
   const h=Math.abs(p.z-494)<11?.073:.042;
   contact(p.x,p.z,1.38,1.34,h)
  }
  for(const b of near(borders,mobile?26:54)){
   const h=Math.abs(b.z-494)<11?.073:Math.abs(b.z-342)<5.3?.23:Math.abs(b.z-420)<4?.09:.002;
   contact(b.x,b.z,b.w*1.86,b.russet?1.39:2.04,h);
   if(dist(b)<(mobile?14:21)**2){
    const v=hash(b.x+b.z);
    add(cover,b.x,h,b.z+Math.cos(v*12)*.45,1.27,.14+v*.176,.61,v*.45,'#617334')
   }
  }
  for(const b of near(buildings,34)){
   const c=Math.cos(b.a),s=Math.sin(b.a);
   for(let k of [-1,1])for(let j=-2;j<=2;j++){
    const u=j*(b.w/2-1)*.5,v=k*(b.d/2-.5);
    contact(b.x+c*u-s*v,b.z+s*u+c*v,2.32,2.37,.184)
   }
  }
  for(const m of groups){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
