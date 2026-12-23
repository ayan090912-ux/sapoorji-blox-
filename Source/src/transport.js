import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import parts from './coupe.json' with {type:'json'};
import {finish} from './finishes.js';
import {isCycleKind} from './vehicles.js';

// Exterior of CarConcept, converted into packed vertex and index buffers.
let decoded;
function coupeParts(){
 if(decoded)return decoded;
 decoded=parts.map(([slot,wheel,n,str])=>{
  const bin=Uint8Array.from(atob(str),s=>s.charCodeAt(0)).buffer;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(bin,0,n*3),i=>i*.0001),3));
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bin,6*n,n*3),3,true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bin,n*9+n%2),1));
  g.computeBoundingBox();return {g,slot,wheel}
 });
 return decoded
}
const env=()=>finish('lighting');
export function coupe(scene,paint,base){
 const root=new T.Group(),wheels=[],paints=new Map();
 const colors=['#22252b','#243645','#45474e','#30323a','#42423e','#24262c','#292931','#302d2e','#252733','#e2dbcc','#1a1c21',paint,'#fc9b43','#b91324','#f6f3ed','#989fa1','#e64921','#82898c','#202124','#161617','#34373d','#c7caca'];
 const get=id=>{
  if(paints.has(id))return paints.get(id);
  const gloss=id===11||id===10,glass=id===1,mat=new T.MeshPhysicalMaterial({
   color:colors[id]||'#272930',roughness:glass?.085:gloss?.245:id===21?.28:.53,
   metalness:glass?.64:gloss?.52:[15,17,20,21].includes(id)?.76:.095,
   clearcoat:gloss?.98:0,clearcoatRoughness:.092,envMap:env(),envMapIntensity:1.25,side:T.DoubleSide
  });
  if([12,13,14].includes(id)){mat.emissive.copy(mat.color);mat.emissiveIntensity=.24}
  paints.set(id,mat);return mat
 };
 for(const side of [-1,1])for(const z of [-1.314,1.485]){
  const hub=new T.Group(),rim=new T.Group();hub.add(rim);hub.position.set(side*.977,.384,z);rim.scale.x=side;
  root.add(hub);wheels.push({rim,hub,z})
 }
 for(const {g,slot,wheel} of coupeParts()){
  for(const parent of wheel?wheels.map(w=>w.rim):[root]){
   const m=new T.Mesh(g,get(slot));m.receiveShadow=true;m.castShadow=true;parent.add(m)
  }
 }
 const detail=(id,x,y,z,w,h,d,angle=0)=>{
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,.012),get(id));
  m.position.set(x,y,z);m.rotation.y=angle;root.add(m)
 };
 detail(10,0,.553,-1.946,1.37,.173,.076);
 detail(13,0,.59,-1.992,1.255,.022,.015);
 detail(21,0,.383,-1.941,.452,.115,.025);
 detail(10,0,.377,-1.96,.306,.023,.013);
 for(const s of [-1,1]){
  detail(13,.487*s,.543,-1.993,.346,.034,.018);
  detail(10,.798*s,.546,-1.91,.31,.144,.066,s*.41);
  detail(13,.798*s,.59,-1.951,.31,.022,.03,s*.41);
  detail(15,s*.627,.269,-1.819,.23,.09,.29);
  detail(0,s*.627,.269,-1.971,.2,.068,.02)
 }
 base.position.y=.021;root.add(base);root.scale.set(.91,.99,1);
 root.userData.roll=d=>{for(const w of wheels)w.rim.rotation.x=d/.384};
 root.userData.control=(turn=0,brake=false)=>{
  for(const w of wheels)if(w.z>0)w.hub.rotation.y=-turn*.44;
  if(paints.has(13))get(13).emissiveIntensity=brake?4:.62;
  get(14).emissiveIntensity=.26+2.5*(scene.userData.lightLevel||0)
 };
 scene.add(root);return root
}

// Tubular frames and sprung forks share static buffers. Tyres, spokes and hubs
// rotate together about the axle instead of spinning the brake calliper.
const bikes=new Map();
export function twoWheeler(scene,kind,paint){
 const bike=new T.Group(),cycle=isCycleKind(kind),scoot=kind==='scooter',sport=kind==='sportbike';
 const r=cycle?.353:scoot?.252:.329,h=cycle?.55:scoot?.61:.714;
 const dark='#1b1d20',rim='#b2b3b4',chrome='#d9d4ce',leather='#332e29',red='#b91329',gold='#b58e4a';
 const tyre=cycle?(kind==='mtb'?.032:.022):scoot?.058:.074;
 const key=kind+paint;
 if(!bikes.has(key)){
  let group=[];
  const put=(g,c,x,y,z)=>{
   g.translate(x,y,z);g.deleteAttribute('uv');
   const rgb=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);
   for(let j=0;j<a.length;j+=3)rgb.toArray(a,j);
   g.setAttribute('color',new T.BufferAttribute(a,3));group.push(g.index?g.toNonIndexed():g)
  };
  const pack=()=>{
   const g=mergeGeometries(group);group.forEach(o=>o.dispose());group=[];return g
  };
  const rod=(x,y,z,X,Y,Z,R,c,n=8)=>{
   const d=new T.Vector3(X-x,Y-y,Z-z);
   const g=new T.CylinderGeometry(R,R,d.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
   put(g,c,(x+X)/2,(y+Y)/2,(z+Z)/2)
  };
  const box=(x,y,z,w,H,d,c,a=0)=>put(new RoundedBoxGeometry(w,H,d,2,.34*Math.min(w,H,d)).rotateX(a),c,x,y,z);
  const ring=(x,y,z,R,w,c)=>put(new T.TorusGeometry(R,w,8,44).rotateY(Math.PI/2),c,x,y,z);
  ring(0,0,0,r-tyre,tyre,dark);
  ring(0,0,0,r-tyre*1.99,cycle?.012:.027,rim);
  ring(0,0,0,r-tyre*1.43,.0025,leather);
  const spokes=cycle?30:7;
  for(let i=0;i<spokes;i++){
   const a=i*Math.PI*2/spokes,u=Math.sin(a),v=Math.cos(a);
   rod(i%2?.031:-.031,.038*u,.038*v,0,(r-tyre*2)*u,(r-tyre*2)*v,cycle?.0023:.019,cycle?chrome:dark,6);
   if(!cycle)rod(.03,.067*u,.067*v,.028,(r-tyre*2)*Math.sin(a+.36),(r-tyre*2)*Math.cos(a+.36),.012,rim)
  }
  rod(-.083,0,0,.083,0,0,cycle?.023:.055,dark,14);
  ring(-.058,0,0,cycle?.074:.121,.009,chrome);
  if(!cycle)rod(-.063,0,0,-.059,0,0,.114,rim,32);
  const wheel=pack();
  for(const s of [-1,1]){
   rod(.07*s,r,h,.07*s,.99,.343,cycle?.015:.032,sport?gold:chrome);
   rod(.07*s,r,h,.07*s,.59,h-.09,cycle?.019:.039,dark);
   rod(s*.075,r,-h,s*.075,.313,0,cycle?.014:.036,paint);
   rod(s*.075,r,-h,0,.75,-.19,cycle?.011:.027,paint);
   rod(0,1.031,.328,s*.306,1.047,.274,.014,rim);
   rod(s*.209,1.047,.293,s*.327,1.047,.266,.02,dark);
   rod(s*.195,1.049,.308,s*.288,1.046,.338,.006,chrome);
   if(!cycle){
    rod(.202*s,1.04,.32,.327*s,1.21,.39,.011,chrome);
    box(.327*s,1.209,.4,.152,.079,.055,dark);
    box(.327*s,1.209,.369,.127,.059,.008,rim);
    box(.19*s,.82,-.674,.062,.044,.067,'#e0902d')
   }
  }
  let crank;
  if(cycle){
   rod(0,.29,0,0,.764,-.184,.025,paint);
   rod(0,.29,0,0,.829,.399,.028,paint);
   rod(0,.764,-.184,0,.88,.38,.022,paint);
   rod(0,.78,.393,0,1.03,.33,.027,paint);
   rod(0,.72,-.173,0,.89,-.215,.018,chrome);
   box(0,.908,-.216,.164,.057,.24,leather);
   box(0,.896,-.104,.082,.048,.134,dark);
   ring(.079,.29,0,.098,.011,rim);
   ring(.079,r,-h,.051,.011,rim);
   for(const s of [-1,1]){
    rod(.079,.29+s*.095,0,.079,r+s*.05,-h,.006,dark);
   }
   const frame=group;group=[];
   for(const s of [-1,1]){
    rod(.09*s,0,0,.09*s,s*.136,0,.012,rim);
    box(.127*s,s*.136,0,.108,.021,.071,dark)
   }
   crank=pack();group=frame;
   if(kind==='delivery_cycle'){
    box(0,.838,-.568,.49,.273,.39,'#95613b');
    for(let i=0;i<4;i++)box(0,.735+i*.065,-.568,.494,.008,.398,leather)
   }
   box(0,.78,-.264,.055,.039,.033,red)
  }else{
   rod(-.269,.35,-.052,.269,.35,-.052,.023,dark);
   box(0,.781,-.282,.374,.134,.74,leather,.12);
   box(0,.741,-.505,.391,.165,.485,paint,.22);
   box(0,.78,-.746,.218,.051,.038,red);
   box(0,.56,-.742,.213,.113,.016,'#dedcc9',.25);
   box(0,.414,-.094,.375,.333,.43,dark);
   box(.208,.297,-.471,.139,.127,.69,chrome,.19);
   box(.209,.355,-.804,.092,.083,.028,dark);
   if(!scoot){
    put(new T.SphereGeometry(1,28,18).scale(.225,.174,.329).rotateX(-.17),paint,0,.838,.13);
    for(let i=0;i<7;i++)box(0,.426+i*.027,.084,.407,.014,.267,rim);
    box(0,.297,.151,.359,.193,.458,paint);
    for(let i=-1;i<=1;i++)rod(i*.071,.518,.257,i*.071,.289,.349,.021,chrome)
   }else{
    box(0,.321,.144,.39,.068,.443,paint);
    box(0,.652,.396,.415,.692,.197,paint,-.19)
   }
   for(const z of [h,-h])put(new T.TorusGeometry(r+.042,.057,8,22,1.87).rotateZ(.65).rotateY(Math.PI*.5),paint,0,r,z);
   box(0,.91,.47,sport?.49:.317,.26,.266,paint,-.36);
   box(0,.932,.602,.236,.112,.071,'#fff2bd',-.29);
   if(sport)box(0,1.083,.441,.315,.219,.063,'#334456',-.56)
  }
  bikes.set(key,{wheel,crank,body:pack()})
 }
 const {wheel,body,crank}=bikes.get(key),nodes=[];
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.33,envMap:env(),envMapIntensity:.64});
 const frame=new T.Mesh(body,m);frame.castShadow=frame.receiveShadow=true;bike.add(frame);
 for(const s of [-1,1]){
  const w=new T.Mesh(wheel,m);w.position.set(0,r,h*s);w.castShadow=true;bike.add(w);nodes.push(w)
 }
 const pedals=crank&&new T.Mesh(crank,m);
 if(pedals){pedals.position.y=.29;bike.add(pedals)}
 bike.userData.roll=distance=>{
  for(const n of nodes)n.rotation.x=distance/r;
  if(pedals)pedals.rotation.x=distance/.84;
 };
 scene.add(bike);return bike
}
