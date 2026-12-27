// Export the very same instanced pieces to Blender, not a second approximate model.
// Canvas signs are browser-only. No renderer or image assets needed for this pass.
import {Group, Matrix4, Color} from 'three';
import {facade,wing} from '../src/xavier.js';
import base from '../src/cityExpansion.json' with {type:'json'};
const group=new Group();
const study=facade(group,[],base.footprints.find(b=>b[0]===wing),new Group());
group.updateMatrixWorld();
const items=[];
for(const mesh of study.children){
 if(!mesh.isInstancedMesh)continue;
 const dummy=new Matrix4(),color=new Color();
 const instances=[];
 for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,dummy);mesh.getColorAt(i,color);
   instances.push([dummy.premultiply(mesh.matrixWorld).toArray(),color.toArray()]);
 }
 items.push({shape:mesh.userData.primitive,instances});
}
process.stdout.write(JSON.stringify(items));
