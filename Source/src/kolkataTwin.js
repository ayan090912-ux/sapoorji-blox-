// Integrated Greater Kolkata 26 km x 26 km Digital Twin (adapted from anshulsinghrs/Kolkata_digital-Twin)
// Exact geodesic conformal transform (EPSG:32645 -> Game World) joins Howrah Bridge, Howrah Station (+ Live PIDS),
// Hooghly River & Ghats, Vidyasagar Setu, Victoria Memorial, CCU Airport, Salt Lake Stadium, Science City,
// Dakshineswar Temple, Nivedita Setu, 14,051 OSM buildings, 6,392 Kolkata roads & 6 Blender Kolkata vehicle GLBs
// seamlessly onto Sector V, New Town, Amity T_-9_10 & Shukhobrishti.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import ktData from './kolkataTwinData.json' with { type: 'json' };
import ktVehicles from './kolkataVehiclesData.json' with { type: 'json' };

export const KOLKATA_ATLAS_ROADS = ktData.atlas.roads || [];
export const KOLKATA_META = ktData.meta;

export const KOLKATA_BOUNDS = {
  minX: -32600,
  maxX: 2400,
  minZ: -11800,
  maxZ: 18500,
};

const M = ktData.meta;
const SC = M.center.scale || 1.119783;
const WATER_Y = -4.2 * SC;
const DECK_Y = 7.0 * SC;

export const KOLKATA_HEROES = [
  {
    name: 'Howrah Bridge (Rabindra Setu)',
    x: M.bridge.cx,
    z: M.bridge.cz,
    kind: 'place',
    heroKind: 'gate',
    ntKind: 'transit',
    description: '457m balanced-cantilever steel truss icon spanning the Hooghly River with 8 lanes of mixed Kolkata traffic.',
  },
  {
    name: 'Howrah Junction Station',
    x: M.stationPids.pos[0],
    z: M.stationPids.pos[1],
    kind: 'place',
    heroKind: 'transit',
    ntKind: 'transit',
    description: 'Eastern & South Eastern Railway historic red-brick terminus with 23 platforms, live PIDS board & articulated WAP-7/EMU trains.',
  },
  {
    name: 'Victoria Memorial',
    x: M.victoria.pos[0],
    z: M.victoria.pos[1],
    kind: 'place',
    heroKind: 'civic',
    ntKind: 'civic',
    description: 'Makrana marble monument in the Maidan featuring central ribbed dome, corner chhatris & landscaped lawns.',
  },
  {
    name: 'Vidyasagar Setu',
    x: M.vidyasagar.pos[0],
    z: M.vidyasagar.pos[1],
    kind: 'place',
    heroKind: 'gate',
    ntKind: 'transit',
    description: '2nd Hooghly Bridge — 127m twin A-frame steel pylons with fan cable stays spanning south Hooghly.',
  },
  {
    name: 'Salt Lake Stadium',
    x: M.stadium.pos[0],
    z: M.stadium.pos[1],
    kind: 'place',
    heroKind: 'civic',
    ntKind: 'civic',
    description: 'Yuva Bharati Krirangan oval bowl stadium & 4 tall floodlight masts in Bidhannagar.',
  },
  {
    name: 'Science City Kolkata',
    x: M.scienceCity.pos[0],
    z: M.scienceCity.pos[1],
    kind: 'place',
    heroKind: 'civic',
    ntKind: 'civic',
    description: 'Iconic geodesic Space Theatre dome & convention plaza at the EM Bypass junction.',
  },
  {
    name: 'Netaji Subhas Int\'l Airport (CCU)',
    x: M.airportAtc.pos[0],
    z: M.airportAtc.pos[1],
    kind: 'place',
    heroKind: 'transit',
    ntKind: 'transit',
    description: 'Kolkata International Airport — 65m ATC tower, parallel 01L/19R & 01R/19L runways and apron jets.',
  },
  {
    name: 'Dakshineswar Kali Temple',
    x: M.dakshineswar.pos[0],
    z: M.dakshineswar.pos[1],
    kind: 'place',
    heroKind: 'civic',
    ntKind: 'civic',
    description: '1855 navaratna terracotta riverfront temple complex beside Nivedita Setu.',
  },
].map(h => ({
  ...h,
  w: 44,
  d: 44,
  a: 0,
  floors: 6,
  bhk: 2,
  perFloor: 4,
  t: 3,
  family: 'Kolkata · ' + h.name,
  gameName: h.name,
  cluster: false,
}));

// Shared GLSL procedural noise
const NOISE_GLSL = `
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

// Precompute collision structures populated once data unpacks
const KT_CELL = 64;
const ktGrid = new Map();
let riverPolyPts = [];
let riverBB = { minX: 0, maxX: -1, minZ: 0, maxZ: -1 };
let ktDataUnpacked = null;

function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function inPolyPts(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function toPtsFlat(flat) {
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
  return out;
}

// Howrah Bridge geometric deck elevation function (matches Bridge geometry exactly!)
const HB_HALF_MAIN = 228.6 * SC;
const HB_ANCHOR = 99 * SC;
const HB_TIP = 91.44 * SC;
const HB_END = HB_HALF_MAIN + HB_ANCHOR;
const HB_ZT = 11.6 * SC;
const HB_ROAD_HALF = 10.4 * SC;
const HB_WALK = 4.6 * SC;
const HB_PANEL = 15.24 * SC;
const HB_TOWER_H = 85 * SC;
const HB_S_START = -332 * SC;
const HB_S_END = 352 * SC;

function hbRoadCenterZ(sKm) {
  if (sKm <= 275.0) return 0;
  if (sKm <= 302.4) { const t = (sKm - 275.0) / (302.4 - 275.0); return 5.4 * (t * t * (3 - 2 * t)); }
  if (sKm <= 322.2) { const t = (sKm - 302.4) / (322.2 - 302.4); return 5.4 + (33.4 - 5.4) * (t * t * (3 - 2 * t)); }
  if (sKm <= 337.2) { const t = (sKm - 322.2) / (337.2 - 322.2); return 33.4 + (58.2 - 33.4) * (t * t * (3 - 2 * t)); }
  if (sKm <= 352.0) { const t = (sKm - 337.2) / (352.0 - 337.2); return 58.2 + (88.0 - 58.2) * (t * t * (3 - 2 * t)); }
  return 88.0;
}

function hbDeckY(s) {
  if (s >= -HB_HALF_MAIN && s <= HB_HALF_MAIN) {
    return DECK_Y + 2.6 * SC * (1 - (s / HB_HALF_MAIN) ** 2);
  }
  const limit = 336 * SC;
  const t = Math.min(1, Math.max(0, (Math.abs(s) - HB_HALF_MAIN) / (limit - HB_HALF_MAIN)));
  return T.MathUtils.lerp(DECK_Y, 0.14 * SC, t * t * (3 - 2 * t));
}

function toBridgeLocal(x, z) {
  const dx = x - M.bridge.cx, dz = z - M.bridge.cz;
  const bx = M.bridge.dx, bz = M.bridge.dz;
  const s = dx * bx + dz * bz;
  const l = -dx * bz + dz * bx;
  return [s, l];
}

export function onKolkataBridge(x, z) {
  if (Math.abs(x - M.bridge.cx) > 520 || Math.abs(z - M.bridge.cz) > 520) return null;
  const [s, l] = toBridgeLocal(x, z);
  if (s < HB_S_START - 8 || s > HB_S_END + 18) return null;
  const zc = hbRoadCenterZ(s / SC) * SC;
  if (Math.abs(l - zc) <= (HB_ROAD_HALF + HB_WALK + 2.0) || (s >= 275 * SC && s <= 358 * SC && l >= -18 * SC && l <= zc + 16 * SC)) {
    return hbDeckY(s);
  }
  return null;
}

export function kolkataGroundAt(x, z) {
  const hb = onKolkataBridge(x, z);
  if (hb !== null) return hb;
  return null;
}

export function inHooghlyRiver(x, z) {
  if (!riverPolyPts.length) return false;
  if (x < riverBB.minX || x > riverBB.maxX || z < riverBB.minZ || z > riverBB.maxZ) return false;
  if (onKolkataBridge(x, z) !== null) return false;
  // Also allow walking across Vidyasagar Setu & Nivedita Setu decks
  if (Math.hypot(x - M.vidyasagar.pos[0], z - M.vidyasagar.pos[1]) < 460) {
    const a = M.vidyasagar.rot;
    const dx = x - M.vidyasagar.pos[0], dz = z - M.vidyasagar.pos[1];
    const l = Math.abs(dx * Math.sin(a) + dz * Math.cos(a));
    if (l < 19) return false;
  }
  if (Math.hypot(x - M.nivedita.pos[0], z - M.nivedita.pos[1]) < 480) {
    const a = M.nivedita.rot;
    const dx = x - M.nivedita.pos[0], dz = z - M.nivedita.pos[1];
    const l = Math.abs(dx * Math.sin(a) + dz * Math.cos(a));
    if (l < 18) return false;
  }
  return inPolyPts(x, z, riverPolyPts);
}

export function kolkataHit(x, z, r = 0.65) {
  if (x > -8450 && x < 2200 && z > -4120 && z < 3420) return false;
  if (inHooghlyRiver(x, z)) return true;
  if (!ktGrid.size) return false;
  const list = ktGrid.get(Math.floor(x / KT_CELL) + ':' + Math.floor(z / KT_CELL));
  if (!list) return false;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (x < b.minX - r || x > b.maxX + r || z < b.minZ - r || z > b.maxZ + r) continue;
    if (inPolyPts(x, z, b.outer) && !(b.holes && b.holes.some(h => inPolyPts(x, z, h)))) return true;
  }
  return false;
}

// ============================================================================
// 2D MAP & RADAR RENDERER FOR COMPLETE GREATER KOLKATA (Instant startup vectors)
// ============================================================================
export function drawKolkataTwinAtlas(g, cx, cz, k, isMini, halfW, halfH) {
  const A = ktData.atlas;
  const x0 = cx - halfW, x1 = cx + halfW, z0 = cz - halfH, z1 = cz + halfH;

  // Land tint outside New Town so Greater Kolkata reads cleanly against the sea/river
  g.save();
  g.fillStyle = isMini ? '#525b4f' : '#141a17';
  g.beginPath();
  g.rect(KOLKATA_BOUNDS.minX, KOLKATA_BOUNDS.minZ, KOLKATA_BOUNDS.maxX - KOLKATA_BOUNDS.minX, KOLKATA_BOUNDS.maxZ - KOLKATA_BOUNDS.minZ);
  g.fill();

  // Parks (Maidan, Salt Lake Parks, Rabindra Sarobar, Eco Park NW)
  if (A.parks?.length) {
    g.fillStyle = isMini ? '#5c7254' : '#1b3123';
    for (const pk of A.parks) {
      if (pk.length < 6) continue;
      g.beginPath();
      for (let i = 0; i < pk.length; i += 2) {
        if (i === 0) g.moveTo(pk[i], pk[i + 1]); else g.lineTo(pk[i], pk[i + 1]);
      }
      g.closePath();
      g.fill();
    }
  }

  // Hooghly River polygon
  if (A.river?.length >= 6) {
    g.fillStyle = isMini ? '#5b5241' : '#264454';
    g.beginPath();
    for (let i = 0; i < A.river.length; i += 2) {
      if (i === 0) g.moveTo(A.river[i], A.river[i + 1]); else g.lineTo(A.river[i], A.river[i + 1]);
    }
    g.closePath();
    g.fill();
    if (!isMini) {
      g.strokeStyle = 'rgba(130, 195, 220, 0.25)';
      g.lineWidth = Math.max(4, 2 / k);
      g.stroke();
    }
  }

  // Kolkata Railway Corridors (Howrah Junction & Sealdah)
  if (!isMini && A.rails?.length) {
    g.strokeStyle = '#756f66';
    g.lineWidth = Math.max(3, 1.4 / k);
    for (const rl of A.rails) {
      if (rl.length < 4) continue;
      g.beginPath();
      for (let i = 0; i < rl.length; i += 2) {
        if (i === 0) g.moveTo(rl[i], rl[i + 1]); else g.lineTo(rl[i], rl[i + 1]);
      }
      g.stroke();
    }
  }

  // Major Kolkata Arterials
  if (A.roads?.length) {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = isMini ? '#c7c3b8' : '#bfa05d';
    g.lineWidth = Math.max(14, 3.2 / k);
    for (const rd of A.roads) {
      // Quick bbox cull
      const rx = rd[0], rz = rd[1];
      if ((rx < x0 - 4000 && rd[rd.length - 2] < x0 - 4000) || (rx > x1 + 4000 && rd[rd.length - 2] > x1 + 4000)) continue;
      if ((rz < z0 - 4000 && rd[rd.length - 1] < z0 - 4000) || (rz > z1 + 4000 && rd[rd.length - 1] > z1 + 4000)) continue;
      g.beginPath();
      for (let i = 0; i < rd.length; i += 2) {
        if (i === 0) g.moveTo(rd[i], rd[i + 1]); else g.lineTo(rd[i], rd[i + 1]);
      }
      g.stroke();
    }
  }

  // Howrah Bridge, Vidyasagar Setu & Nivedita Setu Span Icons on Map
  for (const [bx, bz, dx, dz, len, col] of [
    [M.bridge.cx, M.bridge.cz, M.bridge.dx, M.bridge.dz, 760, '#f4d17a'],
    [M.vidyasagar.pos[0], M.vidyasagar.pos[1], Math.cos(M.vidyasagar.rot), -Math.sin(M.vidyasagar.rot), 860, '#72c4ff'],
    [M.nivedita.pos[0], M.nivedita.pos[1], Math.cos(M.nivedita.rot), -Math.sin(M.nivedita.rot), 880, '#72c4ff'],
  ]) {
    g.strokeStyle = col;
    g.lineWidth = Math.max(20, 4.5 / k);
    g.beginPath();
    g.moveTo(bx - dx * len * 0.5, bz - dz * len * 0.5);
    g.lineTo(bx + dx * len * 0.5, bz + dz * len * 0.5);
    g.stroke();
  }

  // CCU Airport Runways on Map
  for (const [ra, rb] of M.runways) {
    g.strokeStyle = '#9aa8b4';
    g.lineWidth = Math.max(38, 7 / k);
    g.beginPath();
    g.moveTo(ra[0], ra[1]);
    g.lineTo(rb[0], rb[1]);
    g.stroke();
  }

  // District Labels across Greater Kolkata when zoomed out
  if (!isMini && k < 0.28) {
    g.font = `800 ${Math.round(14 / k)}px -apple-system,system-ui,sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (const [label, lx, lz] of [
      ['HOWRAH JUNCTION', M.stationPids.pos[0] - 800, M.stationPids.pos[1]],
      ['HOOGHLY RIVER', M.bridge.cx, M.bridge.cz - 1100],
      ['BBD BAG · ESPLANADE', M.bridge.cx + 2200, M.bridge.cz + 1800],
      ['VICTORIA MEMORIAL · MAIDAN', M.victoria.pos[0], M.victoria.pos[1] - 900],
      ['SALT LAKE STADIUM', M.stadium.pos[0], M.stadium.pos[1]],
      ['SCIENCE CITY', M.scienceCity.pos[0], M.scienceCity.pos[1]],
      ['CCU AIRPORT (DUM DUM)', M.airportAtc.pos[0], M.airportAtc.pos[1]],
      ['DAKSHINESWAR', M.dakshineswar.pos[0], M.dakshineswar.pos[1]],
    ]) {
      g.fillText(label, lx, lz);
    }
  }
  g.restore();
}

// ============================================================================
// ASYNC GZIP DECODER & THREE.JS GEOMETRY BUILDERS
// ============================================================================
async function decodeGzB64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('gzip');
    return new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  }
  return bytes.buffer;
}

function lin(hex) {
  const c = new T.Color(hex);
  return [c.r, c.g, c.b];
}

function shade(c, k) {
  return [c[0] * k, c[1] * k, c[2] * k];
}

function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class MeshBuf {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  tri(a, b, c, n, col) {
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.nor.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.col.push(col[0], col[1], col[2], col[0], col[1], col[2], col[0], col[1], col[2]);
  }
  quad(a, b, c, d, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / nl, ny / nl, nz / nl];
    this.tri(a, b, c, n, col);
    this.tri(a, c, d, n, col);
  }
  box(cx, cy, cz, sx, sy, sz, col, ry = 0) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const p = [
      P(-hx, -hy, -hz), P(hx, -hy, -hz), P(hx, -hy, hz), P(-hx, -hy, hz),
      P(-hx, hy, -hz),  P(hx, hy, -hz),  P(hx, hy, hz),  P(-hx, hy, hz),
    ];
    this.quad(p[3], p[2], p[6], p[7], col);
    this.quad(p[1], p[0], p[4], p[5], col);
    this.quad(p[2], p[1], p[5], p[6], col);
    this.quad(p[0], p[3], p[7], p[4], col);
    this.quad(p[7], p[6], p[5], p[4], shade(col, 1.04));
    this.quad(p[0], p[1], p[2], p[3], shade(col, 0.85));
  }
  bar(a, b, thickY, thickW, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    let px = -dz, py = 0, pz = dx;
    let pl = Math.hypot(px, pz);
    if (pl < 1e-4) { px = 1; py = 0; pz = 0; } else { px /= pl; pz /= pl; }
    const tx = dx / len, ty = dy / len, tz = dz / len;
    const ux = ty * pz - tz * py, uy = tz * px - tx * pz, uz = tx * py - ty * px;
    const hw = thickW * 0.5, hh = thickY * 0.5;
    const off = (pt, k, m) => [pt[0] + px * k + ux * m, pt[1] + py * k + uy * m, pt[2] + pz * k + uz * m];
    const a0 = off(a, -hw, -hh), a1 = off(a, hw, -hh), a2 = off(a, hw, hh), a3 = off(a, -hw, hh);
    const b0 = off(b, -hw, -hh), b1 = off(b, hw, -hh), b2 = off(b, hw, hh), b3 = off(b, -hw, hh);
    this.quad(a0, a1, b1, b0, col);
    this.quad(a2, a3, b3, b2, shade(col, 1.03));
    this.quad(a3, a0, b0, b3, shade(col, 0.96));
    this.quad(a1, a2, b2, b1, shade(col, 0.96));
  }
  prism(cx, cz, r, y0, y1, sides, col) {
    const bot = [], top = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      bot.push([x, y0, z]);
      top.push([x, y1, z]);
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.quad(bot[i], bot[j], top[j], top[i], col);
    }
    const cTop = [cx, y1, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.tri(top[i], top[j], cTop, [0, 1, 0], shade(col, 1.05));
    }
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// ---------- 1. KOLKATA BUILDINGS WITH FACADE SHADER & ROOFTOP WATER TANKS ----------
const WALLS = [
  ['#dcc588', 9], ['#d0b473', 8], ['#e6d5a4', 6],
  ['#bf9450', 6], ['#b08548', 4],
  ['#ab6a4e', 5], ['#985a45', 3], ['#bd8364', 3],
  ['#d9d2c1', 12], ['#c9c2b1', 10], ['#e3dccd', 7],
  ['#c79d8c', 3], ['#a0b1a5', 2], ['#95a6b0', 1.5],
  ['#a09a8e', 8], ['#8b867c', 6],
];
const WALL_TOTAL = WALLS.reduce((a, w) => a + w[1], 0);
const WALL_LIN = WALLS.map(w => lin(w[0]));
const ROOFS = ['#8d877d', '#78736b', '#9b9388', '#69655f', '#a59c8e', '#847a6c'].map(lin);
const ROOF_TILE = ['#a3583b', '#8f4c35', '#b06a45'].map(lin);
const ROOF_TIN = ['#8b9092', '#7a6657', '#9aa0a0', '#6f7577', '#8a5c44'].map(lin);
const BRICK = lin('#9a3e2c');
const TANK_COLS = [lin('#1d1e20'), lin('#26282b'), lin('#2b3a4a'), lin('#d9d5c8')];
const K_WALL = 0, K_ROOF = 1, K_BLANK = 2, K_RIDGED = 3, K_STATION = 4;

function buildKolkataBuildingsGeometry(data, coarse) {
  const pos = [], nor = [], col = [], cell = [], info = [];
  const pushV = (x, y, z, nx, ny, nz, c, u, vv, seed, kind, floors) => {
    pos.push(x, y, z); nor.push(nx, ny, nz); col.push(c[0], c[1], c[2]); cell.push(u, vv); info.push(seed, kind, floors);
  };
  const emitWalls = (ring, y0, y1, floorsTop, c, seed, kind, bayW, nFloors) => {
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz);
      if (len < 0.08) continue;
      const nx = dz / len, nz = -dx / len;
      const bays = len < 1.6 || kind === K_BLANK ? 0 : Math.max(1, Math.round(len / bayW));
      const k = bays === 0 && kind !== K_BLANK ? K_BLANK : kind;
      const vTop = (nFloors * (y1 - y0)) / Math.max(0.01, floorsTop - y0);
      const s = seed + i * 0.137;
      pushV(p[0], y0, p[1], nx, 0, nz, c, 0, 0, s, k, nFloors);
      pushV(q[0], y1, q[1], nx, 0, nz, c, bays, vTop, s, k, nFloors);
      pushV(q[0], y0, q[1], nx, 0, nz, c, bays, 0, s, k, nFloors);
      pushV(p[0], y0, p[1], nx, 0, nz, c, 0, 0, s, k, nFloors);
      pushV(p[0], y1, p[1], nx, 0, nz, c, 0, vTop, s, k, nFloors);
      pushV(q[0], y1, q[1], nx, 0, nz, c, bays, vTop, s, k, nFloors);
    }
  };
  const emitRoof = (outer, holes, y, c, seed, kind) => {
    const contour = outer.map(p => new T.Vector2(p[0], p[1]));
    const hs = holes.map(h => h.map(p => new T.Vector2(p[0], p[1])));
    let faces;
    try { faces = T.ShapeUtils.triangulateShape(contour, hs); } catch { return; }
    const all = outer.concat(...holes);
    for (const f of faces) {
      let [i0, i1, i2] = f;
      const a = all[i0], b = all[i1], cc = all[i2];
      if (!a || !b || !cc) continue;
      if ((b[1] - a[1]) * (cc[0] - a[0]) - (b[0] - a[0]) * (cc[1] - a[1]) < 0) [i1, i2] = [i2, i1];
      for (const idx of [i0, i1, i2]) pushV(all[idx][0], y, all[idx][1], 0, 1, 0, c, 0, 0, seed, kind, 0);
    }
  };
  const emitBox = (cx, cz, y0, y1, hx, hz, rot, c, seed) => {
    const co = Math.cos(rot), si = Math.sin(rot);
    const ring = [[-hx, -hz], [-hx, hz], [hx, hz], [hx, -hz]].map(([x, z]) => [cx + x * co - z * si, cz + x * si + z * co]);
    if (polyArea(ring) < 0) ring.reverse();
    emitWalls(ring, y0, y1, y1, c, seed, K_BLANK, 3, 1);
    emitRoof(ring, [], y1, shade(c, 0.9), seed, K_BLANK);
  };
  const emitPrism = (cx, cz, r, y0, y1, c, seed) => {
    const ring = [];
    for (let i = 0; i < 8; i++) ring.push([cx + Math.cos((i / 8) * Math.PI * 2) * r, cz + Math.sin((i / 8) * Math.PI * 2) * r]);
    if (polyArea(ring) < 0) ring.reverse();
    emitWalls(ring, y0, y1, y1, c, seed, K_BLANK, 3, 1);
    emitRoof(ring, [], y1, shade(c, 1.15), seed, K_BLANK);
  };

  for (const bd of data.buildings) {
    const r = seededRng(bd.id);
    let outer = toPtsFlat(bd.p);
    const A = polyArea(outer);
    if (A < 0) outer = outer.slice().reverse();
    const holes = (bd.holes || []).map(h => {
      const hp = toPtsFlat(h);
      return polyArea(hp) > 0 ? hp.reverse() : hp;
    });
    const area = Math.abs(A);
    const seed = r() * 100;
    const h = bd.h;

    if (bd.k === 1) {
      emitWalls(outer, 0, h + 1.2, h, BRICK, seed, K_STATION, 5.2, 4);
      for (const hh of holes) emitWalls(hh, 0, h + 1.2, h, BRICK, seed, K_STATION, 5.2, 4);
      emitRoof(outer, holes, h, lin('#7d8183'), seed, K_RIDGED);
      continue;
    }
    if (bd.k === 2) {
      const tin = ROOF_TIN[Math.floor(r() * ROOF_TIN.length)];
      emitWalls(outer, 0, h, h, lin('#8a8377'), seed, K_BLANK, 4, 1);
      emitRoof(outer, holes, h, tin, seed, K_RIDGED);
      continue;
    }

    let t = r() * WALL_TOTAL, wi = 0;
    for (; wi < WALLS.length - 1; wi++) { t -= WALLS[wi][1]; if (t <= 0) break; }
    const wc = shade(WALL_LIN[wi], 0.86 + r() * 0.24);
    const low = h < 8.5 * SC && area < 180;
    const rc = low && r() < 0.45 ? ROOF_TILE[Math.floor(r() * 3)] : low && r() < 0.35 ? ROOF_TIN[Math.floor(r() * 5)] : ROOFS[Math.floor(r() * ROOFS.length)];
    const floorH = (3.0 + r() * 0.5) * SC;
    const nFloors = Math.max(1, Math.round((h - 0.4) / floorH));
    const bayW = (2.5 + r() * 1.1) * SC;
    const parapet = area > 30 && h > 5 * SC ? (0.7 + r() * 0.5) * SC : 0;
    emitWalls(outer, 0, h + parapet, h, wc, seed, K_WALL, bayW, nFloors);
    for (const hh of holes) emitWalls(hh, 0, h + parapet, h, wc, seed + 3, K_WALL, bayW, nFloors);
    emitRoof(outer, holes, h, shade(rc, 0.9 + r() * 0.2), seed, K_ROOF);

    // Rooftop stairhead cabins & black/blue cylindrical Sintex tanks
    if (!coarse && area > 75 && h > 7 * SC) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const p of outer) {
        if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
        if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1];
      }
      const inside = (x, z, m) => {
        for (const [ox, oz] of [[-m, -m], [m, -m], [m, m], [-m, m], [0, 0]]) {
          if (!inPolyPts(x + ox, z + oz, outer)) return false;
          for (const hh of holes) if (inPolyPts(x + ox, z + oz, hh)) return false;
        }
        return true;
      };
      const pick = m => {
        for (let k = 0; k < 8; k++) {
          const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
          if (inside(x, z, m)) return [x, z];
        }
        return null;
      };
      const rot = Math.atan2(outer[1][1] - outer[0][1], outer[1][0] - outer[0][0]);
      if (r() < 0.72) {
        const p = pick(2.5);
        if (p) emitBox(p[0], p[1], h, h + 2.7, 1.7, 1.9, rot, shade(wc, 0.92), seed);
      }
      const nt = area > 450 ? 2 : 1;
      for (let k = 0; k < nt; k++) {
        if (r() < 0.28) continue;
        const p = pick(1.6);
        if (!p) continue;
        const stand = 0.6 + r() * 1.4, rad = 0.75 + r() * 0.4;
        emitBox(p[0], p[1], h, h + stand, rad * 0.9, rad * 0.9, rot, lin('#6d665c'), seed);
        emitPrism(p[0], p[1], rad, h + stand, h + stand + 1.6, TANK_COLS[r() < 0.72 ? (r() < 0.5 ? 0 : 1) : 2], seed);
      }
    }
  }

  // Howrah Station red-brick square corner clock towers + pyramid roofs
  const station = data.buildings.filter(x => x.k === 1).sort((a, c) => c.p.length - a.p.length)[0];
  if (station) {
    let ring = toPtsFlat(station.p);
    if (polyArea(ring) < 0) ring = ring.slice().reverse();
    const n = ring.length;
    const cands = [];
    for (let i = 0; i < n; i++) {
      const a = ring[(i + n - 1) % n], p = ring[i], c = ring[(i + 1) % n];
      const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(c[0] - p[0], c[1] - p[1]);
      const cross = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]);
      const dot = ((p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1])) / (l1 * l2 || 1);
      if (cross > 0 && Math.abs(dot) < 0.45 && l1 > 9 && l2 > 9) {
        cands.push({ p, rot: Math.atan2(c[1] - p[1], c[0] - p[0]), dBridge: Math.hypot(p[0] - M.bridge.cx, p[1] - M.bridge.cz) });
      }
    }
    cands.sort((x, y) => x.dBridge - y.dBridge);
    const used = [];
    for (const cd of cands) {
      if (used.length >= 8) break;
      if (used.some(u => Math.hypot(u[0] - cd.p[0], u[1] - cd.p[1]) < 28)) continue;
      used.push(cd.p);
      const [x, z] = cd.p, top = station.h + 13;
      const sq = [[-5.5, -5.5], [-5.5, 5.5], [5.5, 5.5], [5.5, -5.5]].map(([u, w]) => [
        x + u * Math.cos(cd.rot) - w * Math.sin(cd.rot),
        z + u * Math.sin(cd.rot) + w * Math.cos(cd.rot),
      ]);
      if (polyArea(sq) < 0) sq.reverse();
      emitWalls(sq, 0, top, top, BRICK, 77, K_STATION, 5, 6);
      emitBox(x, z, top, top + 1.0, 6.2, 6.2, cd.rot, lin('#d8c9a8'), 1);
      const cap = lin('#7a3b2c');
      const apex = [x, top + 9.2, z];
      for (let i = 0; i < 4; i++) {
        const p = sq[i], q = sq[(i + 1) % 4];
        const e1 = new T.Vector3(q[0] - p[0], 0, q[1] - p[1]);
        const e2 = new T.Vector3(apex[0] - p[0], apex[1] - (top + 1), apex[2] - p[1]);
        const nn = e2.cross(e1).normalize();
        pushV(p[0], top + 1, p[1], nn.x, nn.y, nn.z, cap, 0, 0, 1, K_BLANK, 0);
        pushV(apex[0], apex[1], apex[2], nn.x, nn.y, nn.z, cap, 0, 0, 1, K_BLANK, 0);
        pushV(q[0], top + 1, q[1], nn.x, nn.y, nn.z, cap, 0, 0, 1, K_BLANK, 0);
      }
    }
  }

  for (const pf of data.platforms) {
    let ring = toPtsFlat(pf);
    if (polyArea(ring) < 0) ring = ring.reverse();
    emitWalls(ring, 0, 1.0, 1.0, lin('#8f8a80'), 5, K_BLANK, 4, 1);
    emitRoof(ring, [], 1.0, lin('#9a958a'), 5, K_BLANK);
    emitWalls(ring, 5.2, 5.7, 5.7, lin('#6f6f6c'), 6, K_BLANK, 4, 1);
    emitRoof(ring, [], 5.7, lin('#8d9192'), 6, K_RIDGED);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('aCell', new T.Float32BufferAttribute(cell, 2));
  g.setAttribute('aInfo', new T.Float32BufferAttribute(info, 3));
  g.computeBoundingSphere();
  return g;
}

function makeKolkataBuildingMaterial(scene) {
  const dusk = scene.userData.dusk ??= { value: 0 };
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: T.DoubleSide });
  m.customProgramCacheKey = () => 'kolkataTwinBuildingsV1';
  m.onBeforeCompile = s => {
    s.uniforms.dusk = dusk;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float dusk;\nattribute vec2 aCell; attribute vec3 aInfo;\nvarying vec2 vCell; varying vec3 vInfo; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell; vInfo = aInfo; vWPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float dusk;\nvarying vec2 vCell; varying vec3 vInfo; varying vec3 vWPos;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float winGlass = 0.0; float winLit = 0.0;
        {
          vec3 base = diffuseColor.rgb;
          float vd = length(vViewPosition);
          float kind = vInfo.y;
          float n1 = fbm(vWPos.xz * 0.07 + vWPos.y * 0.09 + vInfo.x);
          base *= mix(0.66, 1.14, n1);
          bool isWall = kind < 0.5 || kind > 3.5;
          if (kind < 0.5 || kind > 1.5) {
            if (abs(vNormal.y) < 0.5) {
              float streak = vnoise(vec2(dot(vWPos.xz, vec2(0.83, 0.56)) * 1.7, vWPos.y * 0.16 + vInfo.x));
              base *= mix(0.70, 1.05, streak * streak);
              base *= mix(0.62, 1.0, smoothstep(0.0, 3.5, vWPos.y));
              base = mix(base, base * vec3(0.62, 0.60, 0.58), smoothstep(0.55, 0.85, fbm(vWPos.xz * 0.21 + vWPos.y * 0.33 + vInfo.x * 3.0)) * 0.6);
            }
          }
          if (isWall && gl_FrontFacing) {
            vec2 c = vCell; vec2 id = floor(c); vec2 f = fract(c);
            float nF = vInfo.z;
            vec2 fw = fwidth(c);
            float fade = (1.0 - smoothstep(420.0, 1100.0, vd)) * (1.0 - smoothstep(0.30, 0.75, max(fw.x, fw.y)));
            if (c.y < nF) {
              float rr = hash21(id + floor(vInfo.x * 31.0));
              float rb = hash21(vec2(floor(vInfo.x * 13.0), 3.0));
              bool ground = id.y < 0.5;
              vec2 lo = vec2(0.27, 0.20), hi = vec2(0.73, 0.80);
              if (kind > 3.5) { lo = vec2(0.30, 0.16); hi = vec2(0.70, 0.84); }
              if (ground) { lo = vec2(0.10, 0.0); hi = vec2(0.90, 0.74); }
              vec2 e = smoothstep(lo - fw, lo + fw, f) * (1.0 - smoothstep(hi - fw, hi + fw, f));
              float msk = e.x * e.y;
              vec2 lo2 = lo - vec2(0.045, 0.05), hi2 = hi + vec2(0.045, 0.05);
              vec2 e2 = smoothstep(lo2 - fw, lo2 + fw, f) * (1.0 - smoothstep(hi2 - fw, hi2 + fw, f));
              float frame = e2.x * e2.y * (1.0 - msk);
              vec3 trim = kind > 3.5 ? vec3(0.78, 0.70, 0.55) : mix(base * 1.25, vec3(0.72, 0.68, 0.60), 0.35);
              base = mix(base, trim, frame * fade * (ground ? 0.0 : 0.8));
              bool shut = rr < 0.52;
              bool lit = rr > (0.94 - dusk * 0.38);
              vec3 green = mix(vec3(0.040, 0.125, 0.075), vec3(0.060, 0.150, 0.125), rb);
              green = mix(green, vec3(0.20, 0.13, 0.08), step(0.82, rb));
              float slats = 0.72 + 0.28 * step(0.5, fract(f.y * 13.0));
              float leaf = 1.0 - 0.35 * smoothstep(0.0, fw.x * 2.0 + 0.012, 0.012 - abs(f.x - 0.5));
              vec3 fill = shut ? green * slats * leaf : vec3(0.022, 0.028, 0.034);
              if (ground) {
                float gr = hash21(id + 7.0 + floor(vInfo.x * 5.0));
                fill = gr < 0.5 ? vec3(0.035, 0.03, 0.028) : mix(vec3(0.20, 0.22, 0.24), vec3(0.30, 0.16, 0.10), step(0.75, gr)) * (0.75 + 0.25 * step(0.5, fract(f.y * 22.0)));
                shut = true;
              }
              base = mix(base, fill, msk * fade);
              float band = 1.0 - smoothstep(0.035, 0.035 + fw.y, f.y);
              base *= 1.0 - 0.16 * band * fade;
              base *= mix(0.86, 1.0, fade);
              winGlass = msk * fade * (shut ? 0.0 : 1.0);
              winLit = msk * fade * (lit && !ground ? 1.0 : 0.0);
            } else {
              float cor = 1.0 - smoothstep(0.0, 0.10 + fw.y, c.y - nF);
              base *= 1.0 + 0.10 * cor * fade;
            }
            if (kind > 3.5) {
              float bandS = smoothstep(0.86, 0.90, f.y) + (1.0 - smoothstep(0.03, 0.06, f.y));
              base = mix(base, vec3(0.74, 0.66, 0.50), clamp(bandS, 0.0, 1.0) * 0.8 * fade * step(c.y, nF));
            }
          } else if (kind > 2.5 && kind < 3.5) {
            float rid = fract(dot(vWPos.xz, vec2(0.966, 0.257)) / 16.0);
            base *= mix(0.72, 1.12, smoothstep(0.0, 0.5, rid) * (1.0 - smoothstep(0.5, 0.56, rid)) + step(0.56, rid) * 0.25);
            base *= 0.92 + 0.08 * step(0.5, fract(dot(vWPos.xz, vec2(-0.257, 0.966)) / 1.1));
          } else if (kind > 0.5 && kind < 1.5) {
            base *= mix(0.80, 1.08, vnoise(vWPos.xz * 0.45 + vInfo.x));
          }
          diffuseColor.rgb = base;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.10, winGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.55, 0.22) * winLit * (0.45 + dusk * 1.45);');
  };
  return m;
}

// ---------- 2. KOLKATA GROUND, PARKS, MITER ROADS, RAILS & GHAT REVETMENTS ----------
function buildFlatPolys(polys, y, colFn) {
  const pos = [], col = [];
  for (let pi = 0; pi < polys.length; pi++) {
    const ps = polys[pi];
    if (!ps || ps.length < 3) continue;
    const c = colFn(pi);
    let faces;
    try { faces = T.ShapeUtils.triangulateShape(ps.map(p => new T.Vector2(p[0], p[1])), []); } catch { continue; }
    for (const f of faces) {
      let [i0, i1, i2] = f;
      const a = ps[i0], b = ps[i1], cc = ps[i2];
      if (!a || !b || !cc) continue;
      if ((b[1] - a[1]) * (cc[0] - a[0]) - (b[0] - a[0]) * (cc[1] - a[1]) < 0) [i1, i2] = [i2, i1];
      for (const idx of [i0, i1, i2]) { pos.push(ps[idx][0], y, ps[idx][1]); col.push(c[0], c[1], c[2]); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const nor = new Float32Array(pos.length);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return g;
}

function buildRibbonGeometry(data) {
  const pos = [], col = [], road = [];
  const ASPHALT = [lin('#2c2a27'), lin('#34322e'), lin('#44403a')];
  const addQuad = (p0, p1, p2, p3, y, u0, u1, d0, d1, c, cls, w) => {
    pos.push(p0[0], y, p0[1], p1[0], y, p1[1], p2[0], y, p2[1]);
    col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
    road.push(u0, d0, cls, w, u1, d0, cls, w, u1, d1, cls, w);
    pos.push(p0[0], y, p0[1], p2[0], y, p2[1], p3[0], y, p3[1]);
    col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
    road.push(u0, d0, cls, w, u1, d1, cls, w, u0, d1, cls, w);
  };
  data.roads.forEach((r, ri) => {
    const ps = toPtsFlat(r.p);
    const n = ps.length;
    if (n < 2) return;
    const w = r.w, cls = r.c, halfW = w * 0.5;
    const y = 0.032 + ((ri * 37) % 11) * 0.0012;
    const c = shade(ASPHALT[cls] || ASPHALT[2], 0.95 + ((ri * 13) % 7) * 0.02);
    const norms = [], dist = [0];
    for (let i = 0; i < n; i++) {
      if (i > 0) dist.push(dist[i - 1] + Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]));
      let inDx = 0, inDz = 0, outDx = 0, outDz = 0, outLen = 0;
      if (i > 0) { inDx = ps[i][0] - ps[i - 1][0]; inDz = ps[i][1] - ps[i - 1][1]; const il = Math.hypot(inDx, inDz) || 1; inDx /= il; inDz /= il; }
      if (i < n - 1) { outDx = ps[i + 1][0] - ps[i][0]; outDz = ps[i + 1][1] - ps[i][1]; outLen = Math.hypot(outDx, outDz); if (outLen > 0) { outDx /= outLen; outDz /= outLen; } }
      let adx = i === 0 ? outDx : i === n - 1 ? inDx : inDx + outDx;
      let adz = i === 0 ? outDz : i === n - 1 ? inDz : inDz + outDz;
      const al = Math.hypot(adx, adz);
      if (al > 0.01) { adx /= al; adz /= al; } else { adx = outDx; adz = outDz; }
      let nx = -adz, nz = adx;
      if (i > 0 && i < n - 1 && outLen > 0) {
        const dot = -outDz * nx + outDx * nz;
        const miter = Math.max(0.7, Math.min(1.6, 1 / Math.max(0.25, dot)));
        nx *= miter; nz *= miter;
      }
      norms.push([nx, nz]);
    }
    for (let i = 0; i < n - 1; i++) {
      const p0L = [ps[i][0] + norms[i][0] * halfW, ps[i][1] + norms[i][1] * halfW];
      const p0R = [ps[i][0] - norms[i][0] * halfW, ps[i][1] - norms[i][1] * halfW];
      const p1L = [ps[i + 1][0] + norms[i + 1][0] * halfW, ps[i + 1][1] + norms[i + 1][1] * halfW];
      const p1R = [ps[i + 1][0] - norms[i + 1][0] * halfW, ps[i + 1][1] - norms[i + 1][1] * halfW];
      addQuad(p0L, p0R, p1R, p1L, y, 0, 1, dist[i], dist[i + 1], c, cls, w);
    }
    if (cls <= 1) {
      for (const endIdx of [0, n - 1]) {
        const cen = ps[endIdx];
        for (let s = 0; s < 10; s++) {
          const a0 = (s / 10) * Math.PI * 2, a1 = ((s + 1) / 10) * Math.PI * 2;
          pos.push(cen[0], y, cen[1], cen[0] + Math.cos(a0) * halfW, y, cen[1] + Math.sin(a0) * halfW, cen[0] + Math.cos(a1) * halfW, y, cen[1] + Math.sin(a1) * halfW);
          col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
          road.push(0.2, 0, cls, w, 0.2, 0, cls, w, 0.2, 0, cls, w);
        }
      }
    }
  });

  data.rails.forEach((rl, i) => {
    const ps = toPtsFlat(rl);
    const y = 0.085 + ((i * 7) % 5) * 0.002, c = lin('#5a5248'), halfW = 1.75;
    for (let j = 0; j < ps.length - 1; j++) {
      const dx = ps[j + 1][0] - ps[j][0], dz = ps[j + 1][1] - ps[j][1], l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l, nz = dx / l;
      addQuad(
        [ps[j][0] + nx * halfW, ps[j][1] + nz * halfW],
        [ps[j][0] - nx * halfW, ps[j][1] - nz * halfW],
        [ps[j + 1][0] - nx * halfW, ps[j + 1][1] - nz * halfW],
        [ps[j + 1][0] + nx * halfW, ps[j + 1][1] + nz * halfW],
        y, 0, 1, j * 10, (j + 1) * 10, c, 3, 3.5
      );
    }
  });

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('aRoad', new T.Float32BufferAttribute(road, 4));
  const nor = new Float32Array(pos.length);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return g;
}

function makeRibbonMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02, side: T.DoubleSide });
  m.customProgramCacheKey = () => 'kolkataTwinRoadV1';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRoad; varying vec4 vRoad; varying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad; vWPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vRoad; varying vec3 vWPos;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float railShine = 0.0;
        {
          vec3 c = diffuseColor.rgb;
          float vd = length(vViewPosition);
          float near = 1.0 - smoothstep(120.0, 750.0, vd);
          float across = abs(vRoad.x - 0.5);
          if (vRoad.z < 2.5) {
            c *= mix(0.92, 1.08, fbm(vWPos.xz * 0.15));
            float wheelL = smoothstep(0.08, 0.22, across) * (1.0 - smoothstep(0.28, 0.42, across));
            c *= 1.0 - 0.08 * wheelL * near;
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
          } else {
            float fw = fwidth(vRoad.x);
            float rail = 1.0 - smoothstep(0.035, 0.035 + fw, abs(across - 0.27));
            float sleeper = step(fract(vRoad.y / 0.65), 0.38) * step(across, 0.40);
            c = mix(c, vec3(0.17, 0.14, 0.12), sleeper * near * 0.8);
            c = mix(c, vec3(0.34, 0.33, 0.33), rail * (0.35 + 0.65 * near));
            railShine = rail * near;
          }
          diffuseColor.rgb = c;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.28, railShine);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.9, railShine);');
  };
  return m;
}

function buildBankGeometry(data, riverPts) {
  const mb = new MeshBuf();
  const STONE = lin('#857c6e'), STEP_A = lin('#a79c88'), STEP_B = lin('#948a78'), WALL = lin('#b3a88f');
  const r = seededRng(11);
  const ghatSpots = data.ghats || [];
  const up = (a, b, c, d, col, hint) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] >= 0) mb.quad(a, b, c, d, col);
    else mb.quad(a, d, c, b, col);
  };
  const pavilions = [];
  for (const bk of data.banks) {
    const ps = toPtsFlat(bk);
    const pts = [];
    for (let i = 0; i < ps.length - 1; i++) {
      const a = ps[i], b = ps[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(len / 5.5));
      for (let k = 0; k < n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    pts.push(ps[ps.length - 1]);
    const isGhat = pts.map(p => ghatSpots.some(g => Math.hypot(g.x - p[0], g.z - p[1]) < g.half));
    const nrm = pts.map((_, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      return [dz / l, -dx / l];
    });
    const at = (i, o, y) => [pts[i][0] + nrm[i][0] * o, y, pts[i][1] + nrm[i][1] * o];
    let seenGhat = false;
    for (let i = 0; i < pts.length - 1; i++) {
      const j = i + 1, far = Math.hypot(pts[i][0] - M.bridge.cx, pts[i][1] - M.bridge.cz) > 3000;
      const hint = [nrm[i][0], 1.2, nrm[i][1]];
      if (isGhat[i] && isGhat[j]) {
        up(at(i, -3, 0.02), at(i, 0, 0.02), at(j, 0, 0.02), at(j, -3, 0.02), STEP_A, [0, 1, 0]);
        const rise = 0.45, run = 0.68, nSteps = Math.ceil((1.6 - WATER_Y) / rise);
        for (let s = 0; s < nSteps; s++) {
          const y0 = -s * rise, y1 = y0 - rise, o0 = s * run, o1 = o0 + run;
          up(at(i, o0, y0), at(i, o0, y1), at(j, o0, y1), at(j, o0, y0), STEP_B, [nrm[i][0], 0, nrm[i][1]]);
          up(at(i, o0, y1), at(i, o1, y1), at(j, o1, y1), at(j, o0, y1), s % 2 ? STEP_A : shade(STEP_A, 0.93), [0, 1, 0]);
        }
        if (!seenGhat) {
          const k = Math.min(pts.length - 1, i + 6);
          pavilions.push({ x: pts[k][0] - nrm[k][0] * 7.5, z: pts[k][1] - nrm[k][1] * 7.5, rot: Math.atan2(-(pts[j][1] - pts[i][1]), pts[j][0] - pts[i][0]) });
          seenGhat = true;
        }
      } else {
        seenGhat = false;
        up(at(i, 0, 0), at(i, 7.2, WATER_Y - 1.8), at(j, 7.2, WATER_Y - 1.8), at(j, 0, 0), shade(STONE, 0.9 + r() * 0.18), hint);
        if (!far) {
          up(at(i, 0, 0), at(i, 0, 0.95), at(j, 0, 0.95), at(j, 0, 0), WALL, [nrm[i][0], 0, nrm[i][1]]);
          up(at(i, -0.5, 0), at(i, -0.5, 0.95), at(j, -0.5, 0.95), at(j, -0.5, 0), WALL, [-nrm[i][0], 0, -nrm[i][1]]);
          up(at(i, -0.5, 0.95), at(i, 0, 0.95), at(j, 0, 0.95), at(j, -0.5, 0.95), shade(WALL, 1.1), [0, 1, 0]);
        }
      }
    }
  }
  const OCHRE = lin('#d6b060'), WHITE = lin('#e2dbc9');
  for (const pv of pavilions) {
    const co = Math.cos(pv.rot), si = Math.sin(pv.rot);
    const P = (lx, lz) => [pv.x + lx * co + lz * si, pv.z - lx * si + lz * co];
    const [bx, bz] = P(0, 0);
    mb.box(bx, 0.25, bz, 15, 0.5, 7.5, WHITE, pv.rot);
    for (let k = -3; k <= 3; k++) for (const lz of [-3, 3]) { const [x, z] = P(k * 2.2, lz); mb.box(x, 2.4, z, 0.5, 3.8, 0.5, OCHRE, pv.rot); }
    mb.box(bx, 4.55, bz, 15.6, 0.6, 8.0, OCHRE, pv.rot);
    mb.box(bx, 5.0, bz, 16.2, 0.3, 8.6, WHITE, pv.rot);
  }
  const WOOD = lin('#6f6558'), PONTOON = lin('#58666a');
  for (const pier of data.piers) {
    const ps = toPtsFlat(pier.p), y = WATER_Y + 1.5;
    for (let i = 0; i < ps.length - 1; i++) mb.bar([ps[i][0], y, ps[i][1]], [ps[i + 1][0], y, ps[i + 1][1]], 0.35, 3.6, WOOD);
    if (ps.length >= 2) {
      const a = ps[0], b = ps[ps.length - 1], end = inPolyPts(b[0], b[1], riverPts) ? b : a, other = end === b ? ps[ps.length - 2] : ps[1];
      const rot = Math.atan2(-(end[1] - other[1]), end[0] - other[0]) + Math.PI * 0.5;
      mb.box(end[0], WATER_Y + 0.55, end[1], 30, 1.5, 8.5, PONTOON, rot);
      mb.box(end[0], WATER_Y + 4.3, end[1], 26, 0.25, 7.5, lin('#b9b1a0'), rot);
    }
  }
  return mb.build();
}

// ---------- 3. HOWRAH BRIDGE (RABINDRA SETU) CANTILEVER TRUSS ----------
function buildHowrahBridgeGeometry() {
  const steel = new MeshBuf(), matte = new MeshBuf(), lamps = new MeshBuf();
  const r = seededRng(1943);
  const STEEL = lin('#9ea4a8'), sc = () => shade(STEEL, 0.88 + r() * 0.2);
  const ASPHALT = lin('#66625c'), WALK = lin('#9e978a'), CONCRETE = lin('#aba598'), STONE = lin('#8e877a'), LANE = lin('#b9b3a4'), LAMP_POST = lin('#4a4d4c');

  const lowerY = s => {
    const a = Math.abs(s);
    if (a <= HB_HALF_MAIN) return hbDeckY(s) + 1.6 * SC + 10.5 * SC * (1 - (a / HB_HALF_MAIN) ** 2);
    return hbDeckY(s) + 1.6 * SC;
  };
  const topY = s => {
    const a = Math.abs(s);
    if (a <= HB_TIP) return DECK_Y + 41 * SC + 4.5 * SC * (1 - (a / HB_TIP) ** 2);
    if (a <= HB_HALF_MAIN) return DECK_Y + 41 * SC + (HB_TOWER_H - 41 * SC) * ((a - HB_TIP) / (HB_HALF_MAIN - HB_TIP)) ** 1.75;
    const t = Math.min(1, (a - HB_HALF_MAIN) / HB_ANCHOR);
    return DECK_Y + 22 * SC + (HB_TOWER_H - 22 * SC) * (1 - t) ** 1.55;
  };

  const nodes = [];
  for (let j = 6; j >= 1; j--) nodes.push(-(HB_HALF_MAIN + (j * HB_ANCHOR) / 6));
  for (let k = -15; k <= 15; k++) nodes.push(k * HB_PANEL);
  for (let j = 1; j <= 6; j++) nodes.push(HB_HALF_MAIN + (j * HB_ANCHOR) / 6);
  const isTower = s => Math.abs(Math.abs(s) - HB_HALF_MAIN) < 0.05;

  for (const z of [-HB_ZT, HB_ZT]) {
    for (let i = 0; i < nodes.length; i++) {
      const s = nodes[i], lo = lowerY(s), hi = topY(s);
      if (isTower(s)) {
        steel.bar([s, DECK_Y - 2 * SC, z], [s, hi + 2.5 * SC, z], 3.4 * SC, 3.0 * SC, shade(STEEL, 0.95));
        steel.box(s, hi + 3.2 * SC, z, 4.6 * SC, 1.4 * SC, 4.2 * SC, shade(STEEL, 0.9));
      } else {
        steel.bar([s, lo, z], [s, hi, z], 1.0 * SC, 1.1 * SC, sc());
      }
      steel.box(s, hi, z, 3.0 * SC, 2.6 * SC, 1.5 * SC, sc());
      steel.box(s, lo, z, 3.0 * SC, 2.4 * SC, 1.5 * SC, sc());
      if (i === nodes.length - 1) break;
      const s2 = nodes[i + 1], lo2 = lowerY(s2), hi2 = topY(s2);
      steel.bar([s, hi, z], [s2, hi2, z], 1.7 * SC, 1.5 * SC, sc());
      steel.bar([s, lo, z], [s2, lo2, z], 1.7 * SC, 1.5 * SC, sc());
      const hA = hi - lo, hB = hi2 - lo2, stemAtB = hB >= hA, n = Math.max(1, Math.round(Math.max(hA, hB) / (27 * SC)));
      for (let t = 0; t < n; t++) {
        const f0 = t / n, f1 = (t + 1) / n;
        const a0 = [s, lo + hA * f0, z], a1 = [s, lo + hA * f1, z], b0 = [s2, lo2 + hB * f0, z], b1 = [s2, lo2 + hB * f1, z];
        if (stemAtB) {
          const mid = [s2, (b0[1] + b1[1]) * 0.5, z];
          steel.bar(a0, mid, 0.85 * SC, 0.9 * SC, sc());
          steel.bar(a1, mid, 0.85 * SC, 0.9 * SC, sc());
          steel.box(mid[0], mid[1], z, 2.0 * SC, 2.4 * SC, 1.3 * SC, sc());
        } else {
          const mid = [s, (a0[1] + a1[1]) * 0.5, z];
          steel.bar(b0, mid, 0.85 * SC, 0.9 * SC, sc());
          steel.bar(b1, mid, 0.85 * SC, 0.9 * SC, sc());
          steel.box(mid[0], mid[1], z, 2.0 * SC, 2.4 * SC, 1.3 * SC, sc());
        }
        if (t > 0) steel.bar(a0, b0, 0.7 * SC, 0.8 * SC, sc());
      }
      if (lo - hbDeckY(s) > 2.2 * SC && !isTower(s)) steel.bar([s, hbDeckY(s) - 0.5 * SC, z], [s, lo, z], 0.34 * SC, 0.34 * SC, sc());
    }
  }

  for (let i = 0; i < nodes.length; i++) {
    const s = nodes[i], lo = lowerY(s), hi = topY(s), clear = lo - hbDeckY(s) > 7.2 * SC;
    steel.bar([s, hi, -HB_ZT], [s, hi, HB_ZT], 0.9 * SC, 0.8 * SC, sc());
    if (clear) steel.bar([s, lo, -HB_ZT], [s, lo, HB_ZT], 0.9 * SC, 0.8 * SC, sc());
    if (isTower(s)) {
      const y0 = hbDeckY(s) + 9.5 * SC, tiers = 6, dy = (hi - y0) / tiers;
      for (let t = 0; t <= tiers; t++) {
        const y = y0 + t * dy;
        steel.bar([s, y, -HB_ZT], [s, y, HB_ZT], 1.3 * SC, 1.2 * SC, sc());
        if (t < tiers) {
          steel.bar([s, y, -HB_ZT], [s, y + dy, HB_ZT], 0.7 * SC, 0.7 * SC, sc());
          steel.bar([s, y, HB_ZT], [s, y + dy, -HB_ZT], 0.7 * SC, 0.7 * SC, sc());
        }
      }
    } else if (hi - lo > 18 * SC && clear && i % 2 === 0) {
      const y = Math.max(lo, hi - 14 * SC);
      steel.bar([s, y, -HB_ZT], [s, hi, HB_ZT], 0.5 * SC, 0.5 * SC, sc());
      steel.bar([s, y, HB_ZT], [s, hi, -HB_ZT], 0.5 * SC, 0.5 * SC, sc());
    }
    if (i === nodes.length - 1) break;
    const s2 = nodes[i + 1];
    steel.bar([s, hi, -HB_ZT], [s2, topY(s2), HB_ZT], 0.5 * SC, 0.5 * SC, sc());
    steel.bar([s, hi, HB_ZT], [s2, topY(s2), -HB_ZT], 0.5 * SC, 0.5 * SC, sc());
  }

  const walkIn = HB_ZT + 1.0 * SC, walkOut = walkIn + HB_WALK, STEP = 3.5 * SC;
  for (let s = HB_S_START; s < HB_S_END - 0.01; s += STEP) {
    const s2 = Math.min(s + STEP, HB_S_END);
    const y1 = hbDeckY(s), y2 = hbDeckY(s2);
    const z1 = hbRoadCenterZ(s / SC) * SC, z2 = hbRoadCenterZ(s2 / SC) * SC;
    const onBridge = s >= -HB_END && s2 <= HB_END;
    const roadW = onBridge ? HB_ROAD_HALF + 1.2 * SC : 12.0 * SC, walkW = onBridge ? HB_WALK : 3.5 * SC;
    const rL1 = [s, y1, z1 - roadW], rR1 = [s, y1, z1 + roadW], rL2 = [s2, y2, z2 - roadW], rR2 = [s2, y2, z2 + roadW];
    matte.quad(rL1, rR1, rR2, rL2, ASPHALT);
    const wL1o = [s, y1 + 0.14, z1 - roadW - walkW], wL1i = [s, y1 + 0.14, z1 - roadW], wL2o = [s2, y2 + 0.14, z2 - roadW - walkW], wL2i = [s2, y2 + 0.14, z2 - roadW];
    matte.quad(wL1o, wL1i, wL2i, wL2o, WALK);
    const wR1i = [s, y1 + 0.14, z1 + roadW], wR1o = [s, y1 + 0.14, z1 + roadW + walkW], wR2i = [s2, y2 + 0.14, z2 + roadW], wR2o = [s2, y2 + 0.14, z2 + roadW + walkW];
    matte.quad(wR1i, wR1o, wR2o, wR2i, WALK);
    if (y1 > 0.45 || y2 > 0.45) {
      matte.quad([wL1o[0], -0.5, wL1o[2]], [wL1o[0], y1 + 0.12, wL1o[2]], [wL2o[0], y2 + 0.12, wL2o[2]], [wL2o[0], -0.5, wL2o[2]], STONE);
      matte.quad([wR1o[0], -0.5, wR1o[2]], [wR2o[0], -0.5, wR2o[2]], [wR2o[0], y2 + 0.12, wR2o[2]], [wR1o[0], y1 + 0.12, wR1o[2]], STONE);
    }
    if (s >= -HB_END - 4 && s2 <= HB_END + 4) {
      steel.bar([wL1o[0], y1 + 1.15, wL1o[2]], [wL2o[0], y2 + 1.15, wL2o[2]], 0.1, 0.1, STEEL);
      steel.bar([wR1o[0], y1 + 1.15, wR1o[2]], [wR2o[0], y2 + 1.15, wR2o[2]], 0.1, 0.1, STEEL);
      steel.bar([wL1o[0], y1, wL1o[2]], [wL1o[0], y1 + 1.2, wL1o[2]], 0.12, 0.12, STEEL);
      steel.bar([wR1o[0], y1, wR1o[2]], [wR1o[0], y1 + 1.2, wR1o[2]], 0.12, 0.12, STEEL);
    }
    const sm = (s + s2) * 0.5, ym = hbDeckY(sm), zm = (z1 + z2) * 0.5;
    const ds = s2 - s, dz = z2 - z1, sl = Math.hypot(ds, dz) || 1, tx = ds / sl, tz = dz / sl;
    for (const f of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const zl = zm + f * roadW;
      matte.bar([sm - tx * 1.5, ym + 0.03, zl - tz * 1.5], [sm + tx * 1.5, ym + 0.03, zl + tz * 1.5], 0.02, 0.15, LANE);
    }
  }

  for (let s = -HB_END; s <= HB_END; s += 30.48 * SC) {
    for (const sg of [-1, 1]) {
      const z = sg * (walkIn + 0.5), y = hbDeckY(s);
      steel.bar([s, y, z], [s, y + 8.5 * SC, z], 0.2, 0.2, LAMP_POST);
      steel.bar([s, y + 8.5 * SC, z], [s, y + 9.1 * SC, z - sg * 2.4 * SC], 0.14, 0.14, LAMP_POST);
      lamps.box(s, y + 9.0 * SC, z - sg * 2.5 * SC, 0.9, 0.22, 0.45, [1, 1, 1]);
    }
  }
  for (const sg of [-1, 1]) {
    const s = sg * HB_HALF_MAIN;
    matte.box(s, (WATER_Y - 6 + DECK_Y - 2) * 0.5, 0, 30 * SC, DECK_Y - 2 - (WATER_Y - 6), 58 * SC, CONCRETE);
    matte.box(s, DECK_Y - 2.6, 0, 33 * SC, 1.4, 61 * SC, shade(CONCRETE, 1.08));
    const e = sg * HB_END;
    for (const sgZ of [-1, 1]) {
      const za = sgZ * (HB_ZT + 2.5 * SC);
      matte.box(e + sg * 1.5, (WATER_Y - 2 + hbDeckY(e)) * 0.5, za, 18 * SC, hbDeckY(e) - WATER_Y + 2, 7.5 * SC, STONE);
      matte.box(e, hbDeckY(e) + 3.0 * SC, za, 5.0 * SC, 6.2 * SC, 4.2 * SC, shade(CONCRETE, 0.95));
    }
  }

  return { steel: steel.build(), matte: matte.build(), lamps: lamps.build() };
}

// ---------- 4. KOLKATA ICONIC LANDMARKS (VIDYASAGAR, VICTORIA, CCU AIRPORT, STADIUM, SCIENCE CITY, DAKSHINESWAR) ----------
function buildKolkataLandmarksGeometry() {
  const matte = new MeshBuf(), steel = new MeshBuf();
  const MARBLE = lin('#f2efe8'), MARBLE_S = shade(MARBLE, 0.90), GOLD = lin('#d4a843'), ASPHALT = lin('#3a3834');
  const WHITE = lin('#ebe8df'), PYLON = lin('#dfe3e6'), CABLE = lin('#cfd5d9'), GLASS = lin('#3f5d73');
  const STAD_W = lin('#d8d2c7'), STAD_R = lin('#ece9e2'), TERRA = lin('#b95439'), CREAM = lin('#efe6d2');

  const place = (mb, cx, cz, rotY, lx, ly, lz, sx, sy, sz, col) => {
    const c = Math.cos(rotY), s = Math.sin(rotY);
    mb.box(cx + lx * c + lz * s, ly, cz - lx * s + lz * c, sx, sy, sz, col, rotY);
  };
  const placeBar = (mb, cx, cz, rotY, a, b, inP, ac, col) => {
    const c = Math.cos(rotY), s = Math.sin(rotY);
    mb.bar([cx + a[0] * c + a[2] * s, a[1], cz - a[0] * s + a[2] * c], [cx + b[0] * c + b[2] * s, b[1], cz - b[0] * s + b[2] * c], inP, ac, col);
  };

  // 1. Vidyasagar Setu
  {
    const [cx, cz] = M.vidyasagar.pos, rotY = M.vidyasagar.rot;
    const DECK_H = 24 * SC, H_MAIN = 228.5 * SC, H_TOT = 410 * SC, STEP = 22 * SC;
    for (let s = -H_TOT; s < H_TOT; s += STEP) {
      const s2 = Math.min(s + STEP, H_TOT), sm = (s + s2) * 0.5;
      const t1 = Math.abs(s) <= H_MAIN ? 0 : Math.min(1, (Math.abs(s) - H_MAIN) / (H_TOT - H_MAIN));
      const t2 = Math.abs(s2) <= H_MAIN ? 0 : Math.min(1, (Math.abs(s2) - H_MAIN) / (H_TOT - H_MAIN));
      const y1 = DECK_H * (1 - t1 * t1 * (3 - 2 * t1)) + 0.3, y2 = DECK_H * (1 - t2 * t2 * (3 - 2 * t2)) + 0.3;
      placeBar(matte, cx, cz, rotY, [s, y1, 0], [s2, y2, 0], 1.8 * SC, 28 * SC, ASPHALT);
      placeBar(matte, cx, cz, rotY, [s, y1 + 1.0, 0], [s2, y2 + 1.0, 0], 0.3, 0.5, WHITE);
      for (const sd of [-14.2 * SC, 14.2 * SC]) placeBar(steel, cx, cz, rotY, [s, y1 + 1.2, sd], [s2, y2 + 1.2, sd], 0.6, 0.5, PYLON);
    }
    for (const ps of [-H_MAIN, H_MAIN]) {
      place(matte, cx, cz, rotY, ps, (WATER_Y + 4) * 0.5, 0, 16 * SC, 10, 44 * SC, shade(PYLON, 0.85));
      for (const lz of [-15.5 * SC, 15.5 * SC]) placeBar(steel, cx, cz, rotY, [ps, 0, lz], [ps, 127 * SC, lz * 0.72], 4.2 * SC, 4.2 * SC, PYLON);
      placeBar(steel, cx, cz, rotY, [ps, 76 * SC, -12.6 * SC], [ps, 76 * SC, 12.6 * SC], 3.2 * SC, 3.0 * SC, PYLON);
      placeBar(steel, cx, cz, rotY, [ps, 124 * SC, -11.2 * SC], [ps, 124 * SC, 11.2 * SC], 4.5 * SC, 4.0 * SC, PYLON);
      for (const dir of [-1, 1]) for (let k = 1; k <= 10; k++) {
        const aS = ps + dir * (k * 18.5 * SC);
        const t = Math.abs(aS) <= H_MAIN ? 0 : Math.min(1, (Math.abs(aS) - H_MAIN) / (H_TOT - H_MAIN));
        const aY = DECK_H * (1 - t * t * (3 - 2 * t)) + 1.0, topY = (82 + k * 4.0) * SC;
        for (const lz of [-14.2 * SC, 14.2 * SC]) placeBar(steel, cx, cz, rotY, [ps, topY, lz * 0.78], [aS, aY, lz], 0.26, 0.26, CABLE);
      }
    }
  }

  // 2. Victoria Memorial
  {
    const [vx, vz] = M.victoria.pos, rot = M.victoria.rot;
    place(matte, vx, vz, rot, 0, 1.5, 0, 110 * SC, 3, 76 * SC, MARBLE_S);
    place(matte, vx, vz, rot, 0, 3.8, 0, 102 * SC, 2, 68 * SC, MARBLE);
    place(matte, vx, vz, rot, 0, 13, 0, 92 * SC, 18, 52 * SC, MARBLE);
    place(matte, vx, vz, rot, 0, 15, 0, 48 * SC, 22, 62 * SC, MARBLE);
    matte.prism(vx, vz, 15.5 * SC, 22 * SC, 34 * SC, 16, MARBLE);
    matte.prism(vx, vz, 13.5 * SC, 34 * SC, 42 * SC, 16, MARBLE);
    matte.prism(vx, vz, 8.5 * SC, 42 * SC, 48 * SC, 12, MARBLE);
    matte.prism(vx, vz, 2.2 * SC, 48 * SC, 56 * SC, 8, GOLD);
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const sx of [-36 * SC, 36 * SC]) for (const sz of [-21 * SC, 21 * SC]) {
      const wx = vx + sx * c + sz * s, wz = vz - sx * s + sz * c;
      matte.prism(wx, wz, 5.2 * SC, 20 * SC, 29 * SC, 8, MARBLE);
      matte.prism(wx, wz, 3.6 * SC, 29 * SC, 33 * SC, 8, MARBLE_S);
      matte.prism(wx, wz, 0.8 * SC, 33 * SC, 36 * SC, 6, GOLD);
    }
  }

  // 3. CCU International Airport (ATC + Runways + Jets)
  {
    const [tx, tz] = M.airportAtc.pos;
    matte.prism(tx, tz, 5.8 * SC, 0, 48 * SC, 8, MARBLE);
    matte.prism(tx, tz, 8.6 * SC, 48 * SC, 56 * SC, 10, GLASS);
    matte.prism(tx, tz, 9.2 * SC, 56 * SC, 58 * SC, 10, MARBLE);
    matte.prism(tx, tz, 2.8 * SC, 58 * SC, 65 * SC, 8, WHITE);
    for (const [a, b] of M.runways) {
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      const rot = Math.atan2(-dz, dx);
      for (let d = 120; d < len - 120; d += 75) {
        const px = a[0] + ux * d, pz = a[1] + uz * d;
        matte.bar([px - ux * 16, 0.18, pz - uz * 16], [px + ux * 16, 0.18, pz + uz * 16], 0.05, 1.2, WHITE);
      }
      for (const endD of [48, len - 48]) {
        const ex = a[0] + ux * endD, ez = a[1] + uz * endD;
        for (const lat of [-14, -9, -4, 4, 9, 14]) matte.box(ex - uz * lat, 0.18, ez + ux * lat, 28, 0.06, 2.2, WHITE, rot);
      }
    }
    for (const [gx, gz, rot] of M.airportGates) {
      steel.box(gx, 3.2, gz, 40, 4.2, 4.4, WHITE, rot);
      steel.box(gx, 2.8, gz, 8.5, 0.8, 38, shade(WHITE, 0.92), rot);
      place(steel, gx, gz, rot, -17, 7.4, 0, 5.8, 6.5, 0.8, lin('#1d4ed8'));
    }
  }

  // 4. Salt Lake Stadium
  {
    const [sx, sz] = M.stadium.pos, N = 28, RX = 135 * SC, RZ = 108 * SC;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, am = (a0 + a1) * 0.5;
      const rot = Math.atan2(-(Math.sin(a1) * RZ - Math.sin(a0) * RZ), Math.cos(a1) * RX - Math.cos(a0) * RX);
      matte.box(sx + Math.cos(am) * RX, 14 * SC, sz + Math.sin(am) * RZ, 32 * SC, 28 * SC, 22 * SC, STAD_W, rot);
      matte.box(sx + Math.cos(am) * RX, 29 * SC, sz + Math.sin(am) * RZ, 34 * SC, 2.4 * SC, 28 * SC, STAD_R, rot);
    }
    for (const [ox, oz] of [[-125, -95], [125, -95], [-125, 95], [125, 95]]) {
      steel.box(sx + ox * SC, 32 * SC, sz + oz * SC, 4.2, 64 * SC, 4.2, PYLON);
      steel.box(sx + ox * SC, 65 * SC, sz + oz * SC, 13, 6, 8, WHITE);
    }
  }

  // 5. Science City Geodesic Dome
  {
    const [cx, cz] = M.scienceCity.pos;
    matte.prism(cx, cz, 26 * SC, 0, 12 * SC, 16, MARBLE_S);
    matte.prism(cx, cz, 22 * SC, 12 * SC, 24 * SC, 16, MARBLE);
    matte.prism(cx, cz, 15 * SC, 24 * SC, 32 * SC, 16, WHITE);
    matte.prism(cx + 55 * SC, cz - 25 * SC, 18 * SC, 0, 22 * SC, 14, MARBLE);
  }

  // 6. Dakshineswar Kali Temple & Nivedita Setu
  {
    const [dx, dz] = M.dakshineswar.pos;
    matte.box(dx, 4 * SC, dz, 38 * SC, 8 * SC, 38 * SC, CREAM);
    matte.box(dx, 14 * SC, dz, 24 * SC, 14 * SC, 24 * SC, CREAM);
    matte.prism(dx, dz, 4.5 * SC, 21 * SC, 34 * SC, 8, TERRA);
    for (const ox of [-9 * SC, 9 * SC]) for (const oz of [-9 * SC, 9 * SC]) matte.prism(dx + ox, dz + oz, 2.8 * SC, 21 * SC, 28 * SC, 6, TERRA);
    const [nx, nz] = M.nivedita.pos, nRot = M.nivedita.rot;
    for (let s = -440 * SC; s < 440 * SC; s += 26 * SC) placeBar(matte, nx, nz, nRot, [s, 14 * SC, 0], [s + 26 * SC, 14 * SC, 0], 1.6 * SC, 26 * SC, ASPHALT);
    for (let ps = -330 * SC; ps <= 330 * SC; ps += 110 * SC) {
      place(steel, nx, nz, nRot, ps, 22 * SC, 0, 4 * SC, 44 * SC, 4 * SC, PYLON);
      placeBar(steel, nx, nz, nRot, [ps, 42 * SC, 0], [ps - 45 * SC, 15 * SC, 0], 0.25, 0.25, CABLE);
      placeBar(steel, nx, nz, nRot, [ps, 42 * SC, 0], [ps + 45 * SC, 15 * SC, 0], 0.25, 0.25, CABLE);
    }
  }

  return { matte: matte.build(), steel: steel.build() };
}

// ---------- 5. HOWRAH STATION LIVE PIDS CANVAS SIGN ----------
function createHowrahPidsBoard() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 384;
  const g = cv.getContext('2d');
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const trains = [
    ['12301', 'HOWRAH - NEW DELHI RAJDHANI EXP', 'PF 09', 'BOARDING'],
    ['22301', 'HOWRAH - NJP VANDE BHARAT EXP', 'PF 07', 'ON TIME'],
    ['22895', 'HOWRAH - PURI VANDE BHARAT EXP', 'PF 12', 'ON TIME'],
    ['12810', 'HOWRAH - MUMBAI CSMT MAIL', 'PF 17', 'EXPECTED'],
    ['12839', 'HOWRAH - CHENNAI CENTRAL MAIL', 'PF 18', 'BOARDING'],
    ['38703', 'HOWRAH - KHARAGPUR EMU LOCAL', 'PF 13', 'DEPARTED'],
    ['37815', 'HOWRAH - BARDDHAMAN CHORD EMU', 'PF 04', 'ON TIME'],
    ['12311', 'NETAJI EXPRESS (HWH - KLK)', 'PF 11', 'ON TIME'],
  ];

  let lastPage = -1;
  const paint = page => {
    lastPage = page;
    g.fillStyle = '#0c1015';
    g.fillRect(0, 0, 1024, 384);
    g.strokeStyle = '#ff9d2b';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 1016, 376);
    g.fillStyle = '#18212b';
    g.fillRect(8, 8, 1008, 66);
    g.fillStyle = '#ffaa38';
    g.font = 'bold 30px ui-monospace, monospace';
    g.fillText('HOWRAH JUNCTION (HWH) · LIVE TRAIN DISPLAY', 26, 51);
    g.fillStyle = '#4ee887';
    g.font = 'bold 22px ui-monospace, monospace';
    g.fillText('● LIVE', 905, 49);

    const start = (page % 2) * 4;
    const rows = trains.slice(start, start + 4);
    rows.forEach((t, i) => {
      const y = 128 + i * 58;
      g.fillStyle = i % 2 === 0 ? '#111720' : '#0d1218';
      g.fillRect(14, y - 34, 996, 50);
      g.fillStyle = '#ffd166';
      g.font = 'bold 26px ui-monospace, monospace';
      g.fillText(t[0], 30, y);
      g.fillStyle = '#fff5dc';
      g.fillText(t[1], 145, y);
      g.fillStyle = '#70d6ff';
      g.fillText(t[2], 745, y);
      g.fillStyle = t[3] === 'BOARDING' ? '#ff9f43' : t[3] === 'ON TIME' ? '#58e28c' : '#a8b7c4';
      g.fillText(t[3], 855, y);
    });
    g.fillStyle = '#151c24';
    g.fillRect(8, 336, 1008, 40);
    g.fillStyle = '#a4b2bf';
    g.font = '600 18px ui-monospace, monospace';
    g.fillText('EASTERN RAILWAY (PF 1–16)  ·  SOUTH EASTERN RAILWAY (PF 17–23)  ·  INDIAN RAILWAYS', 26, 362);
    tex.needsUpdate = true;
  };
  paint(0);

  const grp = new T.Group();
  grp.position.set(M.stationPids.pos[0], 13.0, M.stationPids.pos[1]);
  grp.rotation.y = M.stationPids.rot;
  const postMat = new T.MeshStandardMaterial({ color: '#2b3137', roughness: 0.65, metalness: 0.6 });
  for (const lz of [-7.2, 7.2]) {
    const p = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 13.5, 8), postMat);
    p.position.set(0, -6.2, lz);
    grp.add(p);
  }
  const cabinet = new T.Mesh(new T.BoxGeometry(0.6, 6.2, 16.5), new T.MeshStandardMaterial({ color: '#1a1c1e', roughness: 0.8 }));
  grp.add(cabinet);
  const face = new T.Mesh(new T.PlaneGeometry(16.0, 6.0), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  face.position.set(0.34, 0, 0);
  face.rotation.y = Math.PI * 0.5;
  grp.add(face);
  const faceBack = face.clone();
  faceBack.position.set(-0.34, 0, 0);
  faceBack.rotation.y = -Math.PI * 0.5;
  grp.add(faceBack);

  return { group: grp, tick(time) { const pg = Math.floor(time / 4.2) % 2; if (pg !== lastPage) paint(pg); } };
}

// ---------- 6. MAIN INITIALIZER ----------
export function createKolkataTwin(scene, parentRoot, software = false, coarse = false) {
  if (software || typeof document === 'undefined' || !ktData.gzB64) {
    return { update() {}, root: null };
  }

  const root = new T.Group();
  root.name = 'KolkataDigitalTwin26km';
  parentRoot.add(root);

  let riverUniforms = null;
  let pids = null;
  let ferries = [];
  let ferryGroup = null;
  let instTraffic = [];
  let trainCars = [];
  let trainPaths = [];
  let ready = false;

  setTimeout(async () => {
    try {
      const ab = await decodeGzB64(ktData.gzB64);
      const text = new TextDecoder().decode(ab);
      const data = JSON.parse(text);
      ktDataUnpacked = data;
      ktData.gzB64 = ''; // release memory cleanly

      // Populate collision spatial grid & Hooghly boundary
      riverPolyPts = toPtsFlat(data.river);
      let rMinX = Infinity, rMaxX = -Infinity, rMinZ = Infinity, rMaxZ = -Infinity;
      for (const [rx, rz] of riverPolyPts) {
        if (rx < rMinX) rMinX = rx; if (rx > rMaxX) rMaxX = rx;
        if (rz < rMinZ) rMinZ = rz; if (rz > rMaxZ) rMaxZ = rz;
      }
      riverBB = { minX: rMinX, maxX: rMaxX, minZ: rMinZ, maxZ: rMaxZ };

      for (const b of data.buildings) {
        const outer = toPtsFlat(b.p);
        let bMinX = Infinity, bMaxX = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
        for (const [bx, bz] of outer) {
          if (bx < bMinX) bMinX = bx; if (bx > bMaxX) bMaxX = bx;
          if (bz < bMinZ) bMinZ = bz; if (bz > bMaxZ) bMaxZ = bz;
        }
        const entry = { outer, holes: (b.holes || []).map(toPtsFlat), minX: bMinX, maxX: bMaxX, minZ: bMinZ, maxZ: bMaxZ };
        const x0 = Math.floor(bMinX / KT_CELL), x1 = Math.floor(bMaxX / KT_CELL);
        const z0 = Math.floor(bMinZ / KT_CELL), z1 = Math.floor(bMaxZ / KT_CELL);
        for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
          const k = cx + ':' + cz;
          let arr = ktGrid.get(k);
          if (!arr) ktGrid.set(k, (arr = []));
          arr.push(entry);
        }
      }

      // 1. Land, Parks, Ponds, Roads, Rails & Riverfront Ghats
      const landGeo = buildFlatPolys(data.land.map(toPtsFlat), -0.08, () => lin('#7c8a66'));
      const landMesh = new T.Mesh(landGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
      landMesh.receiveShadow = true;
      root.add(landMesh);

      const parksGeo = buildFlatPolys(data.parks.map(pk => toPtsFlat(pk.p)), -0.02, i => (i % 3 === 0 ? lin('#5c7840') : lin('#4b6836')));
      const parksMesh = new T.Mesh(parksGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 }));
      parksMesh.receiveShadow = true;
      root.add(parksMesh);

      if (data.ponds?.length) {
        const pondsGeo = buildFlatPolys(data.ponds.map(toPtsFlat), 0.01, () => lin('#274746'));
        root.add(new T.Mesh(pondsGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1 })));
      }

      const ribbonsGeo = buildRibbonGeometry(data);
      const ribbonsMesh = new T.Mesh(ribbonsGeo, makeRibbonMaterial());
      ribbonsMesh.receiveShadow = true;
      root.add(ribbonsMesh);

      const bankGeo = buildBankGeometry(data, riverPolyPts);
      const bankMesh = new T.Mesh(bankGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
      bankMesh.receiveShadow = true;
      bankMesh.castShadow = !coarse;
      root.add(bankMesh);

      // 2. Hooghly River Animated Silt/Fresnel Shader
      const riverGeo = new T.PlaneGeometry(36000, 36000, 1, 1);
      riverGeo.rotateX(-Math.PI * 0.5);
      const sunDir = new T.Vector3(-0.7, 0.45, 0.35).normalize();
      const riverMat = new T.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSun: { value: sunDir },
          uDusk: scene.userData.dusk ?? { value: 0 },
        },
        vertexShader: `varying vec3 vWorld; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vWorld=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
        fragmentShader: `
          uniform float uTime; uniform vec3 uSun; uniform float uDusk; varying vec3 vWorld;
          ${NOISE_GLSL}
          float wn(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),u.x),mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),u.x),u.y); }
          float waveH(vec2 p){
            float t=uTime; vec2 q=p+3.0*vec2(wn(p*0.03+t*0.02),wn(p*0.03+5.2-t*0.017));
            return 0.35*wn(q*0.09+vec2(t*0.1,0.0)) + 0.16*wn(q*0.24+vec2(t*0.2,3.1)) + 0.06*wn(q*0.7+vec2(t*0.45,7.2));
          }
          void main(){
            vec3 toCam=cameraPosition-vWorld; float dist=length(toCam); vec3 V=toCam/max(dist,0.01);
            float e=0.35+dist*0.002; float h0=waveH(vWorld.xz);
            vec2 sl=vec2(waveH(vWorld.xz+vec2(e,0.))-h0, waveH(vWorld.xz+vec2(0.,e))-h0)/e;
            vec3 N=normalize(vec3(-sl.x, 1.0, -sl.y));
            float ndv=clamp(dot(N,V), 0.01, 1.0);
            float fres=clamp(0.03+0.88*pow(1.0-ndv, 4.5), 0.05, 0.72);
            vec3 silt=mix(vec3(0.18,0.145,0.095), vec3(0.05,0.07,0.09), uDusk*0.75);
            vec3 skyCol=mix(vec3(0.55,0.68,0.78), vec3(0.14,0.18,0.28), uDusk*0.85);
            vec3 col=mix(silt*(0.65+0.55*max(dot(N,uSun),0.)), skyCol, fres);
            vec3 H=normalize(uSun+V);
            float glint=pow(max(dot(N,H),0.), 180.0)*1.3*(1.0-uDusk*0.7);
            col += vec3(1.0,0.82,0.52)*glint*fres;
            gl_FragColor=vec4(col, 1.0);
          }
        `,
      });
      riverUniforms = riverMat.uniforms;
      const riverMesh = new T.Mesh(riverGeo, riverMat);
      riverMesh.position.set(M.bridge.cx, WATER_Y, M.bridge.cz);
      root.add(riverMesh);

      // 3. Kolkata Buildings (14,051 real OSM structures + Howrah Junction Station)
      const bGeo = buildKolkataBuildingsGeometry(data, coarse);
      const bMesh = new T.Mesh(bGeo, makeKolkataBuildingMaterial(scene));
      bMesh.receiveShadow = true;
      bMesh.castShadow = !coarse;
      root.add(bMesh);

      // 4. Howrah Bridge (Rabindra Setu)
      const hb = buildHowrahBridgeGeometry();
      const hbGroup = new T.Group();
      hbGroup.position.set(M.bridge.cx, 0, M.bridge.cz);
      hbGroup.rotation.y = M.bridge.rot;
      const hbSteel = new T.Mesh(hb.steel, new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.45 }));
      hbSteel.castShadow = !coarse;
      hbSteel.receiveShadow = true;
      const hbMatte = new T.Mesh(hb.matte, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 }));
      hbMatte.receiveShadow = true;
      const hbLamps = new T.Mesh(hb.lamps, new T.MeshBasicMaterial({ color: '#ffcf7d', toneMapped: false }));
      hbGroup.add(hbSteel, hbMatte, hbLamps);
      root.add(hbGroup);

      // 5. Iconic Kolkata Landmarks (Victoria, Vidyasagar, CCU Airport, Stadium, Science City, Dakshineswar)
      const lms = buildKolkataLandmarksGeometry();
      const lmMatte = new T.Mesh(lms.matte, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 }));
      lmMatte.castShadow = !coarse; lmMatte.receiveShadow = true;
      const lmSteel = new T.Mesh(lms.steel, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 }));
      lmSteel.castShadow = !coarse; lmSteel.receiveShadow = true;
      root.add(lmMatte, lmSteel);

      // 6. Howrah Station Live PIDS LED Board
      pids = createHowrahPidsBoard();
      root.add(pids.group);

      // 7. Instanced Trees across Maidan / Parks / Streets
      if (data.trees?.length) {
        const cap = coarse ? Math.min(8000, data.trees.length >> 1) : Math.min(26000, data.trees.length >> 1);
        const stride = Math.max(1, Math.floor((data.trees.length >> 1) / cap));
        const coneGeo = mergeGeometries([
          new T.CylinderGeometry(0.18, 0.28, 3.0, 6).translate(0, 1.5, 0),
          new T.IcosahedronGeometry(2.3, 1).scale(1.0, 0.85, 1.0).translate(0, 4.2, 0),
        ].map(gg => gg.toNonIndexed()));
        const tMat = new T.MeshStandardMaterial({ color: '#456a36', roughness: 0.88 });
        const treeInst = new T.InstancedMesh(coneGeo, tMat, cap);
        const dum = new T.Object3D(), tcol = new T.Color();
        let cnt = 0;
        for (let i = 0; i < (data.trees.length >> 1) && cnt < cap; i += stride) {
          const tx = data.trees[i * 2], tz = data.trees[i * 2 + 1];
          dum.position.set(tx, 0, tz);
          const scT = 0.85 + Math.abs(Math.sin(tx * 0.13 + tz * 0.09)) * 0.55;
          dum.scale.setScalar(scT);
          dum.rotation.y = (tx * 0.31) % 6.28;
          dum.updateMatrix();
          treeInst.setMatrixAt(cnt, dum.matrix);
          tcol.setRGB(0.82 + 0.16 * Math.cos(tx), 0.96 + 0.12 * Math.sin(tz), 0.80 + 0.12 * Math.cos(tz));
          treeInst.setColorAt(cnt, tcol);
          cnt++;
        }
        treeInst.count = cnt;
        treeInst.instanceMatrix.needsUpdate = true;
        if (treeInst.instanceColor) treeInst.instanceColor.needsUpdate = true;
        root.add(treeInst);
      }

      // 8. Animated Hooghly River Double-Deck Ferries + Broad-Gauge Howrah Express Trains
      ferryGroup = new T.Group();
      for (let fi = 0; fi < 4; fi++) {
        const fg = new T.Group();
        const hull = new T.Mesh(new T.BoxGeometry(7.0, 2.2, 22), new T.MeshStandardMaterial({ color: '#293e52', roughness: 0.6 }));
        hull.position.y = 0.8;
        const deck = new T.Mesh(new T.BoxGeometry(6.2, 2.2, 16), new T.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.6 }));
        deck.position.y = 2.8;
        const cabin = new T.Mesh(new T.BoxGeometry(4.2, 1.8, 5.0), new T.MeshStandardMaterial({ color: '#d85c32', roughness: 0.5 }));
        cabin.position.set(0, 4.5, 4);
        fg.add(hull, deck, cabin);
        ferryGroup.add(fg);
        ferries.push({
          g: fg,
          ax: M.bridge.cx + (fi - 1.5) * 140 - 45,
          az: M.bridge.cz + (fi % 2 === 0 ? -420 : 380),
          dirX: M.bridge.dx,
          dirZ: M.bridge.dz,
          phase: fi * 1.4,
        });
      }
      root.add(ferryGroup);

      // Moving WAP-7 Train + Blue ICF Coaches on the long railway lines near Howrah Station
      const longRails = (data.rails || [])
        .map(toPtsFlat)
        .filter(ps => ps.length >= 4)
        .map(ps => {
          let total = 0;
          const cum = [0];
          for (let i = 1; i < ps.length; i++) {
            total += Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]);
            cum.push(total);
          }
          return { ps, cum, total };
        })
        .filter(r => r.total > 260)
        .slice(0, 2);

      trainPaths = longRails;
      const locoMat = new T.MeshStandardMaterial({ color: '#cf342a', roughness: 0.5 });
      const coachMat = new T.MeshStandardMaterial({ color: '#1b4f8c', roughness: 0.55 });
      const roofMat = new T.MeshStandardMaterial({ color: '#dad6ce', roughness: 0.7 });
      trainPaths.forEach((tp, ti) => {
        const cars = [];
        for (let c = 0; c < 6; c++) {
          const cg = new T.Group();
          const body = new T.Mesh(new T.BoxGeometry(3.2, 3.6, 17.5), c === 0 ? locoMat : coachMat);
          body.position.y = 2.0;
          const rf = new T.Mesh(new T.BoxGeometry(3.25, 0.35, 17.4), roofMat);
          rf.position.y = 3.9;
          cg.add(body, rf);
          root.add(cg);
          cars.push(cg);
        }
        trainCars.push({ path: tp, cars, s: ti * 90, speed: 14 + ti * 3, dir: ti % 2 ? -1 : 1 });
      });

      // 9. Instanced Blender Kolkata Vehicle GLBs crossing Howrah Bridge!
      const gltfLoader = new GLTFLoader();
      const vehKinds = ['yellow_taxi', 'kolkata_bus', 'auto_rickshaw', 'two_wheeler', 'goods_truck', 'hand_pulled_cart'];
      const vehCounts = coarse ? [28, 12, 18, 22, 6, 4] : [64, 24, 42, 48, 14, 8];
      const vehGeos = await Promise.all(vehKinds.map(async name => {
        const vab = await decodeGzB64(ktVehicles[name]);
        const gltf = await gltfLoader.parseAsync(vab, '');
        const parts = [];
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse(c => {
          if (!c.isMesh) return;
          const nonIdx = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
          nonIdx.applyMatrix4(c.matrixWorld);
          if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
          const count = nonIdx.attributes.position.count;
          const gClean = new T.BufferGeometry();
          gClean.setAttribute('position', nonIdx.attributes.position);
          gClean.setAttribute('normal', nonIdx.attributes.normal);
          const colAttr = nonIdx.attributes.color_1 || nonIdx.attributes.color;
          const rgb = new Float32Array(count * 3);
          if (colAttr) {
            const stride = colAttr.itemSize;
            for (let i = 0; i < count; i++) {
              rgb[i * 3] = colAttr.array[i * stride];
              rgb[i * 3 + 1] = colAttr.array[i * stride + 1];
              rgb[i * 3 + 2] = colAttr.array[i * stride + 2];
            }
          } else {
            const mc = c.material?.color || new T.Color('#d8b020');
            for (let i = 0; i < count; i++) { rgb[i * 3] = mc.r; rgb[i * 3 + 1] = mc.g; rgb[i * 3 + 2] = mc.b; }
          }
          gClean.setAttribute('color', new T.BufferAttribute(rgb, 3));
          parts.push(gClean);
        });
        return parts.length ? mergeGeometries(parts, false) : null;
      }));
      const vehMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 });

      vehGeos.forEach((vGeo, vi) => {
        if (!vGeo) return;
        const count = vehCounts[vi];
        const im = new T.InstancedMesh(vGeo, vehMat, count);
        im.frustumCulled = false;
        root.add(im);
        const isSlow = vi >= 4;
        const lanePool = isSlow ? [-8.8, 8.8] : [-6.0, -3.4, -1.2, 1.2, 3.4, 6.0];
        const agents = [];
        for (let k = 0; k < count; k++) {
          const lane = lanePool[k % lanePool.length] * SC;
          const dir = lane < 0 ? 1 : -1;
          agents.push({
            s: HB_S_START + (k / count) * (HB_S_END - HB_S_START),
            lane,
            dir,
            speed: isSlow ? 3.5 + (k % 3) * 1.1 : 9.5 + (k % 5) * 2.2,
          });
        }
        instTraffic.push({ im, agents });
      });

      ready = true;
    } catch (err) {
      console.warn('Kolkata Twin unpack warning:', err);
    }
  }, 120);

  const dum = new T.Object3D();
  return {
    root,
    update(p, time = 0) {
      if (!ready) return;
      if (riverUniforms) riverUniforms.uTime.value = time;
      if (pids) pids.tick(time);

      // Update Hooghly River ferries gently crossing across the bridge corridor
      for (const f of ferries) {
        const span = Math.sin(time * 0.045 + f.phase) * 185;
        f.g.position.set(
          f.ax + f.dirX * span,
          WATER_Y + 0.12 * Math.sin(time * 1.6 + f.phase),
          f.az + f.dirZ * span
        );
        f.g.rotation.y = M.bridge.rot + (Math.cos(time * 0.045 + f.phase) > 0 ? 0 : Math.PI);
        f.g.rotation.z = Math.sin(time * 1.2 + f.phase) * 0.025;
      }

      // Update Moving Broad-Gauge Trains at Howrah Junction
      for (const tr of trainCars) {
        const tp = tr.path;
        tr.s = (tr.s + tr.dir * tr.speed * 0.016 + tp.total * 10) % tp.total;
        tr.cars.forEach((cg, ci) => {
          const cs = (tr.s - tr.dir * ci * 19.5 + tp.total * 10) % tp.total;
          let idx = 0;
          while (idx < tp.cum.length - 1 && tp.cum[idx + 1] < cs) idx++;
          const seg = tp.cum[idx + 1] - tp.cum[idx] || 1;
          const u = (cs - tp.cum[idx]) / seg;
          const a = tp.ps[idx], b = tp.ps[idx + 1];
          cg.position.set(a[0] + (b[0] - a[0]) * u, 0.15, a[1] + (b[1] - a[1]) * u);
          cg.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
        });
      }

      // Animate Kolkata Blender GLB vehicles ONLY when player is within ~2.6 km of Howrah Bridge for max GPU efficiency!
      if (Math.hypot(p.x - M.bridge.cx, p.z - M.bridge.cz) < 2800) {
        const span = HB_S_END - HB_S_START;
        const bx = M.bridge.dx, bz = M.bridge.dz;
        const nx = -bz, nz = bx;
        for (const group of instTraffic) {
          const { im, agents } = group;
          im.visible = true;
          for (let i = 0; i < agents.length; i++) {
            const ag = agents[i];
            ag.s += ag.dir * ag.speed * 0.016;
            if (ag.s > HB_S_END) ag.s = HB_S_START;
            if (ag.s < HB_S_START) ag.s = HB_S_END;
            const y = hbDeckY(ag.s);
            const zc = hbRoadCenterZ(ag.s / SC) * SC;
            const lat = zc + ag.lane;
            const wx = M.bridge.cx + bx * ag.s + nx * lat;
            const wz = M.bridge.cz + bz * ag.s + nz * lat;
            dum.position.set(wx, y, wz);
            dum.rotation.set(0, M.bridge.rot + (ag.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 0);
            dum.scale.setScalar(SC * 0.92);
            dum.updateMatrix();
            im.setMatrixAt(i, dum.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
        }
      } else {
        for (const group of instTraffic) group.im.visible = false;
      }
    },
  };
}
