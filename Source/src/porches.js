import * as T from 'three';
import {homes} from './address.js';

// Authentic Shukhobrishti building entrances modelled after real site photos
// (`Shukhobrishti residential buildings.jpg` & `Shukhobrishti landscaped garden.jpg`):
// - Off-white / warm-cream painted RCC portal piers & clean stilt-level concrete soffit
// - Flat painted sunshade canopy ledge with muted slate drip trim (no dark hotel overhang)
// - Recessed dark anodized aluminium & reflective glass lobby vestibule (2/3 BHK towers)
// - Red wall-mounted fire hose / alarm cabinet beside the lobby bay
// - Painted steel grille door & clean concrete step for 1 BHK walk-ups
// - Anti-skid vitrified tile apron, stainless handrail, notice board, mailboxes & LED tube light
// Kept in a moving pool so only the nearest buildings instantiate fittings.
export function porches(scene,coarse){
 const dummy=new T.Object3D(),color=new T.Color();
 const stone=new T.MeshStandardMaterial({roughness:.76});
 const metal=new T.MeshStandardMaterial({roughness:.36,metalness:.38});
 const bulb=new T.MeshBasicMaterial({toneMapped:false});
 const batches=[stone,metal,bulb].map((m,i)=>{
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),m,[7800,5400,420][i]);
  mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=i!==2;mesh.castShadow=i===0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh
 });
 let X=Infinity,Z=Infinity;
 return p=>{
  if((X-p.x)**2+(Z-p.z)**2<16)return;
  X=p.x;Z=p.z;
  const distance=b=>(X-b.x)**2+(Z-b.z)**2;
  const near=homes.filter(b=>distance(b)<(coarse?39:57)**2).sort((a,b)=>distance(a)-distance(b)).slice(0,coarse?9:20);
  for(const m of batches)m.count=0;
  for(const b of near)for(const dir of [-1,1]){
   const s=Math.sin(b.a)*dir,c=Math.cos(b.a)*dir,F=b.d/2;
   const tower=Boolean(b.t);
   function box(x,y,z,w,h,d,tint,type=0){
    const m=batches[type],i=m.count;
    if(i>=m.instanceMatrix.count)return;
    dummy.position.set(b.x+c*x-s*z,y,b.z+s*x+c*z);
    dummy.rotation.set(0,-b.a,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,color.set(tint));m.count++;
   }
   // Real Shukhobrishti neutral facade palette
   const cream='#dfd9cb',pierCol='#cbc4b5',slate='#565e62',alu='#2d373b',
         glass='#6e8f9e',steel='#a6b0b4',fireRed='#b82924',tile='#c8c3b8',tileAlt='#b9b3a7';

   // Flat painted concrete entrance canopy (matches actual RCC chajja ledge in site photos)
   box(0,3.62,F+1.10,tower?5.85:4.85,.22,tower?2.35:1.85,cream);
   box(0,3.74,F+1.10,tower?5.95:4.95,.08,tower?2.45:1.95,slate);
   // Crisp painted white underside ceiling + recessed LED lobby tube fixture
   box(0,3.49,F+1.08,tower?5.55:4.55,.04,tower?2.10:1.62,'#eae7df');
   box(0,3.45,F+1.25,tower?1.24:.86,.035,.16,'#d9dee0',1);
   box(0,3.42,F+1.25,tower?1.16:.78,.032,.11,'#fff6dc',2);

   for(const side of [-1,1]){
    // Clean off-white plastered stilt portal piers with concrete base plinth
    box(side*(tower?2.72:2.22),1.82,F+.06,.48,3.46,.56,pierCol);
    box(side*(tower?2.72:2.22),.42,F+.10,.58,.72,.64,'#6b6b66');
    // Narrow subtle reveal stripe echoing tower facade bands
    box(side*(tower?2.72:2.22),3.10,F+.35,.50,.10,.06,slate);

    if(tower){
     // Recessed anodized aluminium & glass double lobby door frame (2/3 BHK towers)
     box(side*.96,1.62,2.72,1.82,2.88,.10,alu,1);
     box(side*.96,1.76,2.78,1.54,2.14,.05,glass,1);
     box(side*.96,.68,2.78,1.56,.48,.06,cream);
     // Brushed stainless steel pull handles
     box(side*.16,1.32,2.85,.045,.68,.065,steel,1);
     // Stainless steel entry ramp/step handrail flanking the threshold
     box(side*2.18,.94,F+1.18,.045,.045,1.82,steel,1);
     box(side*2.18,.52,F+.42,.045,.82,.045,steel,1);
     box(side*2.18,.52,F+1.94,.045,.82,.045,steel,1);
    }else{
     // Simple painted steel double-leaf walk-up entrance door (1 BHK Spandan)
     box(side*.88,1.52,2.72,1.66,2.68,.10,'#3b4b4e',1);
     box(side*.88,1.52,2.78,1.46,2.46,.05,'#53676b',1);
     box(side*.88,1.90,2.83,1.12,.92,.04,glass,1);
     box(side*.14,1.38,2.85,.04,.58,.06,steel,1);
    }

    // Light grey anti-skid vitrified tile pedestrian apron & low step
    box(side*1.24,.095,F/2+3,1.66,.19,F+1,'#96948d');
    for(let j=0;j<F+1;j++)box(side*1.24,.198,3+j,1.58,.014,.965,j%2?tile:tileAlt);

    // Compact grey sheet-metal mailbox cluster inside vestibule
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
     const x=side*(2.16+i*.30),y=.82+j*.26;
     box(x,y,2.38,.28,.24,.40,'#465256',1);
     box(x,y+.04,2.59,.18,.025,.02,steel,1);
    }
    for(const j of [-1,1])box(side*2.46+.26*j,.46,2.38,.04,.64,.22,slate);
   }

   // Red wall-mounted fire hose & alarm cabinet on left stilt pier (seen in real tower photo!)
   if(tower){
    box(-2.72,1.46,F+.40,.66,.86,.22,fireRed,1);
    box(-2.72,1.50,F+.52,.42,.48,.03,glass,1);
    box(-2.72,2.14,F+.39,.18,.18,.10,fireRed,1);
    // Society notice board inside right stilt bay
    box(2.72,1.62,F+.39,.72,.90,.06,alu,1);
    box(2.72,1.62,F+.43,.64,.82,.03,'#2f5d4e');
   }

   // Clean transom fascia beam above doorway with building lighting indicator
   box(0,3.09,2.68,3.96,.34,.25,cream);
   box(0,3.09,2.82,3.96,.06,.04,slate);
   if(tower){
    box(0,3.09,2.86,.78,.24,.06,'#182124',1);
    for(const offset of [-.08,.08])box(offset,3.09,2.90,.09,.13,.02,'#ffd985',2);
   }

   // Intercom keypad & compact access plate beside central pier
   box(0,1.62,F+.03,.38,.66,.08,alu,1);
   box(0,1.74,F+.08,.26,.16,.03,'#9dccbc',2);
   for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)box(i*.08,1.44+j*.058,F+.08,.048,.03,.022,steel,1);

   // Exterior rainwater downpipes running neatly up tower corners
   for(const side of [-1,1]){
    const x=side*b.w*.482,H=b.floors*2.75;
    box(x,3.84+H*.5,F+.942,.094,H,.112,'#a49f92',1);
    for(let j=0;j<b.floors;j++)box(x,4.42+2.75*j,F+.941,.146,.059,.149,'#6d6b62',1);
   }
  }
  for(const m of batches){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 };
}
