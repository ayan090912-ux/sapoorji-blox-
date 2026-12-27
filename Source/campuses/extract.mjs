// Browser-independent extraction of the same wall and garden transforms.
// --inventory prints compact data for the coverage map; --id includes another
// selected procedural shell rather than shipping gigabytes of repeated geometry.
import {Group, Color, Matrix4} from 'three';
import {STREET_INDEX,CAMPUS_MODELS} from '../src/newtown.js';
import {drawCampus} from '../src/campusWalk.js';
import {streetMesh} from '../src/streetLife.js';
const inventory=process.argv.includes('--inventory');
const wanted=new Set(process.argv.slice(2).map(Number));
const entries=CAMPUS_MODELS.map(b=>({b,type:b.model.key,source:b.model.footprint,source_date:b.source_date}));
for(const entry of entries.concat(STREET_INDEX.entries)){
 const {b,type,source,source_date}=entry;
 if(!inventory&&!b.model&&!wanted.has(b.idx))continue;
 const row={id:b.idx,x:b.x,z:b.z,style:type,ref:source,preview:true,active:true,covered:false,
  date:source_date,floors:b.floors,mapped:!!b.levelsMapped||b.street?.levels===b.floors,
  height:b.height||Math.max(4.8,b.floors*3.1+(b.bkind===4?1.8:3.6)),height_confidence:b.heightConfidence||'filler'};
 if(!inventory){
  const stage=new Group(),resources=[];
  const g=b.model?drawCampus(stage,resources,b,stage):streetMesh(stage,resources,entry,stage);
  stage.updateMatrixWorld();
  const batches=[];
  g.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return;
   const m=new Matrix4(),c=new Color(),instances=[];
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);
    instances.push([m.premultiply(mesh.matrixWorld).toArray(),c.toArray()]);
   }
   batches.push({shape:mesh.userData.primitive,id:source,meta:mesh.userData,instances});
   mesh.dispose();
  });
  for(const r of resources)r.dispose();
  Object.assign(row,{batches,poly:b.poly,holes:b.holes||[]});
 }
 process.stdout.write(JSON.stringify(row)+'\n');
}
