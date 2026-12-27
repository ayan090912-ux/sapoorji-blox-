// New Town Urban Kit adapted directly from anshulsinghrs/Kolkata_digital-Twin
// Includes:
// 1. Miter-joined OSM Ribbon Roads + Concrete Sidewalks + Multi-lane GLSL shader (Ground.tsx)
// 2. Sculpted 5-cluster Tree Canopies + Mottled Foliage GLSL shader (Trees.tsx)
// 3. Weathered Facade GLSL shader with louvered shutters & warm night windows (Buildings.tsx)
// 4. Signalized Intersections + Zebra Crosswalks + Kolkata Bus Stands + Street Light Standards (TrafficSignals.tsx / Bridge.tsx)
// 5. All 6 Blender Vehicle GLBs (yellow_taxi, kolkata_bus, auto_rickshaw, two_wheeler, hand_pulled_cart, goods_truck) + IDM LHD Live Traffic (Traffic.tsx)
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import ktVehicles from './kolkataVehiclesData.json' with { type: 'json' };

export const NOISE_GLSL = `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
`;

function lin(hex) {
  const c = new T.Color(hex).convertSRGBToLinear();
  return [c.r, c.g, c.b];
}

function shade(c, k) {
  return [c[0] * k, c[1] * k, c[2] * k];
}

// =========================================================================
// 1. MITER-JOINED CONTINUOUS RIBBON ROADS & CONCRETE SIDEWALKS (Ground.tsx)
// =========================================================================
export function buildRibbonRoadsGeometry(roads, chunkCx, chunkCz, chunkSize, skipPred) {
  const pos = [];
  const col = [];
  const roadAttr = []; // u (0..1), distMeters, cls (0..2 road, 4 sidewalk), widthMeters
  const ASPHALT = [lin('#2b2c2e'), lin('#343538'), lin('#42403c'), lin('#4a4640')];
  const SIDEWALK = lin('#b4aea2');

  const addQuad = (p0, p1, p2, p3, y, u0, u1, d0, d1, c, cls, w) => {
    pos.push(p0[0], y, p0[1], p1[0], y, p1[1], p2[0], y, p2[1]);
    col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
    roadAttr.push(u0, d0, cls, w, u1, d0, cls, w, u1, d1, cls, w);
    pos.push(p0[0], y, p0[1], p2[0], y, p2[1], p3[0], y, p3[1]);
    col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
    roadAttr.push(u0, d0, cls, w, u1, d1, cls, w, u0, d1, cls, w);
  };

  const addRibbon = (ps, w, y, c, cls, emitCap = true, offsetDist = 0) => {
    const n = ps.length;
    if (n < 2) return;
    const norms = [];
    const dist = [0];
    for (let i = 0; i < n; i++) {
      if (i > 0) dist.push(dist[i - 1] + Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]));
      let inDx = 0, inDz = 0, inLen = 0;
      if (i > 0) {
        inDx = ps[i][0] - ps[i - 1][0]; inDz = ps[i][1] - ps[i - 1][1];
        inLen = Math.hypot(inDx, inDz);
        if (inLen > 0) { inDx /= inLen; inDz /= inLen; }
      }
      let outDx = 0, outDz = 0, outLen = 0;
      if (i < n - 1) {
        outDx = ps[i + 1][0] - ps[i][0]; outDz = ps[i + 1][1] - ps[i][1];
        outLen = Math.hypot(outDx, outDz);
        if (outLen > 0) { outDx /= outLen; outDz /= outLen; }
      }
      let avgDx, avgDz;
      if (i === 0) { avgDx = outDx; avgDz = outDz; }
      else if (i === n - 1) { avgDx = inDx; avgDz = inDz; }
      else {
        avgDx = inDx + outDx; avgDz = inDz + outDz;
        const l = Math.hypot(avgDx, avgDz);
        if (l > 0.01) { avgDx /= l; avgDz /= l; } else { avgDx = outDx; avgDz = outDz; }
      }
      let nx = -avgDz, nz = avgDx;
      if (i > 0 && i < n - 1 && outLen > 0) {
        const dot = -outDz * nx + outDx * nz;
        const miter = Math.max(0.7, Math.min(1.55, 1 / Math.max(0.28, dot)));
        nx *= miter; nz *= miter;
      }
      norms.push([nx, nz]);
    }

    const halfW = w * 0.5;
    for (let i = 0; i < n - 1; i++) {
      const mx = (ps[i][0] + ps[i + 1][0]) * 0.5, mz = (ps[i][1] + ps[i + 1][1]) * 0.5;
      if (Math.floor(mx / chunkSize) !== chunkCx || Math.floor(mz / chunkSize) !== chunkCz) continue;
      if (skipPred && skipPred(mx, mz)) continue;
      const p0L = [ps[i][0] + norms[i][0] * (offsetDist + halfW), ps[i][1] + norms[i][1] * (offsetDist + halfW)];
      const p0R = [ps[i][0] + norms[i][0] * (offsetDist - halfW), ps[i][1] + norms[i][1] * (offsetDist - halfW)];
      const p1L = [ps[i + 1][0] + norms[i + 1][0] * (offsetDist + halfW), ps[i + 1][1] + norms[i + 1][1] * (offsetDist + halfW)];
      const p1R = [ps[i + 1][0] + norms[i + 1][0] * (offsetDist - halfW), ps[i + 1][1] + norms[i + 1][1] * (offsetDist - halfW)];
      addQuad(p0L, p0R, p1R, p1L, y, 0, 1, dist[i], dist[i + 1], c, cls, w);
    }

    if (emitCap && cls <= 1) {
      for (const endIdx of [0, n - 1]) {
        const center = ps[endIdx];
        if (Math.floor(center[0] / chunkSize) !== chunkCx || Math.floor(center[1] / chunkSize) !== chunkCz) continue;
        if (skipPred && skipPred(center[0], center[1])) continue;
        const segments = 10;
        for (let s = 0; s < segments; s++) {
          const a0 = (s / segments) * Math.PI * 2, a1 = ((s + 1) / segments) * Math.PI * 2;
          pos.push(
            center[0], y, center[1],
            center[0] + Math.cos(a0) * halfW, y, center[1] + Math.sin(a0) * halfW,
            center[0] + Math.cos(a1) * halfW, y, center[1] + Math.sin(a1) * halfW
          );
          col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
          roadAttr.push(0.2, 0, cls, w, 0.2, 0, cls, w, 0.2, 0, cls, w);
        }
      }
    }
  };

  roads.forEach((r, idx) => {
    const ps = [];
    for (let i = 0; i < r.flat.length; i += 2) ps.push([r.flat[i], r.flat[i + 1]]);
    if (ps.length < 2) return;
    if (r.tier === 4) {
      addRibbon(ps, 3.0, 0.088, SIDEWALK, 4.0, false, 0);
      return;
    }
    const w = r.hw * 2;
    const jit = ((idx * 19) % 7) * 0.002;
    const yBase = r.tier === 0 ? 0.056 : r.tier === 1 ? 0.050 : r.tier === 2 ? 0.044 : 0.038;
    const baseCol = shade(ASPHALT[Math.min(3, r.tier)], 0.96 + ((idx * 13) % 5) * 0.015);
    addRibbon(ps, w, yBase + jit, baseCol, r.tier, r.tier <= 1, 0);
    // Built-in continuous paved concrete sidewalks along all major/collector roads!
    if (r.tier <= 1) {
      const swW = r.tier === 0 ? 3.0 : 2.1;
      for (const side of [-1, 1]) {
        addRibbon(ps, swW, 0.086, SIDEWALK, 4.0, false, side * (r.hw + swW * 0.5 + 0.14));
      }
    }
  });

  if (!pos.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('aRoad', new T.Float32BufferAttribute(roadAttr, 4));
  const nor = new Float32Array(pos.length);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return g;
}

export function makeRepoRibbonMaterial(scene) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.88, metalness: 0.02, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3,
  });
  m.customProgramCacheKey = () => 'newtownRepoRibbonV2';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRoad; varying vec4 vRoad; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad; vWPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vRoad; varying vec3 vWPos;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 c = diffuseColor.rgb;
          float vd = length(vViewPosition);
          float near = 1.0 - smoothstep(140.0, 780.0, vd);
          float across = abs(vRoad.x - 0.5);
          if (vRoad.z < 2.5) {
            c *= mix(0.92, 1.08, fbm(vWPos.xz * 0.15));
            float wheelL = smoothstep(0.08, 0.22, across) * (1.0 - smoothstep(0.28, 0.42, across));
            c *= 1.0 - 0.09 * wheelL * near;
            vec3 paint = vec3(0.93, 0.91, 0.86);
            float outerEdge = smoothstep(0.44, 0.455, across) * (1.0 - smoothstep(0.475, 0.49, across));
            c = mix(c, paint, outerEdge * near * 0.88);
            float dash = step(fract(vRoad.y / 9.0), 0.48);
            float centerDash = (1.0 - smoothstep(0.008, 0.016, across)) * dash;
            c = mix(c, paint, centerDash * near * 0.90);
            if (vRoad.w >= 13.0) {
              float lane2 = (1.0 - smoothstep(0.008, 0.016, abs(across - 0.22))) * dash;
              c = mix(c, paint, lane2 * near * 0.88);
            }
          } else if (vRoad.z > 3.5) {
            float slab = step(fract(vRoad.y / 1.6), 0.04);
            c = mix(c, c * 0.78, slab * near * 0.6);
            float curbEdge = 1.0 - smoothstep(0.06, 0.16, min(vRoad.x, 1.0 - vRoad.x));
            c = mix(c, vec3(0.22, 0.23, 0.25), curbEdge * near * 0.80);
          } else {
            c *= mix(0.90, 1.10, fbm(vWPos.xz * 0.22));
          }
          diffuseColor.rgb = c;
        }`);
  };
  scene.userData._repoRibbonMat = m;
  return m;
}

// =========================================================================
// 2. SCULPTED MULTI-CLUSTER TREE CANOPIES + MOTTLED FOLIAGE (Trees.tsx)
// =========================================================================
export function makeRepoTreeResources() {
  const h3 = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const blobs = [];
  const defs = [
    [0, 6.8, 0, 3.0, 1],
    [1.8, 5.8, 0.6, 2.2, 1],
    [-1.6, 6.0, -1.1, 2.3, 1],
    [0.2, 5.4, 1.8, 2.0, 0],
    [-0.4, 5.5, -2.0, 1.9, 0],
  ];
  for (const [x, y, z, rad, detail] of defs) {
    const g = new T.IcosahedronGeometry(rad, detail);
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const ox = Math.round(p.getX(i) * 100), oy = Math.round(p.getY(i) * 100), oz = Math.round(p.getZ(i) * 100);
      const k = 1 + (h3(ox + x, oy + y, oz + z) - 0.5) * 0.36;
      const vx = p.getX(i) * k, vy = p.getY(i) * k * 0.8, vz = p.getZ(i) * k;
      p.setXYZ(i, vx + x, vy + y, vz + z);
      const nn = new T.Vector3(vx + x * 0.6, vy + (y - 5.5) + rad * 0.3, vz + z * 0.6).normalize();
      n.setXYZ(i, nn.x, nn.y, nn.z);
      const t = T.MathUtils.clamp((vy + y - 3.6) / 6.0, 0, 1);
      const s = 0.38 + 0.76 * t + (h3(oz, ox, oy) - 0.5) * 0.12;
      col[i * 3] = s; col[i * 3 + 1] = s; col[i * 3 + 2] = s * 0.9;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    blobs.push(g);
  }
  const canopyGeo = mergeGeometries(blobs, false);
  blobs.forEach(b => b.dispose());

  const trunkGeo = new T.CylinderGeometry(0.16, 0.30, 4.9, 6, 1, true);
  trunkGeo.translate(0, 2.45, 0);

  const canopyMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 });
  canopyMat.customProgramCacheKey = () => 'newtownRepoCanopyV1';
  canopyMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvWPos = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\n#else\nvWPos = (modelMatrix * vec4(position, 1.0)).xyz;\n#endif'
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float vd = length(vViewPosition);
          float near = 1.0 - smoothstep(25.0, 140.0, vd);
          vec2 a = vWPos.xz + vWPos.y * vec2(0.71, -0.53);
          vec2 b = vWPos.zy * vec2(1.0, 1.3) + vWPos.x * 0.37;
          float clump = 0.5 * (vnoise(a * 0.9) + vnoise(b * 0.9));
          float leaf = 0.5 * (vnoise(a * 4.3) + vnoise(b * 4.3));
          float t = mix(clump, 0.55 * clump + 0.45 * leaf, near);
          diffuseColor.rgb *= mix(0.64, 1.30, smoothstep(0.25, 0.75, t));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.12, 0.65), smoothstep(0.62, 0.8, t) * 0.45);
        }`);
  };
  const trunkMat = new T.MeshStandardMaterial({ color: '#47392e', roughness: 0.96 });
  return { canopyGeo, canopyMat, trunkGeo, trunkMat };
}

// =========================================================================
// 3. ARCHITECTURAL WEATHERING & SHUTTER SHADER (Buildings.tsx)
// =========================================================================
export function makeRepoBuildingMaterial(scene) {
  const m = new T.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03,
    emissive: '#ffffff',
    emissiveIntensity: 0,
    side: T.DoubleSide,
  });
  m.customProgramCacheKey = () => 'newtownRepoBuildingsV1';
  m.onBeforeCompile = s => {
    const dusk = scene.userData.dusk ??= { value: 0 };
    s.uniforms.dusk = dusk;
    s.vertexShader = 'uniform float dusk;\n' + s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCell; attribute vec3 aInfo; varying vec2 vCell; varying vec3 vInfo; varying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell; vInfo = aInfo; vWPos = (modelMatrix * vec4(position, 1.0)).xyz; vWNrm = normalize(mat3(modelMatrix) * normal);');
    s.fragmentShader = 'uniform float dusk;\n' + s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vCell; varying vec3 vInfo; varying vec3 vWPos; varying vec3 vWNrm;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float winGlass = 0.0; float winLit = 0.0;
        {
          vec3 base = diffuseColor.rgb;
          float vd = length(vViewPosition);
          float kind = vInfo.y;
          float n1 = fbm(vWPos.xz * 0.07 + vWPos.y * 0.09 + vInfo.x);
          base *= mix(0.84, 1.10, n1);
          bool isWall = kind > 0.05 && kind < 3.5;
          if (abs(vWNrm.y) < 0.5) {
            float streak = vnoise(vec2(dot(vWPos.xz, vec2(0.83, 0.56)) * 1.6, vWPos.y * 0.16 + vInfo.x));
            base *= mix(0.82, 1.04, streak * streak);
            base *= mix(0.76, 1.0, smoothstep(0.0, 3.2, vWPos.y));
          }
          if (isWall && vInfo.z > 0.5 && gl_FrontFacing) {
            vec2 c = vCell; vec2 id = floor(c); vec2 f = fract(c);
            float nF = vInfo.z;
            vec2 fw = fwidth(c);
            float fade = (1.0 - smoothstep(260.0, 760.0, vd)) * (1.0 - smoothstep(0.32, 0.78, max(fw.x, fw.y)));
            if (c.y < nF) {
              float rr = hash21(id + floor(vInfo.x * 31.0));
              float rb = hash21(vec2(floor(vInfo.x * 13.0), 3.0));
              bool ground = id.y < 0.5;
              vec2 lo = vec2(0.27, 0.20), hi = vec2(0.73, 0.80);
              if (ground) { lo = vec2(0.12, 0.0); hi = vec2(0.88, 0.74); }
              vec2 e = smoothstep(lo - fw, lo + fw, f) * (1.0 - smoothstep(hi - fw, hi + fw, f));
              float msk = e.x * e.y;
              vec2 lo2 = lo - vec2(0.045, 0.05), hi2 = hi + vec2(0.045, 0.05);
              vec2 e2 = smoothstep(lo2 - fw, lo2 + fw, f) * (1.0 - smoothstep(hi2 - fw, hi2 + fw, f));
              float frame = e2.x * e2.y * (1.0 - msk);
              vec3 trim = mix(base * 1.22, vec3(0.88, 0.84, 0.76), 0.40);
              base = mix(base, trim, frame * fade * (ground ? 0.0 : 0.75));
              bool shut = rr < 0.46;
              bool lit = rr > (0.93 - dusk * 0.42);
              vec3 shutCol = mix(vec3(0.08, 0.20, 0.14), vec3(0.26, 0.16, 0.10), step(0.75, rb));
              float slats = 0.74 + 0.26 * step(0.5, fract(f.y * 12.0));
              vec3 fill = shut ? shutCol * slats : vec3(0.04, 0.055, 0.075);
              if (ground) {
                float gr = hash21(id + 7.0 + floor(vInfo.x * 5.0));
                fill = gr < 0.5 ? vec3(0.05, 0.045, 0.04) : mix(vec3(0.24, 0.26, 0.28), vec3(0.32, 0.18, 0.12), step(0.75, gr));
                shut = true;
              }
              base = mix(base, fill, msk * fade);
              float band = 1.0 - smoothstep(0.035, 0.035 + fw.y, f.y);
              base *= 1.0 - 0.14 * band * fade;
              winGlass = msk * fade * (shut ? 0.0 : 1.0);
              winLit = msk * fade * (lit && !ground ? 1.0 : 0.0);
            }
          }
          diffuseColor.rgb = base;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, winGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.36) * winLit * (0.25 + 1.15 * dusk);');
  };
  return m;
}

// =========================================================================
// 4. SIGNALIZED INTERSECTIONS, ZEBRA CROSSWALKS & KOLKATA BUS STANDS
// =========================================================================
export function createSignalsAndFacilities(scene, parentRoot, signals = [], facilities = [], makeSignMat, coarse = false) {
  const grp = new T.Group();
  grp.name = 'NewTownSignalsAndFacilities';
  parentRoot.add(grp);

  const poleMat = new T.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.55, metalness: 0.45 });
  const housingMat = new T.MeshStandardMaterial({ color: '#181a1d', roughness: 0.65, metalness: 0.30 });
  const backMat = new T.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.50, metalness: 0.20 });
  const stripeMat = new T.MeshStandardMaterial({ color: '#f2eee4', roughness: 0.90 });

  // Signal lens instances
  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  const dummy = new T.Object3D();

  const lensActive = {
    red: new T.MeshBasicMaterial({ color: '#ff2424' }),
    yel: new T.MeshBasicMaterial({ color: '#ffcc00' }),
    grn: new T.MeshBasicMaterial({ color: '#00ff66' }),
  };

  const sigStates = [];
  if (signals.length) {
    const postCount = signals.length;
    const mMast = new T.InstancedMesh(cylGeo, poleMat, postCount * 2);
    const mArm = new T.InstancedMesh(cylGeo, poleMat, postCount);
    const mBack = new T.InstancedMesh(boxGeo, backMat, postCount);
    const mHouse = new T.InstancedMesh(boxGeo, housingMat, postCount);
    const mRed = new T.InstancedMesh(cylGeo, lensActive.red, postCount);
    const mYel = new T.InstancedMesh(cylGeo, lensActive.yel, postCount);
    const mGrn = new T.InstancedMesh(cylGeo, lensActive.grn, postCount);
    const mZebra = new T.InstancedMesh(boxGeo, stripeMat, postCount * 8);
    let zi = 0;

    signals.forEach(([label, sx, sz, ang, w], i) => {
      const halfW = w * 0.5;
      const c = Math.cos(ang), s = Math.sin(ang);
      const nx = -s, nz = c;
      const mx = sx + nx * (halfW + 0.9), mz = sz + nz * (halfW + 0.9);
      dummy.position.set(mx, 3.2, mz); dummy.rotation.set(0, -ang, 0); dummy.scale.set(0.36, 6.4, 0.36); dummy.updateMatrix();
      mMast.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(mx, 0.2, mz); dummy.scale.set(0.68, 0.4, 0.68); dummy.updateMatrix();
      mMast.setMatrixAt(i * 2 + 1, dummy.matrix);

      const ax = sx + nx * (halfW * 0.35), az = sz + nz * (halfW * 0.35);
      dummy.position.set(ax, 6.1, az); dummy.rotation.set(0, -ang, Math.PI * 0.5); dummy.scale.set(0.24, halfW * 1.4, 0.24); dummy.updateMatrix();
      mArm.setMatrixAt(i, dummy.matrix);

      const hx = sx + nx * (halfW * 0.2), hz = sz + nz * (halfW * 0.2);
      dummy.position.set(hx, 5.25, hz); dummy.rotation.set(0, -ang, 0);
      dummy.scale.set(0.08, 2.05, 0.82); dummy.updateMatrix(); mBack.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(0.32, 1.82, 0.64); dummy.updateMatrix(); mHouse.setMatrixAt(i, dummy.matrix);

      sigStates.push({ hx, hz, ang, phaseOffset: (i * 5.7) % 28 });

      // Zebra crosswalk ahead of signal bar
      for (let z = -3.5; z <= 3.5; z++) {
        dummy.position.set(sx + c * 6.5 + nx * z * 1.55, 0.072, sz + s * 6.5 + nz * z * 1.55);
        dummy.rotation.set(0, -ang, 0);
        dummy.scale.set(3.2, 0.015, 0.68);
        dummy.updateMatrix();
        if (zi < postCount * 8) mZebra.setMatrixAt(zi++, dummy.matrix);
      }
    });
    for (const im of [mMast, mArm, mBack, mHouse, mZebra]) { im.instanceMatrix.needsUpdate = true; grp.add(im); }
    for (const im of [mRed, mYel, mGrn]) { im.frustumCulled = false; grp.add(im); }

    grp.userData.updateSignals = t => {
      for (let i = 0; i < sigStates.length; i++) {
        const st = sigStates[i];
        const cyc = (t + st.phaseOffset) % 28;
        const isGrn = cyc < 13, isYel = cyc >= 13 && cyc < 16, isRed = cyc >= 16;
        const put = (im, active, dy) => {
          if (!active) dummy.position.set(st.hx, -50, st.hz);
          else dummy.position.set(st.hx, 5.25 + dy, st.hz);
          dummy.rotation.set(0, -st.ang, Math.PI * 0.5);
          dummy.scale.set(0.38, 0.36, 0.38);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        };
        put(mRed, isRed, 0.58);
        put(mYel, isYel, 0.0);
        put(mGrn, isGrn, -0.58);
      }
      mRed.instanceMatrix.needsUpdate = true;
      mYel.instanceMatrix.needsUpdate = true;
      mGrn.instanceMatrix.needsUpdate = true;
    };
    grp.userData.updateSignals(0);
  }

  // Kolkata / New Town Bus Stand Terminuses + Bus Shelters + School/College Totem Portals
  const busBlue = new T.MeshStandardMaterial({ color: '#145ea8', roughness: 0.45, metalness: 0.18 });
  const busWhite = new T.MeshStandardMaterial({ color: '#eceff2', roughness: 0.42, metalness: 0.25 });
  const busGold = new T.MeshStandardMaterial({ color: '#eab308', roughness: 0.48 });
  const glassMat = new T.MeshStandardMaterial({ color: '#78b0c8', roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.65 });
  const benchWood = new T.MeshStandardMaterial({ color: '#a8693e', roughness: 0.78 });

  for (const [kind, name, fx, fz] of facilities) {
    if (kind === 'bus_station') {
      const stand = new T.Group();
      stand.position.set(fx, 0, fz);
      const curb = new T.Mesh(boxGeo, busGold);
      curb.position.set(0, 0.12, 0); curb.scale.set(22, 0.24, 9.5); stand.add(curb);
      for (const bx of [-7.0, 0, 7.0]) {
        const post = new T.Mesh(boxGeo, busWhite);
        post.position.set(bx, 2.2, -3.2); post.scale.set(0.35, 4.4, 0.35); stand.add(post);
      }
      const roof = new T.Mesh(boxGeo, busBlue);
      roof.position.set(0, 4.5, -1.2); roof.scale.set(21, 0.45, 5.4); stand.add(roof);
      const trim = new T.Mesh(boxGeo, busGold);
      trim.position.set(0, 4.82, 1.45); trim.scale.set(21.2, 0.28, 0.32); stand.add(trim);
      const back = new T.Mesh(boxGeo, glassMat);
      back.position.set(0, 2.2, -3.2); back.scale.set(19.5, 3.6, 0.12); stand.add(back);
      for (const bnx of [-5.2, 5.2]) {
        const b = new T.Mesh(boxGeo, benchWood);
        b.position.set(bnx, 0.56, -2.0); b.scale.set(4.0, 0.16, 0.9); stand.add(b);
      }
      if (makeSignMat) {
        const sign = new T.Mesh(new T.PlaneGeometry(14, 3.2), makeSignMat(name.toUpperCase(), 'KOLKATA BUS TERMINUS · AC-12 · VS-12 · DN-47 · KB-22', '#0d3f75', '#ffffff', '#facc15'));
        sign.position.set(0, 6.6, 0);
        stand.add(sign);
      }
      grp.add(stand);
    } else if (kind === 'bus_stop' && !coarse) {
      const stop = new T.Group();
      stop.position.set(fx, 0, fz);
      const post1 = new T.Mesh(boxGeo, busWhite);
      post1.position.set(-2.4, 1.6, 0); post1.scale.set(0.18, 3.2, 0.18); stop.add(post1);
      const post2 = new T.Mesh(boxGeo, busWhite);
      post2.position.set(2.4, 1.6, 0); post2.scale.set(0.18, 3.2, 0.18); stop.add(post2);
      const roof = new T.Mesh(boxGeo, busBlue);
      roof.position.set(0, 3.3, 0.6); roof.scale.set(6.2, 0.24, 2.6); stop.add(roof);
      const seat = new T.Mesh(boxGeo, benchWood);
      seat.position.set(0, 0.5, 0.2); seat.scale.set(3.2, 0.12, 0.65); stop.add(seat);
      if (makeSignMat) {
        const sm = new T.Mesh(new T.PlaneGeometry(6.2, 1.4), makeSignMat(name.toUpperCase(), 'WBTC / NEW TOWN BUS STOP', '#0e4b8a', '#ffffff', '#ffcf33'));
        sm.position.set(0, 4.3, 0.6);
        stop.add(sm);
      }
      grp.add(stop);
    } else if ((kind === 'school' || kind === 'college') && !coarse && makeSignMat) {
      const sMesh = new T.Mesh(new T.PlaneGeometry(14, 3.0), makeSignMat(name.toUpperCase(), kind === 'college' ? 'UNIVERSITY / COLLEGE CAMPUS · NEW TOWN' : 'SCHOOL CAMPUS · NEW TOWN', '#1d3247', '#ffffff', '#72e3a8'));
      sMesh.position.set(fx, 11.5, fz);
      grp.add(sMesh);
    } else if ((kind === 'hospital' || kind === 'market' || kind === 'police') && !coarse && makeSignMat) {
      const acc = kind === 'hospital' ? '#ff6b6b' : kind === 'police' ? '#63c5ff' : '#f5a623';
      const sub = kind === 'hospital' ? 'HOSPITAL & MEDICAL CENTRE · NEW TOWN' : kind === 'police' ? 'BIDHANNAGAR / NEW TOWN POLICE STATION' : 'NKDA MARKETPLACE · NEW TOWN';
      const sMesh = new T.Mesh(new T.PlaneGeometry(12, 2.6), makeSignMat(name.toUpperCase(), sub, '#1a222b', '#ffffff', acc));
      sMesh.position.set(fx, 9.5, fz);
      grp.add(sMesh);
    }
  }

  return grp;
}

// =========================================================================
// 5. ALL 6 BLENDER VEHICLE GLBs + IDM LHD LIVE TRAFFIC IN NEW TOWN (Traffic.tsx)
// =========================================================================
const VEHICLE_CONFIG = [
  { key: 'yellow_taxi',      maxHalfWidth: 0.86, wheelTuck: 0.12, scale: 1.0, len: 4.3, wid: 1.72, targetSpeed: 13.5, laneRole: 'mid' },
  { key: 'kolkata_bus',      maxHalfWidth: 1.23, wheelTuck: 0.22, scale: 1.0, len: 9.6, wid: 2.48, targetSpeed: 10.2, laneRole: 'kerb' },
  { key: 'auto_rickshaw',    maxHalfWidth: 0.68, wheelTuck: 0.08, scale: 1.0, len: 2.7, wid: 1.32, targetSpeed: 11.0, laneRole: 'mid' },
  { key: 'two_wheeler',      maxHalfWidth: 0.45, wheelTuck: 0.00, scale: 1.0, len: 1.8, wid: 0.78, targetSpeed: 14.5, laneRole: 'fast' },
  { key: 'hand_pulled_cart', maxHalfWidth: 0.75, wheelTuck: 0.00, scale: 1.0, len: 2.8, wid: 1.40, targetSpeed: 3.6,  laneRole: 'kerb' },
  { key: 'goods_truck',      maxHalfWidth: 1.20, wheelTuck: 0.24, scale: 1.0, len: 7.4, wid: 2.42, targetSpeed: 9.5,  laneRole: 'kerb' },
];

function extractMergedGeometry(rootGroup, { maxHalfWidth = 999, wheelTuck = 0 } = {}) {
  const geos = [];
  rootGroup.updateMatrixWorld(true);
  rootGroup.traverse(c => {
    if (!c.isMesh) return;
    const g = c.geometry.clone();
    g.applyMatrix4(c.matrixWorld);
    if (g.attributes.color_1) { g.setAttribute('color', g.attributes.color_1); g.deleteAttribute('color_1'); }
    if (!g.attributes.color) {
      const cols = new Float32Array(g.attributes.position.count * 3).fill(1);
      g.setAttribute('color', new T.BufferAttribute(cols, 3));
    }
    if (wheelTuck || maxHalfWidth < 999) {
      const pos = g.attributes.position;
      const col = g.attributes.color;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        const y = pos.getY(i);
        const r = col.getX(i), gv = col.getY(i), b = col.getZ(i);
        const isWheel = ((r < 0.25 && gv < 0.25 && b < 0.25) || Math.abs(x) > 0.6) && y < 1.05;
        if (isWheel && wheelTuck > 0) {
          if (x > 0.25) x = Math.max(0.25, x - wheelTuck);
          else if (x < -0.25) x = Math.min(-0.25, x + wheelTuck);
        }
        if (Math.abs(x) > maxHalfWidth) x = Math.sign(x) * maxHalfWidth;
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    }
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'color') g.deleteAttribute(name);
    }
    const nonIdx = g.index ? g.toNonIndexed() : g;
    if (g.index) g.dispose();
    geos.push(nonIdx);
  });
  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  geos.forEach(g => g.dispose());
  return merged;
}

async function decodeGzipGlb(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  let raw = bytes.buffer;
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('gzip');
    raw = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  }
  const loader = new GLTFLoader();
  return await new Promise((resolve, reject) => loader.parse(raw, '', resolve, reject));
}

export function createNewtownVehicleSystem(scene, parentRoot, drivableSegs, busStations = [], signals = [], coarse = false) {
  const vGrp = new T.Group();
  vGrp.name = 'NewTownRepoVehicles';
  parentRoot.add(vGrp);

  if (typeof document === 'undefined') return { update() {}, root: vGrp };

  const vehMat = new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.44, metalness: 0.28,
    emissive: new T.Color('#1c1914'), emissiveIntensity: 0.20,
  });
  const headMat = new T.MeshBasicMaterial({ color: '#fff9db' });
  const tailMat = new T.MeshBasicMaterial({ color: '#a81000' });
  const brakeMat = new T.MeshBasicMaterial({ color: '#ff0022' });
  const lightGeo = new T.BoxGeometry(0.18, 0.14, 0.12);

  // Filter substantial New Town arterials for smooth multi-agent LHD corridors
  const segs = drivableSegs.filter(s => Math.hypot(s.bx - s.ax, s.bz - s.az) >= 24);
  if (!segs.length) return { update() {}, root: vGrp };

  const agents = [];
  const totalAgents = coarse ? 90 : 210;
  const peersBySeg = new Map();

  for (let i = 0; i < totalAgents; i++) {
    const seg = segs[(i * 19 + (i % 7) * 11) % segs.length];
    const len = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
    const kindIdx = i % 10 < 3 ? 0 : i % 10 < 5 ? 2 : i % 10 < 7 ? 3 : i % 10 === 7 ? 1 : i % 10 === 8 ? 5 : 4;
    const cfg = VEHICLE_CONFIG[kindIdx];
    const dir = i % 2 === 0 ? 1 : -1;
    // Indian LHD: left of direction of travel -> (-dir * laneOffset) in standard atan2 normal
    const baseLane = cfg.laneRole === 'kerb' ? seg.hw * 0.65 : cfg.laneRole === 'fast' ? seg.hw * 0.22 : seg.hw * 0.44;
    const ag = {
      kindIdx, cfg, seg, len,
      s: ((i * 29.3) % Math.max(10, len - 6)) + 3,
      dir,
      laneOff: -dir * baseLane,
      targetLane: -dir * baseLane,
      speed: cfg.targetSpeed * (0.85 + (i % 5) * 0.06),
      targetSpeed: cfg.targetSpeed * (0.85 + (i % 5) * 0.06),
      braking: false,
    };
    agents.push(ag);
    let arr = peersBySeg.get(seg);
    if (!arr) peersBySeg.set(seg, (arr = []));
    arr.push(ag);
  }

  // Stationary authentic vehicles parked cleanly at New Town Bus Terminuses & landmarks
  const staticParked = [];
  for (let i = 0; i < busStations.length; i++) {
    const [, , bx, bz] = busStations[i];
    staticParked.push({ kindIdx: 1, x: bx - 5.5, z: bz + 3.2, ry: 0.14 });
    staticParked.push({ kindIdx: 0, x: bx + 6.5, z: bz + 4.2, ry: 0.14 });
    staticParked.push({ kindIdx: 2, x: bx + 11.2, z: bz + 4.4, ry: 0.18 });
  }

  const meshes = {};
  const maxPerType = totalAgents + staticParked.length;
  const maxLights = totalAgents * 2;
  let imHead = null, imTail = null, imBrake = null;
  let ready = false;

  Promise.all(
    VEHICLE_CONFIG.map(async cfg => {
      const b64 = ktVehicles[cfg.key];
      if (!b64) return null;
      const gltf = await decodeGzipGlb(b64);
      const geo = extractMergedGeometry(gltf.scene, cfg);
      if (!geo) return null;
      const im = new T.InstancedMesh(geo, vehMat, maxPerType);
      im.count = 0; im.frustumCulled = false; im.castShadow = !coarse; im.receiveShadow = true;
      vGrp.add(im);
      return [cfg.key, im];
    })
  ).then(pairs => {
    for (const pair of pairs) if (pair) meshes[pair[0]] = pair[1];
    imHead = new T.InstancedMesh(lightGeo, headMat, maxLights);
    imTail = new T.InstancedMesh(lightGeo, tailMat, maxLights);
    imBrake = new T.InstancedMesh(lightGeo, brakeMat, maxLights);
    for (const lm of [imHead, imTail, imBrake]) { lm.count = 0; lm.frustumCulled = false; vGrp.add(lm); }
    ready = true;
  }).catch(() => {});

  const dummy = new T.Object3D();
  const lDummy = new T.Object3D();

  function update(playerPos, dt = 0.016, time = 0) {
    if (!ready) return;
    const isDuskOrNight = (scene.userData.lightLevel || 0) > 0.15;
    vehMat.emissiveIntensity = isDuskOrNight ? 0.35 : 0.18;

    const counts = {};
    for (const cfg of VEHICLE_CONFIG) counts[cfg.key] = 0;
    let cHead = 0, cTail = 0, cBrake = 0;

    // Static terminal buses/taxis near camera
    for (const st of staticParked) {
      if ((st.x - playerPos.x) ** 2 + (st.z - playerPos.z) ** 2 > 420 * 420) continue;
      const cfg = VEHICLE_CONFIG[st.kindIdx];
      const im = meshes[cfg.key];
      if (!im || counts[cfg.key] >= maxPerType) continue;
      dummy.position.set(st.x, 0.09, st.z);
      dummy.rotation.set(0, st.ry, 0);
      dummy.scale.setScalar(cfg.scale);
      dummy.updateMatrix();
      im.setMatrixAt(counts[cfg.key]++, dummy.matrix);
    }

    // Moving LHD IDM agents along real New Town roads
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const s = a.seg;
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const fx = dx / a.len, fz = dz / a.len;
      const nx = -fz, nz = fx;

      // IDM Car-following clearance on same road segment
      let minClear = Infinity, leadSpd = a.targetSpeed;
      const peers = peersBySeg.get(s) || [];
      for (let j = 0; j < peers.length; j++) {
        const o = peers[j];
        if (o === a || o.dir !== a.dir) continue;
        if (Math.abs(o.laneOff - a.laneOff) < (a.cfg.wid + o.cfg.wid) * 0.5 + 0.35) {
          let dist = (o.s - a.s) * a.dir;
          if (dist < 0) dist += a.len;
          const clr = dist - (a.cfg.len + o.cfg.len) * 0.5;
          if (clr > 0 && clr < minClear) { minClear = clr; leadSpd = o.speed; }
        }
      }

      // Two-wheeler filtering around slower queues
      if (a.kindIdx === 3) {
        if (minClear < 7.5 && leadSpd < 5.5) a.targetLane = -a.dir * Math.max(0.8, a.seg.hw * 0.14);
        else if (minClear > 13) a.targetLane = -a.dir * a.seg.hw * 0.25;
      }
      a.laneOff = T.MathUtils.lerp(a.laneOff, a.targetLane, Math.min(1, dt * 3.0));

      let effTarget = a.targetSpeed;
      if (minClear < 14) {
        const safe = Math.max(0, minClear - 2.6) / 11.4;
        effTarget = Math.min(effTarget, leadSpd * 0.92 + safe * 4.5);
        if (minClear < 3.2) effTarget = 0;
      }
      a.braking = effTarget < a.speed - 0.8 || a.speed < 1.2;
      a.speed += T.MathUtils.clamp(effTarget - a.speed, -dt * 9.5, dt * 4.2);
      a.s += a.dir * a.speed * dt;
      if (a.s > a.len) a.s -= a.len;
      else if (a.s < 0) a.s += a.len;

      const wx = s.ax + fx * a.s + nx * a.laneOff;
      const wz = s.az + fz * a.s + nz * a.laneOff;
      const d2 = (wx - playerPos.x) ** 2 + (wz - playerPos.z) ** 2;
      if (d2 > 540 * 540) continue;

      const im = meshes[a.cfg.key];
      if (!im || counts[a.cfg.key] >= maxPerType) continue;
      const yaw = Math.atan2(fx * a.dir, fz * a.dir);
      dummy.position.set(wx, 0.09, wz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(a.cfg.scale);
      dummy.updateMatrix();
      im.setMatrixAt(counts[a.cfg.key]++, dummy.matrix);

      // Active headlights / brake lights when within 240m
      if (d2 < 240 * 240) {
        const hw = a.cfg.wid * 0.34, hl = a.cfg.len * 0.49;
        const cY = Math.cos(yaw), sY = Math.sin(yaw);
        for (const side of [-hw, hw]) {
          if (isDuskOrNight && cHead < maxLights) {
            lDummy.position.set(wx + side * cY + hl * sY, 0.72, wz - side * sY + hl * cY);
            lDummy.rotation.set(0, yaw, 0); lDummy.scale.setScalar(1); lDummy.updateMatrix();
            imHead.setMatrixAt(cHead++, lDummy.matrix);
          }
          const targetIm = a.braking ? imBrake : imTail;
          const cnt = a.braking ? cBrake : cTail;
          if (targetIm && cnt < maxLights) {
            lDummy.position.set(wx + side * cY - hl * sY, 0.78, wz - side * sY - hl * cY);
            lDummy.rotation.set(0, yaw, 0); lDummy.scale.set(a.braking ? 1.25 : 1, 1, 1); lDummy.updateMatrix();
            targetIm.setMatrixAt(cnt, lDummy.matrix);
            if (a.braking) cBrake++; else cTail++;
          }
        }
      }
    }

    for (const cfg of VEHICLE_CONFIG) {
      const im = meshes[cfg.key];
      if (!im) continue;
      im.count = counts[cfg.key];
      im.instanceMatrix.needsUpdate = true;
    }
    if (imHead) { imHead.count = cHead; imHead.instanceMatrix.needsUpdate = true; }
    if (imTail) { imTail.count = cTail; imTail.instanceMatrix.needsUpdate = true; }
    if (imBrake) { imBrake.count = cBrake; imBrake.instanceMatrix.needsUpdate = true; }
  }

  return { update, root: vGrp };
}
