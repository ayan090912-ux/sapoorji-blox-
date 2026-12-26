// Realistic society sanitation & grocery ecosystem:
// - Twin Green/Blue township dustbins with interactive disposal
// - Real grocery catalog (rice, milk, bread, eggs, veggies, fruits, tea, oil, noodles)
// - Natural kraft-paper / cloth grocery bag carried in hand with items peeking out
// - Player litter dropping (X) & 8 reactive Cleaning Staff NPCs with brooms who
//   walk to dropped litter, sweep it up, carry it to the nearest dustbin, and clear it!
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {makeAvatar,skinTones} from './avatar.js';

export const GROCERY_CATALOG = {
  grocery: [
    {id:'rice',    name:'Basmati Rice (5 kg)',  price:'₹320', color:'#e8dcc4'},
    {id:'milk',    name:'Fresh Milk (1 L)',     price:'₹56',  color:'#f5f8fc'},
    {id:'bread',   name:'Whole Wheat Bread',    price:'₹42',  color:'#c99559'},
    {id:'eggs',    name:'Farm Eggs (12 pc)',    price:'₹84',  color:'#e8dfd1'},
    {id:'oil',     name:'Mustard Oil (1 L)',    price:'₹165', color:'#d4a835'},
    {id:'tea',     name:'Darjeeling Tea (250g)',price:'₹140', color:'#3a6b4f'},
    {id:'noodles', name:'Instant Noodles Pack', price:'₹60',  color:'#e0a832'},
    {id:'biscuit', name:'Digestive Biscuits',   price:'₹35',  color:'#c45a3b'},
  ],
  veg: [
    {id:'tomato',  name:'Fresh Tomatoes (1 kg)',price:'₹40',  color:'#d94136'},
    {id:'potato',  name:'Potatoes / Aloo (2 kg)',price:'₹55', color:'#b89166'},
    {id:'onion',   name:'Onions (1 kg)',        price:'₹48',  color:'#9e4c68'},
    {id:'greens',  name:'Spinach & Coriander',  price:'₹25',  color:'#3d8e40'},
    {id:'brinjal', name:'Fresh Brinjal',        price:'₹35',  color:'#683878'},
  ],
  fruit: [
    {id:'mango',   name:'Himsagar Mangoes',     price:'₹140', color:'#f2a628'},
    {id:'banana',  name:'Ripe Bananas (1 dz)',  price:'₹60',  color:'#f5d442'},
    {id:'apple',   name:'Shimla Apples (1 kg)', price:'₹160', color:'#cc3838'},
    {id:'orange',  name:'Sweet Oranges',        price:'₹90',  color:'#f07b28'},
  ],
  pharmacy: [
    {id:'bandaid', name:'First Aid Bandages',   price:'₹45',  color:'#f5f7fa'},
    {id:'ors',     name:'Electrolyte ORS Pack', price:'₹22',  color:'#34a853'},
    {id:'soap',    name:'Antiseptic Soap',      price:'₹38',  color:'#7dc4a0'},
  ],
};

export function catalogForShop(name=''){
  const low=name.toLowerCase();
  if(low.includes('sabzi')||low.includes('veg'))return GROCERY_CATALOG.veg;
  if(low.includes('fruit'))return GROCERY_CATALOG.fruit;
  if(low.includes('pharmacy')||low.includes('medical'))return GROCERY_CATALOG.pharmacy;
  if(low.includes('grocery')||low.includes('mart')||low.includes('store')||low.includes('provision')||low.includes('dairy')||low.includes('mudi')||low.includes('stationery')||low.includes('variety')||low.includes('fish'))return GROCERY_CATALOG.grocery;
  return null;
}

// Build a natural-looking kraft paper / cloth tote grocery bag held in the character's right hand
export function makeGroceryBag(){
  const g=new T.Group();
  const bagMat=new T.MeshStandardMaterial({color:'#c29a6b',roughness:.92,metalness:0});
  const trimMat=new T.MeshStandardMaterial({color:'#a67d50',roughness:.95,metalness:0});
  const body=new T.Mesh(new RoundedBoxGeometry(.44,.52,.28,2,.03),bagMat);
  body.position.set(0,-.22,0);
  g.add(body);
  // Folded top cuff
  const cuff=new T.Mesh(new T.BoxGeometry(.46,.07,.30),trimMat);
  cuff.position.set(0,.03,0);
  g.add(cuff);
  // Twisted paper handles
  const hGeo=new T.TorusGeometry(.11,.018,6,14,Math.PI);
  for(const sz of [-.09,.09]){
    const h=new T.Mesh(hGeo,trimMat);
    h.position.set(0,.06,sz);
    g.add(h);
  }
  // Realistic groceries peeking out the top: baguette, leafy greens, milk carton & tomato!
  const bread=new T.Mesh(new RoundedBoxGeometry(.12,.34,.11,1,.04),new T.MeshStandardMaterial({color:'#c98f4d',roughness:.85}));
  bread.position.set(-.10,.14,-.02);bread.rotation.z=.22;g.add(bread);
  const greens=new T.Mesh(new T.IcosahedronGeometry(.11,1),new T.MeshStandardMaterial({color:'#3c8c40',roughness:.82}));
  greens.position.set(.08,.12,.03);greens.scale.set(1.1,1.3,.9);g.add(greens);
  const carton=new T.Mesh(new T.BoxGeometry(.12,.22,.11),new T.MeshStandardMaterial({color:'#e8f1fa',roughness:.55}));
  carton.position.set(.0,.12,-.06);g.add(carton);
  const tomato=new T.Mesh(new T.SphereGeometry(.055,8,8),new T.MeshStandardMaterial({color:'#d93e30',roughness:.45}));
  tomato.position.set(.12,.08,-.02);g.add(tomato);
  g.visible=false;
  return g;
}

function makeTwinBin(scene,x,z,ry=0){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;
  const pad=new T.Mesh(new T.BoxGeometry(1.62,.10,.84),new T.MeshStandardMaterial({color:'#8b8d87',roughness:.94}));
  pad.position.set(0,.05,0);g.add(pad);
  const frame=new T.Mesh(new T.BoxGeometry(1.44,.09,.08),new T.MeshStandardMaterial({color:'#23282b',roughness:.62,metalness:.55}));
  frame.position.set(0,.52,0);g.add(frame);
  for(const [ox,col] of [[-.37,'#2c5740'],[.37,'#2e5070']]){
    // Muted matte powder-coated municipal steel bins (wet dark-green / dry slate-blue)
    const body=new T.Mesh(new T.CylinderGeometry(.25,.22,.78,16),new T.MeshStandardMaterial({color:col,roughness:.68,metalness:.28}));
    body.position.set(ox,.50,0);g.add(body);
    const band=new T.Mesh(new T.CylinderGeometry(.258,.258,.055,16),new T.MeshStandardMaterial({color:'#c9cdc8',roughness:.62,metalness:.18}));
    band.position.set(ox,.78,0);g.add(band);
    const lid=new T.Mesh(new T.SphereGeometry(.25,14,9,0,Math.PI*2,0,Math.PI*.5),new T.MeshStandardMaterial({color:col,roughness:.62,metalness:.3}));
    lid.position.set(ox,.88,0);g.add(lid);
    const flap=new T.Mesh(new T.BoxGeometry(.22,.13,.07),new T.MeshStandardMaterial({color:'#16191c',roughness:.85}));
    flap.position.set(ox,.96,.17);g.add(flap);
    const post=new T.Mesh(new T.CylinderGeometry(.032,.032,.84,8),new T.MeshStandardMaterial({color:'#252a2e',roughness:.58,metalness:.5}));
    post.position.set(ox,.42,-.28);g.add(post);
  }
  scene.add(g);
  return g;
}

function makeLitterMesh(kind=0){
  const g=new T.Group();
  if(kind===0){
    // Crushed paper cup
    const c=new T.Mesh(new T.CylinderGeometry(.11,.08,.24,8),new T.MeshStandardMaterial({color:'#ede5d8',roughness:.85}));
    c.rotation.z=1.35;c.position.y=.08;g.add(c);
  }else if(kind===1){
    // Plastic water bottle
    const b=new T.Mesh(new T.CylinderGeometry(.065,.065,.30,8),new T.MeshStandardMaterial({color:'#b8dff0',roughness:.25,transparent:true,opacity:.78}));
    b.rotation.x=1.55;b.position.y=.07;g.add(b);
    const cap=new T.Mesh(new T.CylinderGeometry(.035,.035,.05,8),new T.MeshStandardMaterial({color:'#2974bd',roughness:.4}));
    cap.rotation.x=1.55;cap.position.set(0,.07,.16);g.add(cap);
  }else{
    // Crumpled snack wrapper / paper bag
    const w=new T.Mesh(new T.IcosahedronGeometry(.14,0),new T.MeshStandardMaterial({color:kind===2?'#e87c3c':'#c49d6e',roughness:.9}));
    w.scale.set(1.2,.6,1.0);w.position.y=.08;g.add(w);
  }
  return g;
}

function makeBroom(){
  // Slim realistic bamboo-handle Indian street broom (jharu) with flat splayed bristle fan
  const g=new T.Group();
  const handle=new T.Mesh(new T.CylinderGeometry(.018,.020,1.48,8),new T.MeshStandardMaterial({color:'#8c6c43',roughness:.84}));
  handle.position.set(0,.14,0);g.add(handle);
  const collar=new T.Mesh(new T.CylinderGeometry(.038,.055,.11,8),new T.MeshStandardMaterial({color:'#2c2f33',roughness:.72}));
  collar.position.set(0,-.52,0);g.add(collar);
  const bristleMat=new T.MeshStandardMaterial({color:'#8f7848',roughness:.96});
  for(let i=-2;i<=2;i++){
    const sprig=new T.Mesh(new T.BoxGeometry(.055,.38,.028),bristleMat);
    sprig.position.set(i*.048,-.72,0);
    sprig.rotation.z=i*.14;
    g.add(sprig);
  }
  return g;
}

export function sanitation(scene,world){
  // 22 Twin Green/Blue township dustbins across Garden Walk, C-Gate Market, J-Gate & Main Rd
  const binCoords=[
    [705,541,0],[717,541,0],[729,538,0],[704,562,Math.PI/2],[718,598,Math.PI/2],
    [790,612,Math.PI],[750,728,Math.PI],[650,728,Math.PI],[458,544,0],[930,544,0],
    [1170,550,Math.PI/2],[1170,558,Math.PI/2],[1184,550,0],[1200,550,0],[1192,568,Math.PI],
    [1140,520,0],[1148,460,Math.PI],[1182,460,Math.PI],[201,472,Math.PI/2],[201,496,Math.PI/2],
    [638,540,0],[922,492,0],
  ];
  const bins=binCoords.map(([x,z,ry],i)=>{
    makeTwinBin(scene,x,z,ry);
    const pt={x,z,type:'bin',name:'Dustbin (Wet & Dry)',description:'Press E to toss trash or empty wrappers responsibly.'};
    world.points.push(pt);
    return {id:i,x,z,pt};
  });

  // 8 Reactive Cleaning Staff NPCs (Safai Karamchari) with hi-vis vests & brooms!
  const staffData=[
    ['Ramesh',712,545,[[704,542],[718,542],[718,562],[704,562]]],
    ['Kamla',724,542,[[720,538],[738,538],[738,550],[720,550]]],
    ['Suresh',1180,554,[[1176,544],[1204,544],[1204,564],[1176,564]]],
    ['Sunita',1194,560,[[1178,554],[1202,554],[1202,540],[1178,540]]],
    ['Bikash',1162,462,[[1144,462],[1202,462]]],
    ['Manoj',730,726,[[645,726],[748,726]]],
    ['Geeta',202,482,[[202,468],[202,504]]],
    ['Dipak',790,602,[[748,602],[804,602]]],
  ];
  const cleaners=staffData.map(([name,x,z,route],i)=>{
    // Hi-vis neon lime/orange safety vests!
    const av=makeAvatar(scene,i%2===0?'#8de028':'#f58220',skinTones[1+i%3],i%2?2:0);
    av.dress(i%2===0?'#6e9e35':'#c97228',i%2?2:0,skinTones[1+i%3],{pantColor:'#202c3d',shoeColor:'#1f2228',mood:0});
    av.setLabel(name,'#d4dfd6');
    const broom=makeBroom();
    broom.position.set(0,-.35,.22);broom.rotation.x=.52;
    av.bones.forearmR.add(broom);
    av.root.position.set(x,0,z);
    return {
      name,av,broom,x,z,angle:0,route,wp:0,
      state:'patrol',targetLitter:null,targetBin:null,timer:0,carrying:false,
    };
  });

  // Ground litter pool
  const litter=[];
  function dropLitter(x,z,kind=Math.floor(Math.random()*4)){
    const mesh=makeLitterMesh(kind);
    mesh.position.set(x,.06,z);
    mesh.rotation.y=Math.random()*6.28;
    scene.add(mesh);
    const entry={x,z,mesh,claimed:null,done:false,kind};
    litter.push(entry);
    return entry;
  }

  // Seed 4 realistic stray wrappers on start so you immediately see cleaning staff in action!
  dropLitter(708,559,0);
  dropLitter(1176,581,1);
  dropLitter(752,730,2);
  dropLitter(1162,464,3);

  function nearestBin(x,z){
    let best=bins[0],bd=Infinity;
    for(const b of bins){
      const d=Math.hypot(b.x-x,b.z-z);
      if(d<bd){bd=d;best=b;}
    }
    return best;
  }

  let cleanedCount=0;
  function tick(p,t,dt,phase,onClean){
    const daylight=phase!=='night';
    for(let i=0;i<cleaners.length;i++){
      const c=cleaners[i];
      // Keep cleaners active day & evening, fewer on night shift
      const active=daylight||i%2===0;
      c.av.root.visible=active;c.av.shadow.visible=active;
      if(!active)continue;

      let moving=false,sweeping=false;

      if(c.state==='patrol'){
        // Look for any unclaimed litter within 65m
        let pick=null,bestD=65;
        for(const l of litter){
          if(l.done||l.claimed)continue;
          const d=Math.hypot(l.x-c.x,l.z-c.z);
          if(d<bestD){bestD=d;pick=l;}
        }
        if(pick){
          pick.claimed=c;c.targetLitter=pick;c.state='toLitter';
        }else{
          const [wx,wz]=c.route[c.wp];
          const dx=wx-c.x,dz=wz-c.z,d=Math.hypot(dx,dz);
          if(d<.6){c.wp=(c.wp+1)%c.route.length;}
          else{
            const step=Math.min(d,dt*2.3);
            c.x+=(dx/d)*step;c.z+=(dz/d)*step;
            c.angle=Math.atan2(dx,dz);moving=true;
          }
          sweeping=Math.sin(t*1.2+i)>.45;
        }
      }else if(c.state==='toLitter'){
        const l=c.targetLitter;
        if(!l||l.done){c.state='patrol';c.targetLitter=null;}
        else{
          const dx=l.x-c.x,dz=l.z-c.z,d=Math.hypot(dx,dz);
          if(d<1.05){
            c.state='sweeping';c.timer=2.0;c.angle=Math.atan2(dx,dz);
          }else{
            const step=Math.min(d,dt*3.4);
            c.x+=(dx/d)*step;c.z+=(dz/d)*step;
            c.angle=Math.atan2(dx,dz);moving=true;
          }
        }
      }else if(c.state==='sweeping'){
        sweeping=true;c.timer-=dt;
        const l=c.targetLitter;
        if(l&&!l.done)l.mesh.scale.setScalar(Math.max(.1,c.timer/2.0));
        if(c.timer<=0){
          if(l&&!l.done){scene.remove(l.mesh);l.done=true;}
          c.targetLitter=null;c.carrying=true;
          c.targetBin=nearestBin(c.x,c.z);
          c.state='toBin';
        }
      }else if(c.state==='toBin'){
        const b=c.targetBin;
        const dx=b.x-c.x,dz=b.z-c.z,d=Math.hypot(dx,dz);
        if(d<1.25){
          c.carrying=false;c.targetBin=null;c.state='patrol';cleanedCount++;
          onClean?.(`${c.name} swept litter into the dustbin`);
        }else{
          const step=Math.min(d,dt*3.1);
          c.x+=(dx/d)*step;c.z+=(dz/d)*step;
          c.angle=Math.atan2(dx,dz);moving=true;
        }
      }

      c.av.root.position.set(c.x,0,c.z);
      c.av.root.rotation.y=c.angle;
      c.av.update(t+i*.6,moving,0,false,false,'','',0,false,0,moving?.9:1,false);
      // Animated sweeping motion on right arm & broom!
      if(sweeping){
        c.av.bones.upperArmR.rotation.x=-.65;
        c.av.bones.upperArmR.rotation.z=.2+Math.sin(t*7.5+i)*.42;
        c.broom.rotation.z=Math.sin(t*7.5+i)*.35;
      }else{
        c.broom.rotation.z=0;
      }
    }
    // Prune cleaned litter entries
    for(let i=litter.length-1;i>=0;i--)if(litter[i].done)litter.splice(i,1);
  }

  return {bins,cleaners,litter,dropLitter,tick,get cleaned(){return cleanedCount}};
}
