// Integrated ChatGPT/Codex Amity University GIS Pilot (T_-9_10.glb, EPSG:32645 -> Game World)
// Embedded gzipped GLB (~3.1 MB) preserves all 170 nodes, 7 adapted Cycles PBR textures,
// confidence provenance metadata (real-mapped, photo-estimated, filler), solar glass night glow,
// batched InstancedMesh canopy trees with full/lite LOD swapping & Copernicus GLO-30 fan step heights.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {spray} from './canopy.js';
import amityData from './amityPilotData.json' with { type: 'json' };

const { origin, scale, ry, tilePoly, buildings: amityBuildings, DSM25 } = amityData;
const COS_RY = Math.cos(ry), SIN_RY = Math.sin(ry);
const D = Math.PI / 180;

export const AMITY_TILE_BOUNDS = {
  originX: origin[0],
  originZ: origin[1],
  scale,
  ry,
  tilePoly,
  center: { x: -2860, z: -1668 },
};

// Precompute tight AABB around tilePoly for O(1) rejection across the 20,688 New Town buildings
let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
for (const [px, pz] of tilePoly) {
  if (px < minX) minX = px; if (px > maxX) maxX = px;
  if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
}

export function inAmityTile(x, z) {
  if (x < minX || x > maxX || z < minZ || z > maxZ) return false;
  let inside = false;
  for (let i = 0, j = tilePoly.length - 1; i < tilePoly.length; j = i++) {
    const [xi, zi] = tilePoly[i], [xj, zj] = tilePoly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Look toward the hall and the two screens across the pedestrian court.
const u=107,v=60;
export const courtView={
 x:origin[0]+scale*(u*COS_RY-v*SIN_RY),z:origin[1]-scale*(u*SIN_RY+v*COS_RY),
 yaw:ry-1.08,showcase:true,viewPitch:-.168
};

export function amityGameToTile(x, z) {
  const dx = x - origin[0], dz = z - origin[1];
  const lx = (dx * COS_RY - dz * SIN_RY) / scale;
  const lz = (dx * SIN_RY + dz * COS_RY) / scale;
  return [lx, -lz];
}

function pointInRing(u, v, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [c, d] = poly[j];
    if ((b > v) !== (d > v) && u < ((c - a) * (v - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}

function distToPolyEdges(u, v, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / l2));
    const d = Math.hypot(u - (ax + dx * t), v - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

export function amityHit(x, z, r = 0.65) {
  const [u, v] = amityGameToTile(x, z);
  const pad = r / scale;
  for (const poly of amityBuildings) {
    if (pointInRing(u, v, poly) || distToPolyEdges(u, v, poly) < pad) return true;
  }
  return false;
}

export function amityGroundAt(x, z) {
  if (!inAmityTile(x, z)) return null;
  const [u, v] = amityGameToTile(x, z);
  if (u < 0 || u >= 250 || v < 0 || v >= 250) return 0.06;
  const r = Math.hypot(u - 137, v - 31);
  const a = (Math.atan2(v - 31, u - 137) / D + 360) % 360;
  let yTile = 0.06;
  if (a >= 68 && a <= 279 && r >= 11 && r < 24.6) {
    yTile = 0.32 + 0.3 * Math.floor((r - 11) / 1.93);
  } else if (a >= 56 && a <= 295 && r <= 11) {
    yTile = 0.37;
  } else if ((u >= 45 && v <= 178) || (u >= 45 && u <= 118) || (v >= 230 && u < 120) || (u > 100 && v <= 164)) {
    yTile = 0.08;
  } else {
    const j = Math.max(0, Math.min(9, Math.floor(v / 25)));
    const i = Math.max(0, Math.min(9, Math.floor(u / 25)));
    const p = u / 25 - i, q = v / 25 - j;
    const h = DSM25;
    const dsm = (h[j][i] * (1 - p) + h[j][i + 1] * p) * (1 - q) + (h[j + 1][i] * (1 - p) + h[j + 1][i + 1] * p) * q - 2.3;
    yTile = Math.max(0.03, dsm);
  }
  return yTile * scale;
}

async function decodeGzipBase64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return await new Response(stream).arrayBuffer();
  }
  return bytes.buffer;
}

export function createAmityPilot(scene, parentRoot, software = false, coarse = false) {
  if (software || typeof document === 'undefined' || !amityData.glbGzB64) {
    return { update() {}, setAudit() {}, setFiller() {}, root: null };
  }

  const root = new T.Group();
  root.name = 'AmityPilotTile_T_-9_10';
  root.position.set(origin[0], 0, origin[1]);
  root.rotation.y = ry;
  root.scale.setScalar(scale);
  parentRoot.add(root);
  // Decode can take seconds on cold mobile starts. Keep these massing proxies
  // in place until GLTFLoader has the actual surfaces and textures ready.
  const fallback=new T.Group();
  fallback.name='Amity / loading shells';
  const heights=[11.2,23.8,42.3],ids=[636817189,636817190,999307541];
  for(const [i,polygon] of amityBuildings.entries()){
    const shape=new T.Shape(polygon.map(([x,y])=>new T.Vector2(x,y)));
    const g=new T.ExtrudeGeometry(shape,{depth:heights[i],bevelEnabled:false});g.rotateX(-Math.PI/2);
    const shell=new T.Mesh(g,new T.MeshStandardMaterial({color:['#8babb4','#edddbc','#9eb5c3'][i]}));
    shell.userData={source:'OSM:w'+ids[i],source_date:'2026-12-26',confidence:'real-mapped',
      heightConfidence:'photo-estimated',finish:'filler'};
    fallback.add(shell);
  }
  root.add(fallback);

  const traceMats = {
    'real-mapped':     new T.MeshLambertMaterial({ color: 0x38c1a7, side: T.DoubleSide }),
    'photo-estimated': new T.MeshLambertMaterial({ color: 0xf9ae59, side: T.DoubleSide }),
    'filler':          new T.MeshLambertMaterial({ color: 0xb99ae8, side: T.DoubleSide }),
    'real-surveyed':   new T.MeshLambertMaterial({ color: 0x6abffc, side: T.DoubleSide }),
  };

  let auditOn = false;
  let fillerOn = true;
  let loaded = false;
  let lastAudit = null;
  let lastFiller = null;
  let lastHighLod = null;
  let lastNight = -1;
  const parts = [];
  const nodes = [];
  const forest = [];
  const planting = [];
  const replaced = new Set();

  function applyState(overhead = false) {
    if (!loaded) return;
    const pPos = scene.userData.amityPlayerDist ?? 9999;
    const highLod = !coarse && !overhead && pPos < 340;
    const nightLv = scene.userData.lightLevel || 0;
    if (
      auditOn === lastAudit &&
      fillerOn === lastFiller &&
      highLod === lastHighLod &&
      Math.abs(nightLv - lastNight) <= 0.01
    ) {
      return;
    }
    lastAudit = auditOn;
    lastFiller = fillerOn;
    lastHighLod = highLod;
    lastNight = nightLv;
    for (const [inst, fullGeo, liteGeo, origMat] of forest) {
      inst.geometry = highLod ? fullGeo : liteGeo;
      inst.material = auditOn ? traceMats.filler : origMat;
      inst.visible = fillerOn;
    }
    for (const n of nodes) n.visible = !replaced.has(n)&&(n.userData.confidence !== 'filler' || fillerOn);
    for(const o of planting)o.visible=fillerOn;
    for (const [mesh, conf, origMat] of parts) {
      mesh.material = auditOn ? (traceMats[conf] || traceMats.filler) : origMat;
      if (origMat && /Solar glass [125]/.test(origMat.name || '')) {
        origMat.emissive.setHex(nightLv > 0.05 ? 0xc58745 : 0x000000);
        origMat.emissiveIntensity = nightLv * 1.4;
      }
    }
  }

  // Load compressed GLB asynchronously after first paint so startup remains instantaneous
  setTimeout(async () => {
    try {
      const ab = await decodeGzipBase64(amityData.glbGzB64);
      const gltf = await new GLTFLoader().parseAsync(ab, '');
      const model = gltf.scene;


      const index = (obj, conf) => {
        if (obj.userData?.confidence) { conf = obj.userData.confidence; nodes.push(obj); }
        if (obj.isMesh) {
          obj.receiveShadow = true;
          obj.castShadow = !coarse;
          if (obj.material) obj.material.envMapIntensity = 0.65;
          parts.push([obj, conf || 'filler', obj.material]);
        }
        for (const c of obj.children) index(c, conf);
      };
      index(model, 'filler');

      // Retain each authored root transform. Replace low-poly clumps, not palms or paths.
      const trees=nodes.filter(n=>/^Canopy[_ ]?[012]/.test(n.name));
      const border=nodes.find(n=>n.name.startsWith('Border'));
      for(const tree of trees)replaced.add(tree);
      if(border)replaced.add(border);
      const groups = new Map();
      for (const [o, , m] of parts) {
        let a = o;
        while (a && !a.userData?.confidence) a = a.parent;
        if (!a?.name?.startsWith('Canopy')||replaced.has(a)) continue;
        o.visible = false;
        if (!groups.has(o.geometry)) groups.set(o.geometry, []);
        groups.get(o.geometry).push([o, m]);
      }
      root.add(model);
      root.updateMatrixWorld(true);
      for (const [geo, items] of groups) {
        const isLeaf = items[0][1]?.name?.startsWith('Foliage');
        const liteGeo = isLeaf ? geo.clone() : geo;
        if (isLeaf && geo.index) {
          const a = geo.attributes.position, ndx = geo.index, idx = [];
          const u = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3();
          for (let k = 0; k < ndx.count; k += 3) {
            const i = ndx.getX(k), j = ndx.getX(k + 1), l = ndx.getX(k + 2);
            u.fromBufferAttribute(a, i); v.fromBufferAttribute(a, j); w.fromBufferAttribute(a, l);
            if (Math.max(u.distanceToSquared(v), v.distanceToSquared(w), u.distanceToSquared(w)) > 0.25) idx.push(i, j, l);
          }
          if (idx.length) liteGeo.setIndex(idx);
        }
        const inst = new T.InstancedMesh(geo, items[0][1], items.length);
        inst.castShadow = !coarse; inst.receiveShadow = true;
        // Convert leaf matrices from world space to root-local space cleanly
        const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
        const localM = new T.Matrix4();
        items.forEach(([o], i) => {
          localM.multiplyMatrices(invRoot, o.matrixWorld);
          inst.setMatrixAt(i, localM);
        });
        inst.computeBoundingSphere();
        root.add(inst);
        forest.push([inst, geo, liteGeo, items[0][1]]);
      }

      // Wind-cut foliage at the same 2018 study planting positions. Keep it
      // pooled so the additional leaves cost two draws rather than one per tree.
      const props = {confidence:'filler',source:'Pilot planting interpretation',source_date:'2026-12-27'};
      const foliage=new T.MeshLambertMaterial({map:spray(false),alphaTest:.3,side:T.DoubleSide});
      foliage.onBeforeCompile=s=>{
         s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal=normalize(normal*.4+mat3(viewMatrix)*vec3(0.,.76,0.));
         `);
      };
      const leafGeo=new T.PlaneGeometry(1,1);
      const leafRows=[],limbs=[];
      const dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
      function cluster(matrix,x,y,z,width,height,a){
         dummy.position.set(x,y,z);dummy.rotation.set(.24+.43*Math.sin(6.6*a),a,.18*Math.sin(8*a),'YXZ');
         dummy.scale.set(width,height,1);dummy.updateMatrix();
         leafRows.push(matrix.clone().multiply(dummy.matrix));
      }
      function branch(matrix,x,y,z,w,base){
        const dir=new T.Vector3(x,y-base,z);
        dummy.position.set(x/2,(y+base)/2,z/2);dummy.scale.set(w,dir.length(),w);
        dummy.quaternion.setFromUnitVectors(up,dir.normalize());dummy.updateMatrix();
        limbs.push(matrix.clone().multiply(dummy.matrix));
      }
      for(const n of trees){
        const t=n.matrix;
        branch(t,0,3.5,0,.19,0);
        const count=coarse?7:12;
        for(let j=0;j<count;j++){
          const a=2.4*j,d=2.21*(1-j/count),h=4.44+2.75*j/count;
          const x=d*Math.sin(a),z=d*Math.cos(a);
          branch(t,x,h,z,.086,2.25+j/count);
          for(const offset of [0,1.57])cluster(t,x,h+.62,z,4.3,4.36,a+offset);
        }
      }
      if(border){
        const t=new T.Matrix4(),hedge=(x,z)=>{
          for(let k=0;k<4;k++)cluster(t,x,.72,z,1.79,1.46,k*1.53+x);
        };
        const outline=[[110,65],[127,74],[132,81],[131,88],[116,110],[114,109]];
        for(let i=0;i<outline.length;i++){
          const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];
          const total=Math.ceil(Math.hypot(x-u,z-v)/.75);
          for(let j=0;j<total;j++)hedge(x+(u-x)*j/total,-z-(v-z)*j/total);
        }
        for(let j=0;j<110;j++){
         const a=(68+j*1.92)*Math.PI/180;
         hedge(137+25.18*Math.cos(a),-31-25.18*Math.sin(a));
        }
      }
      for(const [geometry,material,rows] of [[leafGeo,foliage,leafRows],
         [new T.CylinderGeometry(.43,1,1,7),new T.MeshStandardMaterial({color:'#594438'}),limbs]]){
        if(!rows.length)continue;
        const o=new T.InstancedMesh(geometry,material,rows.length);o.userData=props;
        rows.forEach((m,i)=>o.setMatrixAt(i,m));o.castShadow=!coarse;o.receiveShadow=true;
        root.add(o);planting.push(o);
      }
      root.remove(fallback);
      for(const m of fallback.children){m.geometry.dispose();m.material.dispose()}
      loaded = true;
      scene.dispatchEvent({type:'amityload'});
      amityData.glbGzB64 = ''; // release base64 string from memory once parsed
      applyState(false);
    } catch (err) {
      root.remove(...root.children.filter(o=>o!==fallback));
      scene.dispatchEvent({type:'amityerror'});
      console.warn('Amity GIS GLB load warning:', err);
    }
  }, 80);

  return {
    root,
    setAudit(on) { auditOn = Boolean(on); applyState(false); },
    setFiller(on) { fillerOn = Boolean(on); applyState(false); },
    update(p, overhead = false) {
      if (!loaded) return;
      scene.userData.amityPlayerDist = Math.hypot(p.x - AMITY_TILE_BOUNDS.center.x, p.z - AMITY_TILE_BOUNDS.center.z);
      applyState(overhead);
    },
  };
}
