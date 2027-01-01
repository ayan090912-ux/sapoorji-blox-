// Close-range supplements, not inferred architectural survey data.
// Share one material/primitive draw per batch; no individual window objects.
import * as T from 'three';
import matches from './streetMatches.json' with {type:'json'};
import {walls} from './architecture.js';
import {kit} from './district.js';

export function streetRecord(idx,x,z){
 const row=matches.records[idx];
 if(!row||x!==row[0]||z!==row[1])return;
 return {source:'OSM:'+row[2],source_date:matches.date,levels:row[3],overlap:row[4],confidence:'real-mapped'};
}
export function streetIndex(blocks){
 const grid=new Map(),ids=new Set(),entries=[];
 for(const b of blocks){
  if(b.model||b.evidence||b.study||b.heroCovered||!b.poly||b.floors<2)continue;
  const e=b.street||b.survey||b;
  if(!e.source||ids.has(e.source))continue;
  const edges=walls(b).filter(w=>w.width>=8).slice(0,5);
  if(!edges.length)continue;
  const type=b.campus?'campus':b.bkind===1||b.parcel==='work'?'office':b.bkind===2?'retail':b.bkind===4?'low-rise':'housing';
  const rec={b,type,edges,source:e.source,source_date:e.source_date};
  const id=Math.floor(b.x/128)+':'+Math.floor(b.z/128);
  if(!grid.has(id))grid.set(id,[]);
  grid.get(id).push(rec);
  ids.add(e.source);entries.push(rec);
 }
 function around(pos,max){
  const rank=[];
  const cx=Math.floor(pos.x/128),cz=Math.floor(pos.z/128);
  for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
   for(const r of grid.get(i+':'+j)||[]){
    const {b}=r,dist=Math.hypot(pos.x-b.x,pos.z-b.z)-Math.min(76,Math.hypot(b.w,b.d)/2);
    if(dist<93)rank.push({r,dist});
   }
  }
  return rank.sort((a,b)=>a.dist-b.dist||a.r.b.idx-b.r.b.idx).slice(0,max).map(x=>x.r);
 }
 return {entries,around};
}
const skim=['#e8dcc3','#dddfce','#f4f0df','#ecd7ca','#dcd1bf'];
const stripe=['#709285','#9a6951','#bf9155','#617782','#c17959'];
const shades=['#254357','#445864','#374556','#3e6069','#50656b'];
const frame='#3d4a52',ivory='#f2e9d3';
export function streetMesh(parent,disposables,entry,scene){
 const {b,type,edges,source,source_date}=entry;
 const group=new T.Group();
 group.position.set(b.x,0,b.z);
 const meta={confidence:'filler',source:'Procedural street kit',source_date,footprint:source,finish:type};
 group.name='Street kit · '+source;group.userData=meta;parent.add(group);
 const {piece,flush,keep}=kit(group,disposables,meta);
 const height=b.height||Math.max(4.8,b.floors*3.1+(b.bkind===4?1.8:3.6));
 const ink=skim[b.idx%5],accent=stripe[(b.idx*7)%5],office=type==='office',low=type==='low-rise',school=type==='campus';
 const floorCount=Math.min(b.floors,20),ground=Math.min(height/floorCount*1.18,4.05);
 const story=(height-ground)/(floorCount-1);
 for(const [edgeIndex,e] of edges.entries()){
  const w=e.width-.26,c=Math.cos(e.yaw),s=Math.sin(e.yaw);
  const count=Math.min(12,Math.max(2,Math.round(w/(office?3:4.2)))),step=w/count;
  function part(x,y,z,u,v,t,tint,geo='box'){
   piece(e.x-b.x+c*x+s*z,y,e.z-b.z-s*x+c*z,u,v,t,tint,e.yaw,geo);
  }
  // Project past the older far-LOD stringcourses, leaving the silhouette intact.
  part(0,height/2,.43,w,height,.39,ink);
  part(0,height+.27,.48,w+.05,.57,.88,accent);
  part(0,height+.61,.47,w+.19,.13,1.01,ivory);
  part(0,ground*.5,.65,w,ground,.12,'#354143');
  const levelLimit=Math.min(floorCount,1+Math.max(4,Math.floor(44/count)));
  // For taller buildings use a shared upper glass band instead of blank walls.
  if(levelLimit<floorCount){
   const y0=ground+(levelLimit-1)*story;
   part(0,(y0+height)/2,.72,w-.38,height-y0,.14,shades[b.idx%5],'glass');
   for(let i=levelLimit;i<floorCount;i++)part(0,ground+(i-1)*story,.83,w,.48,.52,ink);
  }
  for(let j=0;j<count;j++){
   const x=(j+.5)*step-w/2;
   const trim=(j+b.idx)%4===0;
   part(x-step*.5+.19,height*.5,.87,trim?.37:.22,height,.54,trim?accent:ink);
   const door=j===Math.floor(count/2)&&edgeIndex===0;
   if(door){
    part(x,ground*.44,.75,step*.72,ground*.84,.065,'#637579','glass');
    part(x,ground*.44,.84,.083,ground*.87,.08,ivory);
    part(x,ground*.91,1.22,step+.32,.26,1.64,accent);
   }else if(type==='retail'){
    for(let k=0;k<7;k++)part(x,(k+.5)*ground/8,.82,step-.44,ground/8-.042,.1,'#777d77');
    part(x,ground-.21,.98,step-.09,.4,1.04,accent);
   }else{
    part(x,ground*.48,.76,step-.53,ground*.78,.098,shades[(j+2)%5],'glass');
    if(!low)part(x,ground*.81,.91,step-.37,.18,.4,ink);
   }
   for(let k=1;k<levelLimit;k++){
    const base=ground+(k-1)*story,y=base+story*.52;
    const noise=(b.idx*17+j*31+k*43+edgeIndex*13+j*k*7)%101;
    const balcony=!office&&!low&&!school&&step>3.1&&(j+b.idx)%3===1;
    const gw=step*(office?.89:balcony?.78:.62),gh=story*(office?.84:balcony?.73:.56);
    part(x,y,.71,gw+.14,gh+.15,.16,frame);
    part(x,y,.82,gw,gh,.12,shades[noise%5],noise<24?'lit':'glass');
    part(x,y,.92,.074,gh,.09,ivory);
    if(office){
     part(x,y+.25*gh,.91,gw,.068,.09,frame);
     if(noise<32)part(x,y+.28*gh,.99,gw*.88,.32*gh,.054,'#9ba6a4');
    }else if(balcony){
     part(x,base+.14,1.23,step-.13,.2,1.33,ink);
     part(x,base+.71,1.77,step-.24,.89,.1,accent);
     part(x,base+1.24,1.76,step-.19,.083,.15,ivory);
     if(noise%4===1)part(x+.4,base+1.39,1.45,.82,.43,.54,'#56753d','leaf');
    }else{
     part(x,y-gh/2-.18,.89,gw+.39,.16,.66,ivory);
     if(noise%5===0&&step>=3.8){
      part(x+gw*.31,base+.42,1.04,.82,.46,.44,'#cfcbc2');
      part(x+gw*.31,base+.42,1.28,.52,.26,.06,'#758187');
     }
    }
   }
  }
 }
 flush();
 for(const mesh of group.children)if(mesh.userData.primitive==='lit'){
  const warm=keep(new T.MeshStandardMaterial({roughness:.35,emissive:'#ffc982',emissiveIntensity:0}));
  mesh.material=warm;mesh.onBeforeRender=()=>{warm.emissiveIntensity=(scene.userData.lightLevel||0)*1.17};
 }
 return group;
}
export function streetStream(root,index,coarse,scene,render=streetMesh){
 const live=new Map();
 let lastX=Infinity,lastZ=Infinity;
 const group=new T.Group();group.name=render===streetMesh?'Near building sides':'Street walk';root.add(group);
 function refresh(pos,enabled){
  group.visible=enabled;
  if(enabled&&Math.hypot(pos.x-lastX,pos.z-lastZ)<8)return;
  lastX=enabled?pos.x:Infinity;lastZ=pos.z;
  const next=new Set(enabled?index.around(pos,coarse?4:9):[]);
  for(const [r,item]of live)if(!next.has(r)){
   group.remove(item.mesh);
   item.mesh.traverse(m=>{if(m.isInstancedMesh)m.dispose()});
   item.resources.forEach(d=>d.dispose());live.delete(r);
  }
  for(const r of next)if(!live.has(r)){
   const resources=[];
   live.set(r,{resources,mesh:render(group,resources,r,scene)});
  }
 }
 return {refresh,group};
}
