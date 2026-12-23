import {playGardens} from './playGardens.js';
import {parkCars} from './motor.js';
import {turf} from './turf.js';
import {streetEdges} from './edges.js';
import {canopy} from './canopy.js';
import {elevations,fittings} from './township.js';
import {streetDetails} from './verge.js';
import {crossStreets} from './streetscape.js';
import {porches} from './porches.js';
import {foliage} from './botany.js';
import {entrances} from './signs.js';
import {avenue} from './avenue.js';
import {bricks,pavement} from './pond.js';
import {grounds,kiosks} from './parks.js';
import {buildMarketComplex} from './market.js';
import {buildArenaExterior} from './arena.js';
import {buildClubsExterior} from './clubs.js';
import {surface} from './surface.js';
import * as THREE from 'three';
import { buildings, landmarks, bounds, roads, minor, footways, lake, outline, boulevard, crossings, junctions } from './layout.js';
import {landscape,atBuilding,atApproach,isWater} from './garden.js';
import {lamps} from './lights.js';
const rng=(seed)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
export function createWorld(scene,software=false,coarse=false){
  const parked=[],crowns=[],batches=new Map(), dummy=new THREE.Object3D(), obstacles=[], points=[];
  const geometries={
    box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,18),cone:new THREE.ConeGeometry(.5,1,10),ball:new THREE.IcosahedronGeometry(.5,software||coarse?0:1),round:new THREE.SphereGeometry(.5,16,12),pole:new THREE.CylinderGeometry(.5,.5,1,8),roof:new THREE.CylinderGeometry(.5,.5,1,4)
  };
  function part(shape,x,y,z,w,h,d,color,ry=0,rx=0,rz=0,rough=1){
    // Separate GPU batches by neighbourhood so distant wings and lights can
    // be frustum culled together. CPU fallback reads single-colour batches.
    const glazing=['#637c86','#3c5660','#53727b','#44565e','#486c82','#4a5e63'].includes(color);
    const tinted=!software&&!['#ffe5a2','#637c86','#86ac60','#398e9c','#637485','#919a97','#747e7e','#537845','#aba596','#bdbeb9','#d6bc93','#d3bf9c','#c7b393'].includes(color);
    const cell=Math.max(w,d)>110?'long':Math.floor(x/76)+','+Math.floor(z/76);
    const key=shape+'|'+(tinted?cell:!software&&color==='#637c86'?color+Math.floor(x/160)+','+Math.floor(z/160):color)+'|'+rough+'|'+glazing;
    if(!batches.has(key))batches.set(key,{geo:geometries[shape],color:tinted?'#ffffff':color,rough,glazing,matrices:[],tints:[]});
    if(tinted)batches.get(key).tints.push(color);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();const matrix=dummy.matrix.clone();batches.get(key).matrices.push(matrix);
    if(shape==='ball'&&y>.36&&y<24&&w>.94&&w<13&&d>.7&&!software)crowns.push({m:matrix,col:color});
  }
  const box=(x,y,z,w,h,d,c,ry=0)=>part('box',x,y,z,w,h,d,c,ry);
  const cyl=(x,y,z,w,h,d,c,ry=0,rx=0)=>part('cyl',x,y,z,w,h,d,c,ry,rx);
  const ball=(x,y,z,w,h,d,c)=>part('ball',x,y,z,w,h,d,c);
  const block=(x,z,w,d)=>obstacles.push({x,z,w,d});
  const rand=rng(128);
  const lighting=lamps(scene,{box,cyl,part,ball,block},software,coarse);
  const shadow=(x,z,w,d)=>{
   if(software)part('pole',x,.009,z,w,.018,d,'#638d51');
   else part('box',x,.006,z,w*1.24,.004,d*1.24,'#537845')
  };
  const parking=[],trunks=[],broadleaf=[],details=[];
  scene.userData.trunks=trunks;
  function segment(a,b,width,y,color,h=.04){
    const dx=b[0]-a[0],dz=b[1]-a[1];box((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz)+.45,h,width,color,-Math.atan2(dz,dx))
  }
  function line(path,w,y,c){path.slice(1).forEach((b,i)=>segment(path[i],b,w,y,c))}
  box(680,-.24,540,1900,.45,1550,'#86ac60');
  for(const r of roads){line(r,r===boulevard?51:12,.016,'#e4d8b9');line(r,r===boulevard?39:8,.042,'#637485')}
  let start=90;
  for(const x of crossings){
   if(x-6>start)box((start+x-6)/2,.069,420,x-6-start,.04,8,'#83a74e');
   start=x+6;
  }
  const clearJunction=(x,r)=>!junctions.some(k=>Math.abs(x-k)<r);
  for(let x=104;x<1310;x+=13){
   if(clearJunction(x,8))tree(x,420,1.08+.33*Math.sin(x));
   if(clearJunction(x,7))for(const z of [408,432])box(x,.08,z,6,.02,.26,'#fff6cd')
  }
  for(const r of footways)if(r!==footways[2]&&r!==footways[1]&&r!==footways[6])line(r,6,.08,'#d6bc93');
  line(footways[1].slice(0,2),5,.08,'#d6bc93');
  line(footways[1].slice(-3),5,.08,'#d6bc93');
  line(footways[2].slice(2),6,.08,'#d6bc93');
  for(const [l,r] of [[249,685],[735,1098]]){
    box((l+r)/2,.043,494,r-l,.055,22,'#86ac60');box((l+r)/2,.08,494,r-l,.05,5,'#ffdc9a');
    for(let x=l+4;x<r;x+=12)for(let z of [486,502]){
      const offset=[2.86*Math.sin(x*7.311+z*2.23),0,4.6,-4.6].find(d=>!atApproach(x+d,z,1.25)&&!trunks.some(t=>Math.hypot(x+d-t.x,z-t.z)<6));
      if(offset!==undefined&&Math.abs(x+offset-426)>3.2&&Math.abs(x+offset-865)>3.2)tree(x+offset,z+(z<494?-1:1)*(.78*Math.sin(x*2.98+z)),1.29+.35*Math.sin(x*.58+z))
    }
  }
  const courtHedges=[],courtEdges=[];
  // Shaded drives in the low-rise courts. Open the approach to each lobby.
  for(const z of [299.5,324.5,347,369.5,184.5,229.5,275]){
   const left=z>304?198:211,right=384,L=right-left;
   courtEdges.push([left,right,z,2.225,.125]);
   for(const side of [-1,1])for(let x=left+4;x<right;x+=1.32){
    const Z=z+side*3.18;
    if(Math.abs(x-280)<6||Math.abs(x-284)<6||atApproach(x,Z,.09)||atBuilding(x,Z,.41))continue;
    courtHedges.push({x,z:Z,y:.65,w:1.51});
    if(!software)continue;
    box(x,.37,Z,1.35,.64,.798,'#536131');
    ball(x,.648,Z,1.616,.39,1.057,Math.cos(x)>.33?'#6a792d':'#72843c')
   }
   for(let x=left+5;x<right;x+=17){
    const Z=z+(Math.sin(x)<0?-1:1)*(3.45+.46*Math.sin(x*1.3+z*.34));
    if(Math.abs(x-282)>8&&!atApproach(x,Z,.24))tree(x,Z,1.12+.22*Math.sin(x*.76+z))
   }
  }
  for(const [x,z] of lake){cyl(x,.105,z,54,.09,24,'#398e9c');obstacles.push({x,z,w:52,d:22,ellipse:true,water:true})}
  cyl(711,.17,596,20,.18,15,'#88b45b');
  const borders=[];const tools={parked,courtEdges,borders,software,box,ball,cyl,part,bench,points,install:lighting.install,tree,shadow,rand,block,trunks,lighting};
  crossStreets(tools);
  bricks(scene,software);
  landscape(tools);
  kiosks(tools);
  buildMarketComplex(scene,tools);
  buildArenaExterior(scene,tools);
  buildClubsExterior(scene,tools);
  playGardens(scene,tools);
  const pockets=grounds(tools);
  const signs=entrances();
  avenue(tools,signs);
  // Continuous planting on both outer verges and staggered colour on the median.

  for(let x=119;x<1318;x+=8.6){
   if(junctions.some(k=>Math.abs(x-k)<7.5))continue;
   for(let z of [393.9,446.35]){
    if(atBuilding(x,z,1.28)||lighting.occupied(x,z)||trunks.some(q=>Math.hypot(x-q.x,z-q.z)<4.3))continue;
    tree(x,z,1.23+rand()*.88,rand()<.2);
    for(let j=-2;j<=2;j++){
     const v=z<420?z+.69:z-.69;
     if(!software){borders.push({x:x+1.31*j,z:v,y:.86,w:1.67},{x:x+1.31*j,z:z<420?v+.86:v-.86,w:1.54,y:.54,russet:true});continue}
     ball(x+1.31*j,.5,v,1.89,1.1,1.54,j%2?'#73953c':'#5e852e');
     ball(x+1.31*j,.32,z<420?v+.86:v-.86,1.76,.79,.92,'#913e35');
     if(j%2)ball(x+1.31*j,.98,v,.76,.35,.74,'#ffb640')
    }
   }
  }
  for(let x=113;x<1318;x+=8){
   if(junctions.some(k=>Math.abs(x-k)<8.5))continue;
   for(let z of [417.2,422.8]){
    if(!software){for(let j=-3.3;j<4;j+=1.33)borders.push({x:x+j,z,y:.91,w:1.64,russet:Math.sin(x)>0});continue}
    box(x,.37,z,7.97,.53,1.34,'#628439');
    for(let j of [-2.7,0,2.7])ball(x+j,.76,z,3.61,.83,1.54,j?'#90a738':'#993d41')
   }
  }
  for(const x of [193,378,698,1095,1213,1312]){
    for(let i=-6;i<=6;i++)for(let z of [408,432])box(x,.087,z+i*1.17,5.6,.015,.54,'#f5eed8')
  }
  for(let x=120;x<=1315;x+=23){
   for(let z of [400,440]){
    // Alternating painted township kerb blocks along the main boulevard
    const swZ=z===400?397.4:442.6;
    for(let k=-2;k<=2;k++){
     const u=x+k*4.58;
     if(!clearJunction(u,6.35))continue;
     box(u,.112,z,4.54,.17,.40,k%2===0?'#e6e1d5':'#34393d');
     box(u,.072,swZ,4.58,.09,4.7,'#cec6b6');
     for(const offset of [-1.14,1.14])box(u+offset,.12,swZ,.06,.01,4.6,'#9e9688');
    }
   }
   for(let z of [405,435])box(x,.08,z,4,.017,.18,'#e9e4cc');
   for(let z of [401,439]){
      box(x,.085,z,.83,.022,1.43,'#465551');
      for(let j=-2;j<=2;j++)box(x,.102,z+.25*j,.72,.019,.075,'#86908a')
   }
  }
  // Pedestrian safety bollards flanking boulevard crossings & C-Gate Market approach
  for(const x of [193,378,698,1095,1213,1312]){
   for(const z of [399.2,440.8]){
    cyl(x-3.4,.42,z,.20,.78,.20,'#2e3538');cyl(x-3.4,.70,z,.22,.09,.22,'#f2c55c');
    cyl(x+3.4,.42,z,.20,.78,.20,'#2e3538');cyl(x+3.4,.70,z,.22,.09,.22,'#f2c55c');
   }
  }
  for(let i=0;i<55;i++){let x=565+rand()*267;if(Math.abs(x-711)>13&&isWater(x,598))box(x,.159,596+rand()*4,1+rand()*3,.02,.22,'#b4eee8')}
  const onMinor=(x,z,m=3.2)=>minor.some(path=>path.slice(1).some((b,i)=>{const a=path[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));return Math.hypot(x-(a[0]+t*dx),z-(a[1]+t*dz))<m;}));
  for(let x=257;x<1090;x+=14)if(Math.abs(x-710)>22&&!onMinor(x,553.3))tree(x,553.3,1.1+rand()*.55);
  for(let i=0;i<outline.length;i++){let a=outline[i],b=outline[(i+1)%outline.length];for(let j=0;j<1;j+=13/Math.hypot(a[0]-b[0],a[1]-b[1]))tree(a[0]+j*(b[0]-a[0]),a[1]+j*(b[1]-a[1]),1.7)}
  for(const b of buildings){
    const {x,z,w,d,a,t,floors}=b,H=floors*2.75,c=Math.cos(a),s=Math.sin(a),id=buildings.indexOf(b),trim=t===0?['#efd297','#e0b978','#e7c289','#f2d399'][id%4]:['#c78e69','#b6ad8c','#d2ac70','#b86e4a','#bfaa84','#8c9c8c'][(b.cluster?.charCodeAt(0)||id)%6];
    const add=(dx,y,dz,W,h,D,col)=>{
      // Stilt clear height accommodates the animated character under the slab.
      if(y===1.5&&h===3){y=1.925;h=3.85}else if(y>=3)y+=.85;
      box(x+c*dx-s*dz,y,z+s*dx+c*dz,W,h,D,col,-a);
    };
    // Rotate slabs, construction joints and painted bays in the footprint's
    // local space, even on the curved rows. Cap the grass under all stilts.
    add(0,.102,0,w+.44,.12,d+3.5,'#bdbeb9');
    add(0,.165,0,w,.008,d,'#919a97');
    add(0,.17,0,w-.1,.007,d-2.8,'#747e7e');
    parking.push({x,z,a,w:w+.44,d:d+3.5});
    for(const side of [-1,1]){
      add(0,.172,side*(d/2+.11),w,.012,.083,'#737d7d');
      for(let i=-2;i<=2;i++)add(i*w*.18,.177,side*(d/2-1.8),.114,.012,4.6,'#f4f1e2');
    }
    elevations(b,id,box,software,details);
    obstacles.push({...b,tower:true})
  }
  for(let i=0;i<10;i++)box(710,.061,193+i*10,66,.07,10,i%2?'#48a161':'#52af6d');
  for(let z of [190,238,286])box(710,.12,z,63,.04,.32,'#fffdef');
  for(let x of [679,741])box(x,.12,238,.33,.04,96,'#fffdef');
  for(let z of [190,286]){for(let x of [705,715])box(x,1.6,z,.25,3.2,.25,'#fffdef');box(710,3.2,z,10,.25,.25,'#fffdef')}
  for(let i=0;i<5;i++)cyl(1000,.15+i*.13,819,32-i*5,.2,30-i*5,i%2?'#dfa373':'#fff2cd');
  for(let i=0;i<2;i++)box(1124+i*34,.08,854,29,.15,35,i?'#70c3cb':'#e5a168');
  for(let x=280;x<1140;x+=65)if(clearJunction(x,7))car(x,398,['#ee8553','#59b1bf','#ffffeb'][Math.floor(rand()*3)]);

  for(const l of landmarks)if(!['ride','street','game'].includes(l.kind))points.push({...l,type:l.kind==='shop'?'shop':'place',description:l.kind==='smoking'?'Designated outdoor seating by the market. Gardens are smoke-free.':'Open Friends to invite someone here, or choose another destination on the map.'});
  const materials=new Map(),tint=new THREE.Color();
  for(const b of batches.values()){
    const key=b.color+'|'+b.geo.type+'|'+b.rough+'|'+b.glazing;
    if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color:b.color,roughness:b.rough,metalness:0,flatShading:false}));
    const mat=materials.get(key);
    if(b.color==='#537845'){mat.transparent=true;mat.depthWrite=false}
    mat.userData.glazing=b.glazing;
    if(!software&&!mat.userData.configured)surface(mat,b.color,b.geo===geometries.ball,scene);
    const m=new THREE.InstancedMesh(b.geo,mat,b.matrices.length);b.matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));
    b.tints.forEach((hex,i)=>m.setColorAt(i,tint.set(hex)));
    m.instanceMatrix.needsUpdate=true;if(software)m.userData.instances=b.matrices;
    if(!software){m.computeBoundingSphere();m.userData.cell=m.boundingSphere.radius<148;}
    m.receiveShadow=true;m.castShadow=b.geo===geometries.box||b.geo===geometries.ball||b.geo===geometries.cyl;scene.add(m);
  }
  if(!software)parkCars(scene,parked);
  const grass=software?()=>{}:turf(scene,batches,coarse);
  const lights=lighting.finish();
  if(software)scene.userData.streetFurniture=[...lights.fixtures,...points.filter(q=>q.type==='bench').map(q=>({x:q.x,z:q.z,h:.68,seat:true}))];
  const facades=software?()=>{}:fittings(scene,details,coarse);
  const greenery=software?()=>{}:canopy(scene,broadleaf,coarse,borders.concat(courtHedges));
  const plants=software?()=>{}:foliage(scene,crowns,coarse);
  const entries=software?()=>{}:porches(scene,coarse);
  const street=software?()=>{}:streetDetails(scene,broadleaf,lights.fixtures,coarse);
  const edges=software?()=>{}:streetEdges(scene,courtEdges,borders.concat(courtHedges),broadleaf,lights.fixtures,coarse);
  const leaves=p=>{grass(p);edges(p);plants(p);entries(p);street(p);facades(p);greenery(p)};
  const _hide=new THREE.Matrix4().makeScale(0,0,0);
  function claimParked(item){
   if(!item||item.claimed)return false;
   item.claimed=true;
   if(item.obs)item.obs.skip=true;
   if(item.mesh&&item.slot!==undefined){item.mesh.setMatrixAt(item.slot,_hide);item.mesh.instanceMatrix.needsUpdate=true;}
   if(item.shadowMesh&&item.slot!==undefined){item.shadowMesh.setMatrixAt(item.slot,_hide);item.shadowMesh.instanceMatrix.needsUpdate=true;}
   return true;
  }
  return {software,obstacles,points,parking,pockets,trunks,parked,claimParked,signs,lighting:lights,leaves};
  function tree(x,z,s=1,flower=false){
    if(atApproach(x,z,.38)||atBuilding(x,z,.45)||pavement(x,z)||(isWater(x,z)&&Math.abs(x-711)>9))return;
    const garden=(x>532&&x<862&&z>537&&z<637)||Math.abs(z-342)<14||flower;
    const tone=rand(),kind=flower?4:Math.floor(tone*4),leaves=['#35644a','#50743b','#527444','#597f44','#427548'][kind];
    const tr=Math.max(.24,.20*s);
    trunks.push({x,z,kind,s});
    obstacles.push({x,z,w:tr*2,d:tr*2,r:tr,tree:true});
    if(!software){
      broadleaf.push({x,z,s,tone,kind});

      shadow(x,z,4.8*s,4.3*s);
      // Keep landscape placement independent from graphics settings.
      if(garden&&kind!==0&&kind!==3)for(let j=0;j<6;j++)rand();
      return
    }
    const h=(kind===0?4.05:kind===1?2.45:kind===3?3.76:3.12)*s;
    part('pole',x,h/2,z,.33*s,h,.33*s,'#785a41');
    shadow(x,z,4.55*s,4*s);
    if(kind===0){
     for(let j=0;j<4;j++)ball(x+Math.sin(j)*s*.13,h+(.53+j*.77)*s,z,(2.4-j*.38)*s,2.95*s,(2.51-j*.43)*s,j%2?leaves:'#528154');
     return
    }
    if(kind===3){
     for(let i=0;i<9;i++){
       const a=i*2.4+tone,L=s*(1.15+i%3*.32);
       part('ball',x+Math.cos(a)*L*.79,h+(i%3*.4-.34)*s,z+Math.sin(a)*L*.79,L*2.5,.44*s,.93*s,i%2?'#51823b':'#386940',-a,0,i%3*.24-.44)
     }
     return
    }
    if(!garden){
     ball(x,h+.46*s,z,4.16*s,2.89*s,3.8*s,leaves);
     for(let j=0;j<4;j++){
      const a=tone*6+j*2.37;
      ball(x+1.35*s*Math.cos(a),h+s*(j%3)*.52,z+1.35*s*Math.sin(a),2.7*s,2.25*s,2.64*s,j%2?leaves:'#799843')
     }
     return
    }
    const petals=tone<.4?['#f6bb38','#f8cf5e']:tone<.68?['#e07689','#e699a0']:['#e65b36','#f28b4e'];
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+tone,L=s*(.84+rand()*.39),dx=L*Math.cos(a),dz=L*Math.sin(a);
      part('pole',x+dx*.64,h-.6*s,z+dz*.64,.17*s,1.85*s,.17*s,'#795439',-a,0,-.84);
      const y=h+(.28+rand()*.69)*s;
      ball(x+dx*1.39,y,z+dz*1.39,3.14*s,2.23*s,3.09*s,i%2?leaves:'#538647');
      ball(x+dx*1.49,y+.59*s,z+dz*1.49,2.48*s,1.79*s,2.2*s,flower?petals[i%2]:'#81a848');
      if(flower)ball(x+dx*2.42,y+.24*s,z+dz*2.42,1.44*s,.83*s,1.43*s,petals[0]);
    }
    ball(x,h+1.23*s,z,3.57*s,2.4*s,3.53*s,flower?petals[0]:'#7ba544');
  }
  function bench(x,z,a){const item=(dx,y,dz,w,h,d,c)=>box(x+Math.cos(a)*dx+Math.sin(a)*dz,y,z-Math.sin(a)*dx+Math.cos(a)*dz,w,h,d,c,a);for(let j of [-1,0,1]){item(0,.59,j*.232,2.55,.14,.213,'#b57241');item(0,1.13+j*.22,-.32,2.55,.185,.1,'#be7d4a')}
    for(let k of [-1.12,1.12]){item(k,.93,.03,.09,.086,.74,'#374d48');item(k,.78,.33,.09,.29,.09,'#374d48')}for(const k of [-.85,.85]){item(k,.28,0,.14,.55,.58,'#5a6c64');item(k,.82,-.28,.1,.75,.12,'#68796b')}}
  function car(x,z,c){const obs={x,z,w:2.2,d:4.5};obstacles.push(obs);if(!software){parked.push({x,y:.085,z,a:Math.PI,color:c,obs});return}box(x,.62,z,2.0,1.03,4.4,c);box(x,1.25,z-.15,1.78,.55,2.25,'#59717a');box(x,1.55,z-.15,1.9,.17,2.3,c);for(const dx of [-1,1])for(const dz of [-1.35,1.35])part('pole',x+dx*.98,.43,z+dz,.87,.24,.87,'#39494c',0,0,Math.PI/2);for(const dx of [-.56,.56]){box(x+dx,.7,z+2.21,.4,.18,.07,'#f8e6ad');box(x+dx,.7,z-2.21,.4,.18,.07,'#c95b59')}}
}
// Spatial broad phase shared by walking, route planning and view collision.
const grids=new WeakMap();
function nearby(obstacles,x,z){
 let grid=grids.get(obstacles);
 if(!grid){
  grid=new Map();grids.set(obstacles,grid);
  for(const p of obstacles){
   const r=Math.hypot(p.w,p.d)*.5+4;
   for(let i=Math.floor((p.x-r)/18);i<=Math.floor((p.x+r)/18);i++)
    for(let j=Math.floor((p.z-r)/18);j<=Math.floor((p.z+r)/18);j++){
     const id=i+100*j;
     if(!grid.has(id))grid.set(id,[]);
     grid.get(id).push(p);
    }
  }
 }
 return grid.get(Math.floor(x/18)+Math.floor(z/18)*100)||[];
}
export function canMove(x,z,obstacles,r=.65){
 if(x<20||x>1340||z<24||z>1070)return false;
 let inside=false;for(let i=0,j=outline.length-1;i<outline.length;j=i++){let [a,b]=outline[i],[c,d]=outline[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside}
 if(!inside)return false;
 return !occupied(x,z,obstacles,r,false);
}
function occupied(x,z,obstacles,r,ray){
 return nearby(obstacles,x,z).some(o=>{
 if(o.skip||(ray&&o.water))return false;
 let dx=x-o.x,dz=z-o.z;if(Math.abs(dx)>o.w+o.d+r||Math.abs(dz)>o.d+o.w+r)return false;
 if(o.tree)return dx*dx+dz*dz<(o.r+r)*(o.r+r);
 if(o.water)return Math.abs(x-711)>1.95&&((x-711)/9.45)**2+((z-596)/6.96)**2>1&&(dx/27)**2+(dz/12)**2<1;
 let a=o.a||0,c=Math.cos(a),s=Math.sin(a),u=Math.abs(dx*c+dz*s),v=Math.abs(dz*c-dx*s);
 if(o.tower){
   if((u<2+r&&v<2.5+r)||(o.cluster&&u<2.98+r&&Math.abs(v-2.4)<.24+r))return true; // lift core
   if(o.cluster&&Math.abs(u-2.48)<.17+r&&Math.abs(v-o.d/2-.05)<.31+r)return true;
   const step=(o.w/2-1)/2;
   return Math.abs(v-(o.d/2-.5))<.38+r&&Math.abs(u-step*Math.min(2,Math.round(u/step)))<.38+r;
 }
 return u<o.w/2+r&&v<o.d/2+r})
}

// Share the spatial grid, including the open stilt level, for both teams.
// Sample closer than the thinnest column. Water never stops a shot.
export function clearRange(obstacles,x,z,dx,dz,max){
 for(let d=.15;d<max;d+=.28){
  if(occupied(x+d*dx,z+d*dz,obstacles,.085,true))return d;
 }
 return max;
}
export function hitTreeAt(x,z,obstacles,r=.9){
 for(const o of nearby(obstacles,x,z)){
  if(!o.tree||o.skip)continue;
  const dx=x-o.x,dz=z-o.z;
  if(dx*dx+dz*dz<(o.r+r)*(o.r+r))return o;
 }
 return null;
}
