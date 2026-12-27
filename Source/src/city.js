// Expansion layer: the generated base JSON, landmark models and their IDs stay intact.
import * as T from 'three';
import {district} from './district.js';
import base from './cityExpansion.json' with { type: 'json' };
const data={...base,dates:{...base.dates,...district.dates},
  footprints:base.footprints.concat(district.footprints),places:base.places.concat(district.places)};
export {data as city};


export const extension = data.footprints.map(([, , x, z, poly, , floors, kind]) => {
  let w = 0, d = 0;
  for (let i = 0; i < poly.length; i += 2) {
    w = Math.max(w, Math.abs(poly[i]));
    d = Math.max(d, Math.abs(poly[i + 1]));
  }
  return [x, z, w, d, 0, floors, kind, 0];
});

const colours = {home:'#ffcc84',work:'#91baff',campus:'#60ddc6', care:'#fd9390', food:'#ffbc72', market:'#e2b4ff', travel:'#7dbdfa'};
export const placeColour = p => colours[p.group];
export const placeType = p => p.category.replaceAll('_',' ');
export const provenance = (key, ref) => ({
  source:(ref==='overture'?'Overture Buildings:':'OSM:') + key,
  source_date:data.dates[ref], confidence:'real-mapped'
});

// A destination is a game stop on the edge of the street, not an assertion
// that a particular door or sign exists. Keep the actual mapped centre (mx,mz).
export function makeStops(blocked, nearRoad) {
  const stops = [];
  for (const p of data.places) {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    let pick = null, best = Infinity;
    for (let j = 0; j <= 20; j++) {
      const along = (j%2 ? 1 : -1)*Math.ceil(j/2)*5.5;
      for (const offset of [0, 1.6, -1.6, 3.3, 5.2, -3, 8]) {
        const x = p.x + along*c + offset*s, z = p.z - along*s + offset*c;
        if (blocked(x,z,.9) || stops.some(q=>Math.hypot(x-q.x,z-q.z)<5)) continue;
        const bx=x-s*3.6, bz=z-c*3.6;
        const clear = !blocked(bx,bz,1.4) && !nearRoad(bx,bz,-.2) &&
          !stops.some(q=>Math.hypot(bx-q.bx,bz-q.bz)<4.5);
        const score = Math.abs(along) + Math.abs(offset) + (clear?0:(p.group==='campus'?96:24)) + (nearRoad(x,z,3)?0:16);
        if (score < best) {best=score;pick={x,z,bx,bz,board:clear};}
      }
      if (best < 5.5 * Math.ceil((j+1)/2) && (p.group!=='campus' || pick?.board)) break;
    }
    if (!pick) throw new Error('No usable approach: '+p.key);
    // The Horizon stamp shared the lobby canopy with a free-standing board.
    // Use the flush pavement variant without changing its passport or route ID.
    if(p.key==='w619517024')pick.board=false;
    stops.push({...p,...pick,...provenance(p.key,p.ref),kind:'city',isCity:true});
  }
  return stops;
}

// Scaled to the wall it follows, including non-axis-aligned school wings.
// Finish, fin spacing and shading hoods are illustration, not survey detail.
export function campusRelief(b, height, pieces, accent) {
  const a=b.poly || [-b.w,-b.d,b.w,-b.d,b.w,b.d,-b.w,b.d];
  // Only legacy rectangles are stored in local axes; polygon rings
  // are already rotated in world space, even if the legacy bbox is not.
  const ca=b.poly?1:Math.cos(b.a), sa=b.poly?0:Math.sin(b.a);
  const at=i=>[b.x+(ca*a[i]-sa*a[i+1])*.5,b.z+(sa*a[i]+ca*a[i+1])*.5];
  for(let i=0;i<a.length;i+=2){
    const [x,z]=at(i),[u,v]=at((i+2)%a.length);
    const len=Math.hypot(u-x,v-z), ry=-Math.atan2(v-z,u-x);
    if(len<5)continue;
    const bays=Math.min(24,Math.ceil(len/4.1));
    for(let j=0;j<=bays;j++){
      const t=j/bays;
      pieces.push({x:x+(u-x)*t,z:z+(v-z)*t,y:height/2,w:j%4?.23:.52,d:.88,h:height,ry,col:j%4?'#f2e8d7':accent});
    }
    for(let f=1;f<=Math.min(15,b.floors);f++){
      const y=height*f/Math.min(15,b.floors);
      pieces.push({x:(x+u)/2,z:(z+v)/2,y,w:len+.2,d:f===b.floors?1.72:1.25,h:.24,ry,col:'#f6efde'});
    }
  }
}

function signTexture(p) {
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=288;
  const g=canvas.getContext('2d'),accent=placeColour(p);
  g.fillStyle='#10312f';g.fillRect(0,0,768,288);
  g.fillStyle=accent;g.fillRect(0,0,12,288);
  g.font='bold 26px sans-serif';
  g.fillText('NEW TOWN   /   '+placeType(p).toUpperCase(),44,53,682);
  g.fillStyle='#47706a';g.fillRect(44,75,678,2);
  g.fillStyle='#fff6e6';g.textBaseline='middle';
  for(let size=62;size>=24;size-=2){
    g.font='bold '+size+'px sans-serif';
    const lines=[''];
    for(const word of p.name.split(/\s+/)){
      const next=(lines.at(-1)+' '+word).trim();
      if(lines.at(-1)&&g.measureText(next).width>676)lines.push(word);
      else lines[lines.length-1]=next;
    }
    if(lines.length*size*1.15>177&&size>24)continue;
    lines.forEach((l,i)=>g.fillText(l,44,178+(i-(lines.length-1)/2)*size*1.15,678));
    break;
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
  return texture;
}

// Local paving around mapped wings and a planted centre. This is a
// stylised game surface, not an inferred school floor plan.
function courtyard(site, buildings) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  const xs=site.path.filter((_,i)=>i%2===0), zs=site.path.filter((_,i)=>i%2);
  const x0=Math.min(...xs)-1,z0=Math.min(...zs)-1;
  const size=2+Math.max(Math.max(...xs)-x0,Math.max(...zs)-z0);
  const k=512/size;
  ctx.fillStyle='#89a463';ctx.fillRect(0,0,512,512);
  ctx.setTransform(k,0,0,k,-x0*k,-z0*k);
  ctx.lineJoin='round';
  function contour(a){
    ctx.beginPath();
    for(let i=0;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);
    ctx.closePath();
  }
  contour(site.path);
  for(const [width,color] of [[9,'#ded1ae'],[8,'#ab7252'],[2,'#e1d4ad']]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  ctx.fillStyle=ctx.strokeStyle='#c4bbab';ctx.lineWidth=5;
  for(const b of buildings){
    ctx.save();ctx.translate(b.x,b.z);
    if(b.poly)contour(b.poly.map(c=>c/2));
    else{ctx.rotate(b.a);ctx.beginPath();ctx.rect(-b.w/2,-b.d/2,b.w,b.d)}
    ctx.fill();ctx.stroke();ctx.restore();
  }
  // Stable grain, independent of the order chunks stream in.
  const rgba=ctx.getImageData(0,0,512,512);
  let seed=site.id;
  for(let i=0;i<rgba.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed>>>28)-7;
    for(let j=0;j<3;j++)rgba.data[i+j]+=grain;
  }
  ctx.putImageData(rgba,0,0);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.repeat.set(1/size,1/size);
  tex.offset.set(-x0/size,1+z0/size);
  tex.anisotropy=4;
  return tex;
}

// All GPU allocations are owned by a streaming chunk and released on eviction.
export function addStreetscape(group, releases, places, sites, polyShape, blocked){
  if(!places.length&&!sites.length)return;
  const keep=o=>{releases.push(o);return o};
  const parts=[],crowns=[];
  const part=(x,y,z,w,h,d,ry,col)=>parts.push([x,y,z,w,h,d,ry,col]);
  const material=keep(new T.MeshStandardMaterial({roughness:.89}));
  for(const site of sites){
    const geo=keep(new T.ShapeGeometry(polyShape(site.path,[])));
    geo.rotateX(-Math.PI/2);
    const ground=new T.Mesh(geo,keep(new T.MeshStandardMaterial({map:keep(courtyard(site,site.wings)),roughness:.98})));
    ground.name='Grounds · '+site.name;ground.position.y=.026;ground.receiveShadow=true;
    ground.userData={...provenance('w'+site.id,'eduapi'),finish:'filler'};group.add(ground);
    // Perimeter planting with gaps at roads, buildings and game stops.
    const a=site.path;
    for(let i=0;i<a.length;i+=2){
      const end=(i+2)%a.length,dx=a[end]-a[i],dz=a[end+1]-a[i+1],len=Math.hypot(dx,dz);
      for(let j=5;j<len-3;j+=11){
        const x=a[i]+dx*j/len,z=a[i+1]+dz*j/len;
        // Keep the illustrated tree row out of TINT's approach. This affects
        // only procedural perimeter trees, never individual mapped fixtures.
        if(site.id===238688334&&Math.abs(.994*(x+3420)-.110*(z-847.5))<11&&z>847)continue;
        if((site.id===511546889&&Math.abs(x+1408)<18&&z<2336)||blocked(x,z)||places.some(p=>Math.hypot(x-p.x,z-p.z)<7))continue;
        const h=3.8+Math.sin(x*5+z)*1.15;
        part(x,h*.46,z,.25,h,.28,0,'#655342');
        for(let k=0;k<3;k++)crowns.push([x+1.13*Math.sin(k*2.1),h+.43*k,z+1.13*Math.cos(k*2.1),1.86,1.68,1.84,x+k,['#507047','#65884a','#79994e'][k]]);
      }
    }
  }
  for(const p of places){
    if(!p.board){
      // Constrained frontage: leave foot traffic clear, use a pavement stamp.
      const ring=new T.Mesh(keep(new T.RingGeometry(.76,1,40)),keep(new T.MeshBasicMaterial({color:placeColour(p),side:T.DoubleSide})));
      ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.235,p.z);
      ring.userData={...provenance(p.key,p.ref),sign:'filler'};group.add(ring);
      continue;
    }
    const {bx:x,bz:z,yaw:r}=p,s=Math.sin(r),c=Math.cos(r);
    const plate=signTexture(p);keep(plate);
    const face=new T.Mesh(keep(new T.PlaneGeometry(3.84,1.44)),keep(new T.MeshBasicMaterial({map:plate,toneMapped:false})));
    face.position.set(x+s*.124,2.03,z+c*.124);face.rotation.y=r;
    face.name='Wayfinding · '+p.key;face.userData={...provenance(p.key,p.ref),sign:'filler'};
    group.add(face);
    part(x,2.03,z,3.99,1.56,.24,r,'#294644');
    part(x,2.84,z,4.16,.11,.54,r,'#dbd6be');
    for(const a of [-1.52,1.52]){
      part(x+c*a,1.28,z-s*a,.13,2.64,.15,r,'#283634');
      part(x+c*a,.28,z-s*a,.57,.56,.52,r,'#c1bdad');
    }
    part(x,.33,z,2.68,.6,.76,r,'#ad603b');
    for(let j=-3;j<=3;j++)crowns.push([x+c*j*.36,.77,z-s*j*.36,.37,j%2?.29:.37,.34,j,j%2?'#6b853d':'#839c4a']);
  }
  for(const [items,geo] of [[parts,new T.BoxGeometry()],[crowns,new T.IcosahedronGeometry(1,1)]]){
    keep(geo);
    if(!items.length)continue;
    const batch=new T.InstancedMesh(geo,material,items.length);
    const obj=new T.Object3D(),colour=new T.Color();
    items.forEach(([x,y,z,w,h,d,r,col],i)=>{
      obj.position.set(x,y,z);obj.rotation.y=r;obj.scale.set(w,h,d);obj.updateMatrix();
      batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,colour.set(col));
    });
    batch.userData={confidence:'filler',source:'procedural',source_date:null};
    batch.castShadow=batch.receiveShadow=true;group.add(batch);
  }
}
