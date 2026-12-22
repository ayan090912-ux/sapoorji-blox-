import * as T from 'three';

// Match-local cover on the open pitch. Build all panel ribs and corner
// brackets into one instance batch, sharing the same footprint with the AI.
export function buildCover(parent,zone,obstacles){
 if(zone.id!=='field')return obstacles;
 const boxes=[],solids=[];
 const block=(x,y,z,w,h,d,color)=>boxes.push({x,y,z,w,h,d,color});
 for(const side of [-1,1]){
  for(const [dx,dz,wide] of [[10,8,false],[19,-6,false],[5,-18,true],[26,18,true],[33,-16,false],[2,1,true]]){
   const x=zone.x+side*dx,z=zone.z+side*dz;
   const w=wide?5.1:1.62,d=wide?1.62:5.1;
   const paint=side<0?'#a74136':'#246487';
   solids.push({x,z,w,d});
   block(x,1.16,z,w,2.12,d,paint);
   for(const f of [-1,1]){
    block(x,f<0?.22:2.19,z,w+.13,.15,d+.13,'#32383f');
    for(const k of [-1,1]){
     block(x+f*w/2,1.19,z+k*d/2,.16,2.12,.16,'#32383f');
     block(x+f*w/2,1.92,z+k*d/2,.18,.29,.18,'#ffd789');
    }
    for(let i=-7;i<=7;i++){
     const a=i*.298;
     block(x+(wide?a:f*w/2),1.17,z+(wide?f*d/2:a),.097,1.87,.098,paint);
    }
    block(x+(wide?0:f*(w/2+.068)),1.52,z+(wide?f*(d/2+.068):0),wide?1.45:.04,.19,wide?.04:1.45,'#efe3ce');
   }
  }
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.65,metalness:.19}),boxes.length);
 const dummy=new T.Object3D();
 boxes.forEach(({x,y,z,w,h,d,color},i)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
  mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(color));
 });
 mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
 return obstacles.concat(solids);
}
