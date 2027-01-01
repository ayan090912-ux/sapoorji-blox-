// Export a metric landmark from the exact mesh generator used in play.
// Node's FileReader shim is limited to the binary, untextured path.
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {buildGate,gate} from '../src/rotary.js';
import {NEWTOWN_BUILDINGS as city} from '../src/newtown.js';
import data from '../src/reconciled.json' with {type:'json'};
import locator from '../src/gateRing.json' with {type:'json'};
const out=process.argv[2];
if(!out)throw new Error('Specify output directory');
mkdirSync(out,{recursive:true});
const rows={};
for(const b of city){
 if(!b.survey)continue;
 rows[b.idx]=[b.floors,b.height||Math.max(4.8,b.floors*3.1+(b.bkind===4?1.8:3.6)),b.bkind,b.campus||0];
}
const suppressed=Object.keys(data.records).filter(i=>!rows[i]);
if(suppressed.some(i=>!city[i].heroCovered))throw Error('Mismatched legacy centres. Reconcile again.');
writeFileSync(join(out,'owners.json'),JSON.stringify({rows,suppressed}));
const {root}=buildGate(false,false);
const scene=new T.Scene();
scene.add(root);
// One metre here, not the affine visual scale of the game. Local GLB +X east, -Z north.
root.position.set(locator.easting-651250,0,-(locator.northing-2497500));
root.rotation.y=gate.angle-Math.atan2(36506.13,109185.17);
Object.assign(root.userData,{tile:'T_-15_2',originE:651250,originN:2497500,archHeight:gate.apex,
  walkwayDiameter:gate.diameter,deckHeight:gate.platform,alignment:'estimated'});
// Flatten the instance transforms by batched material, retaining object metadata.
// Does not require EXT_mesh_gpu_instancing in the receiving DCC.
for(const o of [...root.children]){
 if(!o.isInstancedMesh)continue;
 const g=o.geometry,src=g.index.array,verts=[],faces=[],vec=new T.Vector3(),mat=new T.Matrix4();
 for(let i=0;i<o.count;i++){
  const off=verts.length/3;
  o.getMatrixAt(i,mat);
  for(let j=0;j<g.attributes.position.count;j++)
    verts.push(...vec.fromBufferAttribute(g.attributes.position,j).applyMatrix4(mat).toArray());
  for(const n of src)faces.push(n+off);
 }
 const baked=new T.BufferGeometry();baked.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 baked.setIndex(faces);baked.computeVertexNormals();
 const m=new T.Mesh(baked,o.material);
 m.name=o.name;m.userData=o.userData;root.remove(o);root.add(m);
}
globalThis.FileReader=class{
 async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
};
const buffer=await new GLTFExporter().parseAsync(scene,{binary:true});
writeFileSync(join(out,'Gate.glb'),new Uint8Array(buffer));
console.log(Object.keys(rows).length,'active shells;',suppressed.length,'reserved;',root.children.length,'gate batches.');
