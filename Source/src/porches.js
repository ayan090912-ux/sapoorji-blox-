import * as T from 'three';
import {homes} from './address.js';

// Keep the small fittings in a moving pool. They are only visible on the
// nearest buildings, and don't duplicate the static collision geometry.
export function porches(scene,coarse){
 const dummy=new T.Object3D(),color=new T.Color();
 const stone=new T.MeshStandardMaterial({roughness:.79});
 const metal=new T.MeshStandardMaterial({roughness:.39,metalness:.32});
 const bulb=new T.MeshBasicMaterial({toneMapped:false});
 const batches=[stone,metal,bulb].map((m,i)=>{
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),m,[7200,4800,380][i]);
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
   function box(x,y,z,w,h,d,tint,type=0){
    const m=batches[type],i=m.count;
    if(i>=m.instanceMatrix.count)return;
    dummy.position.set(b.x+c*x-s*z,y,b.z+s*x+c*z);
    dummy.rotation.set(0,-b.a,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
    m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,color.set(tint));m.count++;
   }
   // Granite entry surround, timber soffit and recessed downlights.
   const edge='#354445',brass='#cb9758',wood='#975535';
   box(0,3.67,F+1.32,5.36,.25,2.95,edge);
   box(0,3.79,F+1.32,5.41,.05,3,brass,1);
   box(0,3.53,F+1.35,5.18,.065,2.76,wood);
   for(let i=-7;i<=7;i++)box(i*.34,3.49,F+1.36,.027,.04,2.71,'#46291d');
   for(const side of [-1,1]){
    box(side*1.43,3.477,F+1.94,.37,.035,.37,edge);
    box(side*1.43,3.45,F+1.94,.25,.028,.25,'#ffe7af',2);
    box(side*2.48,1.91,F+.05,.25,3.37,.46,edge);
    box(side*2.48,1.91,F+.29,.055,3.37,.04,brass,1);
    box(side*2.48,.51,F+.12,.34,.72,.62,'#646563');
    // Warm, ribbed stone on the front of the central pillar.
    for(let j=0;j<3;j++)box(side*(.062+j*.116),1.9,F-.08,.084,3.23,.16,wood);
    box(side*.93,1.55,2.72,1.78,2.77,.12,b.t?'#737e80':'#754630',1);
    box(side*.93,1.55,2.79,1.62,2.62,.05,b.t?'#a0abad':'#925a39',1);
    box(side*.14,1.45,2.84,.064,.73,.08,brass,1);
    if(!b.t)box(side*1.03,1.91,2.84,1.16,.98,.05,'#324449',1);
    // Paved pedestrian lanes on either side of the shared pillar.
    box(side*1.24,.095,F/2+3,1.63,.20,F+1,'#9d9384');
    for(let j=0;j<F+1;j++)box(side*1.24,.2,3+j,1.56,.014,.965,j%3?'#d4c9b4':'#d9d0bf');
    box(side*1.24,.214,F+1.05,1.32,.022,.86,'#534438');
    for(let j=-3;j<4;j++)box(side*1.24,.229,F+1.05+j*.1,1.22,.014,.036,'#987c54');
    // Mailboxes with brass pulls.
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
     const x=side*(2.13+i*.32),y=.81+j*.27;
     box(x,y,2.4,.306,.259,.43,'#36494a',1);
     box(x,y+.04,2.622,.21,.028,.022,brass,1);
    }
    for(const j of [-1,1])box(side*2.45+.27*j,.47,2.4,.04,.65,.24,edge);
   }
   box(0,3.09,2.68,3.84,.37,.27,'#3b4645');
   if(b.t){
    box(0,3.09,2.83,.72,.27,.06,'#161f21');
    for(const offset of [-.062,.062])box(offset,3.09,2.869,.09,.14,.021,'#ffd786',2);
   }
   box(0,1.66,F+.025,.44,.72,.09,edge,1);
   box(0,1.77,F+.08,.31,.185,.034,'#9dccbc',2);
   for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)box(i*.089,1.46+j*.063,F+.08,.054,.034,.025,'#cbc9ae',1);
   for(const side of [-1,1]){
    const x=side*b.w*.482,H=b.floors*2.75;
    box(x,3.84+H*.5,F+.942,.094,H,.112,'#aba491',1);
    for(let j=0;j<b.floors;j++)box(x,4.42+2.75*j,F+.941,.146,.059,.149,'#716c5f',1);
   }
  }
  for(const m of batches){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 };
}
