// Geometry and IDs are read from the live game code. No second set of dimensions.
// Each JSON line is a single building. WebGL canvas lettering is intentionally omitted.
import {Group, Color, Matrix4} from 'three';
import {DETAILED_BLOCKS,NEWTOWN_BUILDINGS} from '../src/newtown.js';
import {buildElevation,studies} from '../src/architecture.js';
const all=process.argv.includes('--all');
const ids=new Set(process.argv.slice(2).map(Number));
for(const b of NEWTOWN_BUILDINGS){
 const e=b.evidence;
 if(!e)continue;
 const active=DETAILED_BLOCKS.includes(b);
 const preview=!!studies[e.style]||b.idx===18158;
 const row={id:b.idx,x:b.x,z:b.z,style:e.style,ref:e.source,preview,active,
  covered:b.heroCovered,date:e.source_date,floors:b.floors,mapped:b.levelsMapped,
  height:b.height||Math.max(4.8,b.floors*3.1+3.6),height_confidence:b.heightConfidence};
 if(active&&(all||ids.has(b.idx)||preview)){
  const stage=new Group(),resources=[];
  const g=buildElevation(stage,resources,b,stage);
  stage.updateMatrixWorld();
  const batches=[];
  g.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return;
   const m=new Matrix4(),c=new Color(),instances=[];
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);
    instances.push([m.premultiply(mesh.matrixWorld).toArray(),c.toArray()]);
   }
   batches.push({shape:mesh.userData.primitive,id:e.source,meta:mesh.userData,instances});
   mesh.dispose();
  });
  for(const r of resources)r.dispose();
  Object.assign(row,{batches,poly:b.poly,holes:b.holes||[]});
 }
 process.stdout.write(JSON.stringify(row)+'\n');
}
