// Integrated ChatGPT/Codex Amity University GIS Pilot (T_-9_10.glb, EPSG:32645 -> Game World)
// Embedded gzipped GLB (~3.1 MB) preserves all 170 nodes, 7 adapted Cycles PBR textures,
// confidence provenance metadata (real-mapped, photo-estimated, filler), solar glass night glow,
// batched InstancedMesh canopy trees with full/lite LOD swapping & Copernicus GLO-30 fan step heights.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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
    for (const n of nodes) n.visible = n.userData.confidence !== 'filler' || fillerOn;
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
      root.add(model);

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

      const groups = new Map();
      for (const [o, , m] of parts) {
        let a = o;
        while (a && !a.userData?.confidence) a = a.parent;
        if (!a?.name?.startsWith('Canopy')) continue;
        o.visible = false;
        if (!groups.has(o.geometry)) groups.set(o.geometry, []);
        groups.get(o.geometry).push([o, m]);
      }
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

      loaded = true;
      amityData.glbGzB64 = ''; // release base64 string from memory once parsed
      applyState(false);
    } catch (err) {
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
