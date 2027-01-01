// Full New Town (Sector V, Action Areas I, II & III, Eco Park, Biswa Bangla Gate, Amity T_-9_10 & Shukhobrishti)
// Powered by anshulsinghrs/Kolkata_digital-Twin urban architecture:
// Miter-joined GLSL ribbon roads + concrete sidewalks, 5-cluster dappled GLSL tree canopies,
// weathered architectural facades with louvered shutters & rooftop water tanks, 14 signalized junctions,
// Kolkata/New Town bus terminuses & shelters, 41 Bespoke Blender 5.3 Landmarks + all 6 GitHub Vehicle GLBs.
import * as T from 'three';
import { city, extension, makeStops, campusRelief, addStreetscape, provenance } from './city.js';
import {district, districtLayer, parcelFor, districtRelief} from './district.js';
import {wing, campusName, viewpoint, facade} from './xavier.js';
import {rectangle,matchBlock,viewpoints,streetLOD,faceOf} from './architecture.js';
import {streetRecord,streetIndex,streetStream} from './streetLife.js';
import {boulevardModel,boulevardIndex,drawBoulevard,cityView,outside} from './boulevard.js';
import {campusModel,walkView,drawCampus} from './campusWalk.js';
import original from './newtownData.json' with { type: 'json' };
import ntLandmarks from './newtownLandmarks.json' with { type: 'json' };
import { surface, stoneFinish } from './surface.js';
import { finish } from './finishes.js';
import { motor } from './motor.js';
import { extrudeOsmFootprint, drawMap3DBuildings2D } from './map3d.js';
import { AMITY_TILE_BOUNDS, inAmityTile, amityHit, createAmityPilot } from './amityPilot.js';
import {
  buildRibbonRoadsGeometry,
  makeRepoRibbonMaterial,
  makeRepoTreeResources,
  makeRepoBuildingMaterial,
  createSignalsAndFacilities,
  createNewtownVehicleSystem,
} from './newtownRepoKit.js';

const ntData = {...original, roads:original.roads.concat(city.roads),
  waters:original.waters.concat(city.water), parks:original.parks.concat(city.parks)};
export const NEWTOWN_BOUNDS = {
  minX: ntData.bounds[0],
  maxX: ntData.bounds[1],
  minZ: city.north,
  maxZ: ntData.bounds[3],
};

const KIND_TO_NT = { gate: 'transit', transit: 'transit', mall: 'mall', office: 'office', civic: 'civic', park: 'civic' };
const BTYPE_TO_NT = ['apt', 'office', 'mall', 'civic', 'apt', 'civic', 'civic', 'office'];

// 41 Hero bespoke Blender 5.3.0 monument placements (verified exact Overpass/OSM coordinates + clearances)
const HERO_PLACEMENTS = [
  { key: 'Hero_BiswaBanglaGate',   x: -3874, z: 936,   ry: 0.0,  clearR: 52 },
  { key: 'Hero_ConventionCentre',  x: -3735, z: 394,   ry: 0.14, clearR: 120 },
  { key: 'Hero_HIDCOBhawan',       x: -3785, z: 729,   ry: 0.14, clearR: 44 },
  { key: 'Hero_RabindraTirtha',    x: -3701, z: 824,   ry: 0.18, clearR: 44 },
  { key: 'Hero_Westin',            x: -4034, z: -780,  ry: 0.25, clearRect: [62, 29.5] },
  { key: 'Hero_WaxMuseum',         x: -4650, z: -1534, ry: 0.14, clearR: 60 },
  { key: 'Hero_TaalKutir',         x: -4929, z: -707,  ry: 0.10, clearR: 54 },
  { key: 'Hero_AxisMall',          x: -5216, z: 1233,  ry: 0.12, clearR: 72 },
  { key: 'Hero_CentralMall',       x: -5494, z: 905,   ry: 0.12, clearR: 86 },
  { key: 'Hero_Novotel',           x: -5006, z: 1178,  ry: 0.15, clearR: 54 },
  { key: 'Hero_PridePlaza',        x: -4961, z: 898,   ry: 0.15, clearR: 44 },
  { key: 'Hero_Fairfield',         x: -4242, z: 1056,  ry: 0.14, clearR: 42 },
  { key: 'Hero_CityCentre2',       x: -7952, z: -3454, ry: 0.08, clearR: 78 },
  { key: 'Hero_TajCityCentre',     x: -7969, z: -3568, ry: 0.08, clearR: 44 },
  { key: 'Hero_NazrulTirtha',      x: -6547, z: 1394,  ry: 0.14, clearR: 44 },
  { key: 'Hero_CoalIndia',         x: -6702, z: 1413,  ry: 0.14, clearR: 68 },
  { key: 'Hero_DLF1',              x: -6279, z: 1382,  ry: 0.12, clearR: 62 },
  { key: 'Hero_GodrejWaterside',   x: -7410, z: 2810,  ry: 0.14, clearR: 82 },
  { key: 'Hero_AdventzInfinity',   x: -7853, z: 2123,  ry: 0.18, clearR: 46 },
  { key: 'Hero_Technopolis',       x: -7624, z: 2051,  ry: 0.16, clearR: 52 },
  { key: 'Hero_MartinBurn',        x: -7736, z: 1984,  ry: 0.18, clearR: 36 },
  { key: 'Hero_OmegaTower',        x: -7823, z: 3395,  ry: 0.13, clearR: 68 },
  { key: 'Hero_InfinityBenchmark', x: -7694, z: 3415,  ry: 0.14, clearR: 52 },
  { key: 'Hero_TCSEcospace',       x: -2274, z: -542,  ry: 0.10, clearR: 72 },
  { key: 'Hero_ManiCasadona',      x: -2558, z: -368,  ry: 0.48, clearR: 120 },
  { key: 'Hero_DLF2',              x: -2237, z: 439,   ry: 0.10, clearR: 88 },
  { key: 'Hero_Cognizant',         x: -2565, z: 945,   ry: 0.12, clearR: 96 },
  { key: 'Hero_UnitechCandor',     x: -2642, z: 1126,  ry: 0.10, clearR: 66 },
  { key: 'Hero_TataMedical',       x: -2954, z: 746,   ry: 0.15, clearR: 86 },
  { key: 'Hero_Rosedale',          x: -1144, z: 2140,  ry: 0.0,  clearR: 48 },
  { key: 'Hero_Uniworld',          x: -520,  z: 2345,  ry: 0.10, clearR: 36 },
  { key: 'Hero_Eiffel',            x: -5066, z: -703,  ry: 0.20, clearR: 32 },
  { key: 'Hero_EcoIsland',         x: -5280, z: -1250, ry: 0.15, clearR: 42 },
  { key: 'Hero_TajMahal',          x: -5606, z: -2517, ry: 0.0,  clearR: 26 },
  { key: 'Hero_PyramidGiza',       x: -5661, z: -2508, ry: 0.0,  clearR: 28 },
  { key: 'Hero_Colosseum',         x: -5590, z: -2466, ry: 0.0,  clearR: 24 },
  { key: 'Hero_Petra',             x: -5663, z: -2556, ry: 0.0,  clearR: 22 },
  { key: 'Hero_GreatWall',         x: -5555, z: -2492, ry: 0.0,  clearR: 32 },
  { key: 'Hero_ChristRedeemer',    x: -5666, z: -2641, ry: 0.0,  clearR: 20 },
];

const HERO_FIX_COORDS = {
  'The Westin Kolkata': [-4034, -780],
  'Rabindra Tirtha': [-3701, 824],
};
const sx = city.footprints.find(b => b[0] === wing);
const sxView = viewpoint(sx);

const baseHeroes = [
  ...ntData.heroes.map(([name, rawX, rawZ, kind, description]) => {
    const isAmity = name === 'Amity University Kolkata';
    const fix = HERO_FIX_COORDS[name];
    return {
      name,
      x: isAmity ? AMITY_TILE_BOUNDS.center.x : fix ? fix[0] : rawX,
      z: isAmity ? AMITY_TILE_BOUNDS.center.z : fix ? fix[1] : rawZ,
      ...(name === campusName ? sxView : {}),
      kind: kind === 'mall' ? 'shop' : 'place',
      heroKind: kind,
      ntKind: KIND_TO_NT[kind] || 'civic',
      description: name === campusName ? 'Academic block study · photo-estimated facade, wing unconfirmed' : isAmity ? 'Codex GIS Tile T_-9_10 (250m × 250m) · Photographic PBR, Copernicus GLO-30 fan steps & provenance audit' : description,
      w: kind === 'mall' ? 56 : kind === 'office' ? 42 : kind === 'gate' ? 36 : 38,
      d: kind === 'mall' ? 42 : kind === 'office' ? 36 : kind === 'gate' ? 36 : 32,
      a: 0,
      floors: kind === 'office' ? 18 : kind === 'mall' ? 5 : kind === 'gate' ? 2 : 6,
      bhk: 2,
      perFloor: 4,
      t: kind === 'mall' ? 4 : 3,
      family: 'New Town · ' + name,
      gameName: name,
      cluster: false,
    };
  }),
  {
    name: 'OMEGA Tower (Sector V)',
    x: -7823,
    z: 3395,
    kind: 'place',
    heroKind: 'office',
    ntKind: 'office',
    description: 'Sector V twin-winged cobalt glass and silver ACP skyscraper featuring open rooftop sky-portal crown.',
    w: 44, d: 38, a: 0, floors: 16, bhk: 2, perFloor: 4, t: 3,
    family: 'Sector V · OMEGA Tower', gameName: 'OMEGA Tower (Sector V)', cluster: false,
  },
  {
    name: 'Infinity Benchmark (Sector V)',
    x: -7694,
    z: 3415,
    kind: 'place',
    heroKind: 'office',
    ntKind: 'office',
    description: 'Sector V IGBC Platinum cantilevered louvered glass IT skyscraper with sloped solar sail crown.',
    w: 42, d: 38, a: 0, floors: 18, bhk: 2, perFloor: 4, t: 3,
    family: 'Sector V · Infinity Benchmark', gameName: 'Infinity Benchmark (Sector V)', cluster: false,
  },
];

// Add named New Town Bus Stands, Colleges, Schools, Hospitals, Police & Markets from OSM facilities
const seenHeroNames = new Set(baseHeroes.map(h => h.name));
for (const [fKind, fName, fx, fz] of ntData.facilities || []) {
  if (!['bus_station', 'college', 'school', 'hospital', 'market', 'police'].includes(fKind)) continue;
  if (seenHeroNames.has(fName)) continue;
  seenHeroNames.add(fName);
  const heroKind = fKind === 'bus_station' ? 'transit' : fKind === 'market' ? 'mall' : 'civic';
  baseHeroes.push({
    name: fName,
    x: fx,
    z: fz,
    kind: fKind === 'market' ? 'shop' : 'place',
    heroKind,
    ntKind: KIND_TO_NT[heroKind] || 'civic',
    description: `New Town ${fKind.replace('_', ' ')} facility mapped from OSM (${fName}).`,
    w: fKind === 'bus_station' ? 28 : 42,
    d: fKind === 'bus_station' ? 18 : 34,
    a: 0,
    floors: fKind === 'bus_station' ? 1 : 5,
    bhk: 2,
    perFloor: 4,
    t: fKind === 'market' ? 4 : 3,
    family: 'New Town · ' + fName,
    gameName: fName,
    cluster: false,
  });
}

export const NEWTOWN_HEROES = baseHeroes;

const NAV_CELL = 48;
const CHUNK = 360;
const bGrid = new Map();
const rGrid = new Map();
const wGrid = new Map();
const roadChunks = new Map();
const bldChunks = new Map();
const parkChunks = new Map();
const waterChunks = new Map();
const canalChunks = new Map();
const metroChunks = new Map();
const treeChunks = new Map();
const borderChunks = new Map();
const lampChunks = new Map();

const hashPush = (map, gx, gz, item) => {
  const k = gx + ':' + gz;
  let arr = map.get(k);
  if (!arr) map.set(k, (arr = []));
  arr.push(item);
};

const inShukhoRough = (x, z) => x > 42 && x < 1318 && z > 48 && z < 1018;
const nearHeroComplex = (x, z) => HERO_PLACEMENTS.some(h => {
  if (h.clearRect) {
    const dx = x - h.x, dz = z - h.z, c = Math.cos(-h.ry), s = Math.sin(-h.ry);
    return Math.abs(dx * c - dz * s) < h.clearRect[0] && Math.abs(dx * s + dz * c) < h.clearRect[1];
  }
  return (x - h.x) ** 2 + (z - h.z) ** 2 < h.clearR ** 2;
});
const osmPolys = ntData.polys || {};
const osmHoles = ntData.holes || {};

const osmColors = ntData.colors || {};
const osmRoofs = ntData.roofs || {};
const osmSigns = ntData.signs || {};
const BASE_BLD_LEN = 20688;
const baseBlds = ntData.buildings.slice(0, BASE_BLD_LEN);
const extraBlds = ntData.buildings.slice(BASE_BLD_LEN);
const extCenters = extension.map(e => [e[0], e[1]]);

// The expansion also contains a displaced copy of the eight-corner
// Karigari footprint. Suppress it only when both name and absolute
// corners match the existing OSM-linked shell, preserving array IDs.
function duplicateKarigari(origIdx,x,z,name) {
  const owner=baseBlds[16841], ring=osmPolys[origIdx], ref=osmPolys[16841];
  if(name!=='Karigari Bhawan'||name!==ntData.names[owner?.[7]]||
     !ring||ring.length!==16||ref?.length!==ring.length||
     matchBlock(16841,owner[0],owner[1])?.source!=='OSM:w514278916')return false;
  return ring.every((v,i)=>Math.abs(v+2*(i%2?z-owner[1]:x-owner[0])-ref[i])<=13);
}

// Preserve indices 0..20687 for frontages.json / city.assigned, 20688.. for district.members & city.footprints, then Sector V/AA-I additions
export const NEWTOWN_BUILDINGS = baseBlds.concat(extension, extraBlds).map(([x, z, w, d, a100, floors, bkind, nameIdx], idx) => {
  const isExt = idx >= BASE_BLD_LEN && idx < BASE_BLD_LEN + extension.length;
  const isExtra = idx >= BASE_BLD_LEN + extension.length;
  const origIdx = isExtra ? BASE_BLD_LEN + (idx - BASE_BLD_LEN - extension.length) : idx;
  const rec = isExt ? city.footprints[idx - BASE_BLD_LEN] : undefined;
  const prev = (!isExt && !isExtra) ? city.assigned[idx] : undefined;
  const campus = rec?.[8] || (prev && prev[0] === x && prev[1] === z ? prev[2] : 0);
  const parcel = !isExtra ? parcelFor(idx, x, z) : undefined;
  const study = rec === sx;
  if (study) floors = 7;
  if (campus) bkind = 3;
  const evidence = (!isExt && !isExtra) ? matchBlock(idx, x, z) : null;
  if (evidence?.floors) floors = evidence.floors;
  const nm = evidence?.title || ntData.names[nameIdx] || '';
  const ntKind = BTYPE_TO_NT[bkind] || 'apt';
  const a = a100 * 0.01;
  const dupExt = isExtra && extCenters.some(([ex, ez]) => (x - ex) ** 2 + (z - ez) ** 2 < 25 * 25);
  const duplicate = isExtra && duplicateKarigari(origIdx,x,z,nm);
  const heroCovered = nearHeroComplex(x, z) || inAmityTile(x, z) || dupExt || duplicate;
  const label = nm || ((rec || campus) ? '' : (bkind === 1 ? `New Town Tower ${idx + 1}` : bkind === 2 ? `Sector Arcade ${idx + 1}` : bkind === 3 ? `Civic Complex ${idx + 1}` : `New Town Block ${idx + 1}`));
  const polyKey = isExtra ? String(origIdx) : (!isExt ? String(idx) : null);
  const desc = {
    idx,
    x, z, w, d, a, floors, bkind,
    campus, parcel, study,
    ...(rec ? { ...provenance(rec[0], rec[1]), height: Math.max(0, rec[9]),
        heightConfidence: rec[9] > 0 ? 'real-mapped' : 'filler', levelsMapped: rec[9] < 0, finish: 'filler' } : {}),
    ...(study ? { height: 24.65, heightConfidence: 'photo-estimated' } : {}),
    ...(evidence ? { evidence, source_date: evidence.source_date, confidence: 'real-mapped', height: evidence.height,
       heightConfidence: evidence.heightConfidence, levelsMapped: !!evidence.levels, finish: 'filler' } : {}),
    poly: evidence?.ring || rec?.[4] || (polyKey ? osmPolys[polyKey] : null) || (evidence ? rectangle(w, d, a) : null),
    holes: rec?.[5] || (polyKey ? osmHoles[polyKey] : null) || null,
    col: polyKey ? (osmColors[polyKey] || '') : '',
    roof: polyKey ? (osmRoofs[polyKey] || 0) : 0,
    sign: polyKey ? (osmSigns[polyKey] || '') : '',
    heroCovered,
    ...(duplicate ? {duplicateOf:16841} : {}),
    name: label,
    gameName: label,
    family: 'New Town · ' + (bkind === 1 ? 'IT / Commercial' : bkind === 2 ? 'Shopping Complex' : bkind === 3 ? 'Civic / Campus' : 'Residential'),
    t: ntKind === 'mall' ? 4 : ntKind === 'apt' ? (floors >= 7 ? 1 : 0) : 3,
    bhk: floors >= 7 ? 2 : 1,
    perFloor: w > 24 ? 6 : 4,
    cluster: ntKind === 'apt',
    ntKind,
  };
  const street=streetRecord(idx,x,z);
  if(street)desc.street=street;
  const model=campusModel(desc);
  if(model)Object.assign(desc,{model,floors:model.floors,height:model.height,heightConfidence:'photo-estimated',source_date:desc.source_date||street?.source_date});
  const postcard=boulevardModel(desc);
  if(postcard)Object.assign(desc,{postcard,floors:postcard.floors,height:postcard.height,
    heightConfidence:evidence.height?'real-mapped':'photo-estimated'});
  if (!heroCovered) {
    const rad = Math.hypot(w, d) * 0.5 + 2;
    const x0 = Math.floor((x - rad) / NAV_CELL), x1 = Math.floor((x + rad) / NAV_CELL);
    const z0 = Math.floor((z - rad) / NAV_CELL), z1 = Math.floor((z + rad) / NAV_CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) hashPush(bGrid, cx, cz, desc);
    hashPush(bldChunks, Math.floor(x / CHUNK), Math.floor(z / CHUNK), desc);
  }
  return desc;
});

for (const h of NEWTOWN_HEROES) {
  const cx = Math.floor(h.x / NAV_CELL), cz = Math.floor(h.z / NAV_CELL);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) hashPush(bGrid, cx + dx, cz + dz, h);
}

const ROAD_HW = [11.5, 6.5, 4.8, 3.5, 1.5];
const DRIVABLE_SEGS = [];
const GANTRY_SPOTS = [];
for (let rIdx = 0; rIdx < ntData.roads.length; rIdx++) {
  const [tier, flat, name] = ntData.roads[rIdx];
  const hw = ROAD_HW[tier] || 3.5;
  const seg = { tier, flat, hw, name };
  const addedC = new Set();
  for (let i = 0; i < flat.length - 2; i += 2) {
    const ax = flat[i], az = flat[i + 1], bx = flat[i + 2], bz = flat[i + 3];
    const len = Math.hypot(bx - ax, bz - az);
    if (tier <= 1 && len > 22) DRIVABLE_SEGS.push({ ax, az, bx, bz, tier, hw });
    if (tier === 0 && len > 42 && rIdx % 4 === 0 && i === 0) {
      GANTRY_SPOTS.push({ x: (ax + bx) * 0.5, z: (az + bz) * 0.5, rot: -Math.atan2(bz - az, bx - ax), hw, name: name || 'NEW TOWN' });
    }

    const r = hw + 6;
    const nx0 = Math.floor((Math.min(ax, bx) - r) / NAV_CELL), nx1 = Math.floor((Math.max(ax, bx) + r) / NAV_CELL);
    const nz0 = Math.floor((Math.min(az, bz) - r) / NAV_CELL), nz1 = Math.floor((Math.max(az, bz) + r) / NAV_CELL);
    for (let cx = nx0; cx <= nx1; cx++) for (let cz = nz0; cz <= nz1; cz++) hashPush(rGrid, cx, cz, [ax, az, bx, bz, hw]);

    const ck = Math.floor((ax + bx) * 0.5 / CHUNK) + ':' + Math.floor((az + bz) * 0.5 / CHUNK);
    if (!addedC.has(ck)) {
      addedC.add(ck);
      hashPush(roadChunks, Math.floor((ax + bx) * 0.5 / CHUNK), Math.floor((az + bz) * 0.5 / CHUNK), seg);
    }

    if (len > 14) {
      const dx = (bx - ax) / len, dz = (bz - az) / len;
      const nx = -dz, nz = dx;
      const rot = Math.atan2(dz, dx);
      if (tier <= 1) {
        for (let s = 12; s < len - 10; s += tier === 0 ? 28 : 34) {
          const px = ax + dx * s, pz = az + dz * s;
          if (inShukhoRough(px, pz) || inAmityTile(px, pz)) continue;
          const side = tier === 0 ? 1 : ((Math.round(s / 34) % 2) ? 1 : -1);
          const lx = px + nx * side * (hw + 1.1), lz = pz + nz * side * (hw + 1.1);
          hashPush(lampChunks, Math.floor(px / 120), Math.floor(pz / 120), { x: lx, z: lz, rot: rot + (side > 0 ? Math.PI : 0), road: true });
          if (tier === 0) {
            const lx2 = px - nx * (hw + 1.1), lz2 = pz - nz * (hw + 1.1);
            hashPush(lampChunks, Math.floor(px / 120), Math.floor(pz / 120), { x: lx2, z: lz2, rot, road: true });
            const tone = Math.abs(Math.sin(px * 0.13 + pz * 0.09));
            hashPush(treeChunks, Math.floor(px / 120), Math.floor(pz / 120), { x: px, z: pz, s: 1.05 + tone * 0.25, tone, kind: s % 56 < 28 ? 3 : 4 });
            hashPush(borderChunks, Math.floor(px / 120), Math.floor(pz / 120), { x: px + dx * 2.4, z: pz + dz * 2.4, y: 0.68, w: 2.1, russet: Math.sin(px) > 0.2 });
          }
          const tx = px - nx * side * (hw + 3.4), tz = pz - nz * side * (hw + 3.4);
          const tTone = Math.abs(Math.cos(tx * 0.07 - tz * 0.11));
          const kind = tTone < 0.22 ? 4 : tTone < 0.42 ? 3 : Math.floor(tTone * 3) % 3;
          hashPush(treeChunks, Math.floor(tx / 120), Math.floor(tz / 120), { x: tx, z: tz, s: 1.08 + tTone * 0.35, tone: tTone, kind });
        }
      } else if (tier === 2 && len > 22) {
        const s = len * 0.5;
        const px = ax + dx * s, pz = az + dz * s;
        if (!inShukhoRough(px, pz) && !inAmityTile(px, pz)) {
          hashPush(lampChunks, Math.floor(px / 120), Math.floor(pz / 120), { x: px + nx * (hw + 0.9), z: pz + nz * (hw + 0.9), rot: rot + Math.PI, road: true });
          const tx = px - nx * (hw + 2.6), tz = pz - nz * (hw + 2.6);
          const tone = Math.abs(Math.sin(tx * 0.11));
          hashPush(treeChunks, Math.floor(tx / 120), Math.floor(tz / 120), { x: tx, z: tz, s: 1.0 + tone * 0.3, tone, kind: Math.floor(tone * 4) % 3 });
        }
      }
    }
  }
}

const polyBounds = flat => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < flat.length; i += 2) {
    if (flat[i] < minX) minX = flat[i]; if (flat[i] > maxX) maxX = flat[i];
    if (flat[i + 1] < minZ) minZ = flat[i + 1]; if (flat[i + 1] > maxZ) maxZ = flat[i + 1];
  }
  return { minX, maxX, minZ, maxZ };
};

for (const [outer, holes, name] of ntData.waters) {
  const bb = polyBounds(outer);
  const wItem = { outer, holes, name, bb };
  const cx0 = Math.floor(bb.minX / CHUNK), cx1 = Math.floor(bb.maxX / CHUNK);
  const cz0 = Math.floor(bb.minZ / CHUNK), cz1 = Math.floor(bb.maxZ / CHUNK);
  for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) hashPush(waterChunks, cx, cz, wItem);
  if ((bb.maxX - bb.minX) * (bb.maxZ - bb.minZ) > 3000) {
    const nx0 = Math.floor(bb.minX / NAV_CELL), nx1 = Math.floor(bb.maxX / NAV_CELL);
    const nz0 = Math.floor(bb.minZ / NAV_CELL), nz1 = Math.floor(bb.maxZ / NAV_CELL);
    for (let nx = nx0; nx <= nx1; nx++) for (let nz = nz0; nz <= nz1; nz++) hashPush(wGrid, nx, nz, wItem);
  }
}

for (const [width, flat] of ntData.canals) {
  for (let i = 0; i < flat.length - 2; i += 2) {
    const mx = (flat[i] + flat[i + 2]) * 0.5, mz = (flat[i + 1] + flat[i + 3]) * 0.5;
    hashPush(canalChunks, Math.floor(mx / CHUNK), Math.floor(mz / CHUNK), [width, flat[i], flat[i + 1], flat[i + 2], flat[i + 3]]);
  }
}

for (const [tx, tz, sc10] of ntData.trees || []) {
  if (inShukhoRough(tx, tz) || inAmityTile(tx, tz)) continue;
  const tone = Math.abs(Math.sin(tx * 0.13 + tz * 0.09));
  hashPush(treeChunks, Math.floor(tx / 120), Math.floor(tz / 120), {
    x: tx, z: tz, s: (sc10 || 10) * 0.1, tone, kind: Math.floor(tone * 4) % 4,
  });
}

for (const [outer, holes, name] of ntData.parks) {
  const bb = polyBounds(outer);
  const cx0 = Math.floor(bb.minX / CHUNK), cx1 = Math.floor(bb.maxX / CHUNK);
  const cz0 = Math.floor(bb.minZ / CHUNK), cz1 = Math.floor(bb.maxZ / CHUNK);
  const item = { outer, holes, name, bb };
  for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) hashPush(parkChunks, cx, cz, item);
  const area = (bb.maxX - bb.minX) * (bb.maxZ - bb.minZ);
  if (area > 4000) {
    const step = area > 80000 ? 46 : 30;
    for (let gx = bb.minX + 18; gx < bb.maxX - 18; gx += step) {
      for (let gz = bb.minZ + 18; gz < bb.maxZ - 18; gz += step) {
        if (inShukhoRough(gx, gz) || inAmityTile(gx, gz) || !pointInFlatPoly(gx, gz, outer)) continue;
        const t = Math.abs(Math.sin(gx * 0.09 + gz * 0.13));
        hashPush(treeChunks, Math.floor(gx / 120), Math.floor(gz / 120), {
          x: gx + Math.sin(gz) * 5, z: gz + Math.cos(gx) * 5, s: 1.05 + t * 0.45, tone: t, kind: t < 0.25 ? 4 : t < 0.42 ? 3 : Math.floor(t * 3) % 3,
        });
      }
    }
  }
}

for (const [name, flat] of ntData.metro) {
  for (let i = 0; i < flat.length - 2; i += 2) {
    const mx = (flat[i] + flat[i + 2]) * 0.5, mz = (flat[i + 1] + flat[i + 3]) * 0.5;
    hashPush(metroChunks, Math.floor(mx / CHUNK), Math.floor(mz / CHUNK), [name, flat[i], flat[i + 1], flat[i + 2], flat[i + 3]]);
  }
}

function pointInFlatPoly(x, z, flat) {
  let inside = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const xi = flat[i], zi = flat[i + 1], xj = flat[j], zj = flat[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function nearRoad(x, z, pad = 2.0) {
  const arr = rGrid.get(Math.floor(x / NAV_CELL) + ':' + Math.floor(z / NAV_CELL));
  if (!arr) return false;
  for (let i = 0; i < arr.length; i++) {
    const [ax, az, bx, bz, hw] = arr[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) <= hw + pad) return true;
  }
  return false;
}

// Flat polygon rings use half-units relative to the building centre.
export function footprintHit(b, x, z, radius) {
  x = (x-b.x)*2; z = (z-b.z)*2;
  if (pointInFlatPoly(x,z,b.poly) && !b.holes?.some(h=>pointInFlatPoly(x,z,h))) return true;
  function nearEdge(loop) {
    for(let i=0,j=loop.length-2;i<loop.length;j=i,i+=2){
      const dx=loop[i]-loop[j], dz=loop[i+1]-loop[j+1];
      const rx=x-loop[j], rz=z-loop[j+1];
      const t=Math.max(0,Math.min(1,(rx*dx+rz*dz)/(dx*dx+dz*dz||1)));
      if((rx-dx*t)**2+(rz-dz*t)**2<4*radius*radius)return true;
    }
    return false;
  }
  return nearEdge(b.poly) || !!b.holes?.some(nearEdge);
}

export function isNewtownSurfaceBlocked(x, z) {
  if (x >= 20 && x <= 1365 && z >= 20 && z <= 1060) return false;
  if (nearRoad(x, z, 2.8)) return true;
  const cx = Math.floor(x / NAV_CELL), cz = Math.floor(z / NAV_CELL);
  const key = cx + ':' + cz;
  const blist = bGrid.get(key);
  if (blist) {
    for (let i = 0; i < blist.length; i++) {
      const b = blist[i];
      if (b.heroKind === 'park') continue;
      if (b.poly) { if(footprintHit(b,x,z,1.4)) return true; continue; }
      const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a);
      if (Math.abs(dx * c + dz * s) < b.w * 0.5 + 1.4 && Math.abs(dz * c - dx * s) < b.d * 0.5 + 1.4) return true;
    }
  }
  const wlist = wGrid.get(key);
  if (wlist) {
    for (let i = 0; i < wlist.length; i++) {
      const w = wlist[i];
      if (x < w.bb.minX || x > w.bb.maxX || z < w.bb.minZ || z > w.bb.maxZ) continue;
      if (pointInFlatPoly(x, z, w.outer) && !w.holes.some(h => pointInFlatPoly(x, z, h))) return true;
    }
  }
  return false;
}

const queryCellMap = (map, x, z, rad) => {
  const out = [];
  if (!rad) return out;
  const gx0 = Math.floor((x - rad) / 120), gx1 = Math.floor((x + rad) / 120);
  const gz0 = Math.floor((z - rad) / 120), gz1 = Math.floor((z + rad) / 120);
  const r2 = rad * rad;
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const arr = map.get(gx + ':' + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const it = arr[i];
        if ((it.x - x) ** 2 + (it.z - z) ** 2 <= r2) out.push(it);
      }
    }
  }
  return out;
};

export const queryNewtownTrees = (x, z, r = 106) => {
  if (x > 160 && x < 1200 && z > 160 && z < 880) return [];
  return queryCellMap(treeChunks, x, z, r);
};

export const queryNewtownBorders = (x, z, r = 73) => {
  if (x > 160 && x < 1200 && z > 160 && z < 880) return [];
  return queryCellMap(borderChunks, x, z, r);
};

export function newtownHit(x, z, r = 0.65) {
  if (x < NEWTOWN_BOUNDS.minX || x > NEWTOWN_BOUNDS.maxX || z < NEWTOWN_BOUNDS.minZ || z > NEWTOWN_BOUNDS.maxZ) return true;
  if (inAmityTile(x, z)) return amityHit(x, z, r);
  const cx = Math.floor(x / NAV_CELL), cz = Math.floor(z / NAV_CELL);
  const key = cx + ':' + cz;
  const blist = bGrid.get(key);
  if (blist && !nearRoad(x, z, 2.5)) {
    for (let i = 0; i < blist.length; i++) {
      const b = blist[i];
      if (b.heroKind) continue;
      if (b.poly) { if(footprintHit(b,x,z,r)) return true; continue; }
      const dx = x - b.x, dz = z - b.z;
      const c = Math.cos(b.a), s = Math.sin(b.a);
      const u = Math.abs(dx * c + dz * s), v = Math.abs(dz * c - dx * s);
      if (u < b.w * 0.5 + r && v < b.d * 0.5 + r) return true;
    }
  }
  const wlist = wGrid.get(key);
  if (wlist && !nearRoad(x, z, 3.5)) {
    for (let i = 0; i < wlist.length; i++) {
      const w = wlist[i];
      if (x < w.bb.minX || x > w.bb.maxX || z < w.bb.minZ || z > w.bb.maxZ) continue;
      if (pointInFlatPoly(x, z, w.outer)) {
        if (!w.holes.some(h => pointInFlatPoly(x, z, h))) return true;
      }
    }
  }
  return false;
}

for (const h of NEWTOWN_HEROES) {
  if (newtownHit(h.x, h.z, 1.2)) {
    let placed = false;
    for (let rad = 10; rad <= 75 && !placed; rad += 8) {
      for (let k = 0; k < 12 && !placed; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const px = Math.round(h.x + Math.cos(ang) * rad);
        const pz = Math.round(h.z + Math.sin(ang) * rad);
        if (!newtownHit(px, pz, 1.2)) {
          h.doorX = h.x; h.doorZ = h.z;
          h.x = px; h.z = pz;
          placed = true;
        }
      }
    }
  }
}

// Remove procedural neighbours of surveyed map points before drawing either LOD.
const featureChunks=new Map();
function detailChunk(x,z,f){hashPush(featureChunks,Math.floor(x/CHUNK),Math.floor(z/CHUNK),f)}
for(const f of district.fixtures){
  const [key,kind,x,z,rot,height]=f;
  if(kind!=='street_lamp'&&kind!=='tree'){detailChunk(x,z,f);continue}
  const tree=kind==='tree',map=tree?treeChunks:lampChunks;
  const range=tree?3.8:15;
  for(let ix=Math.floor((x-range)/120);ix<=Math.floor((x+range)/120);ix++)
    for(let iz=Math.floor((z-range)/120);iz<=Math.floor((z+range)/120);iz++){
      const id=ix+':'+iz,records=map.get(id);
      if(records)map.set(id,records.filter(p=>p.source||Math.hypot(p.x-x,p.z-z)>range));
    }
  const point={x,z,rot,height,...provenance(key,'fixtures')};
  const tone=Math.abs(Math.cos(x*.27+z));
  hashPush(map,Math.floor(x/120),Math.floor(z/120),tree?
    {...point,tone,s:height?Math.min(2.25,Math.max(.52,height/5.8)):1.1,kind:Math.floor(tone*5)%5}:
    {...point,road:true});
}
for(const f of district.surfaces)detailChunk(f[2][0],f[2][1],f);
for(const [key,kind,points] of district.paths){
  // Own each individual segment once even when a long path crosses the chunk seam.
  for(let i=2;i<points.length;i+=2)detailChunk((points[i-2]+points[i])/2,(points[i-1]+points[i+1])/2,[key,kind,points.slice(i-2,i+2)]);
}
export const STREET_VIEWS=viewpoints(NEWTOWN_BUILDINGS);
export const DETAILED_BLOCKS=NEWTOWN_BUILDINGS.filter(b=>b.evidence&&!b.heroCovered&&faceOf(b));
const vintage=DETAILED_BLOCKS.filter(b=>!b.model&&!b.postcard);
export const CITY_MODELS=DETAILED_BLOCKS.filter(b=>b.postcard);
export const CITY_VIEWS=CITY_MODELS.map(cityView);
export const CITY_COUNTERS=CITY_MODELS.filter(b=>['mishti','mallB','rosedale'].includes(b.postcard.key)).map(({postcard:m})=>({
  ...outside(m,0,m.key==='mishti'?4:4.4),type:'shop',name:m.key==='mishti'?'Mishti Hub':m.label+' · Chai',confidence:'filler'
}));
export const CAMPUS_MODELS=NEWTOWN_BUILDINGS.filter(b=>b.model);
export const CAMPUS_VIEWS=CAMPUS_MODELS.map(walkView);
const sxStudy = NEWTOWN_BUILDINGS.find(b => b.study);
const sxHero = NEWTOWN_HEROES.find(h => h.name === campusName);
if (sxHero && sxStudy) sxHero.outline = sxStudy;
export const STREET_INDEX=streetIndex(NEWTOWN_BUILDINGS);
export const CITY_STOPS = makeStops(newtownHit, nearRoad);
const spotChunks = new Map(), siteChunks = new Map();
for (const p of CITY_STOPS) hashPush(spotChunks,Math.floor(p.x/CHUNK),Math.floor(p.z/CHUNK),p);
for (const site of city.sites) {
  if(site.id===513994267) continue; // The integrated pilot owns campus ground and plantings.
  const x=site.path.filter((_,i)=>!(i%2)), z=site.path.filter((_,i)=>i%2);
  hashPush(siteChunks,Math.floor((Math.min(...x)+Math.max(...x))/(2*CHUNK)),
    Math.floor((Math.min(...z)+Math.max(...z))/(2*CHUNK)),{...site,wings:NEWTOWN_BUILDINGS.filter(b=>b.campus===site.id)});
}

// A map tap chooses a clear point outside the real outline. The label is a database
// reference, not a made-up building name or a claim that a door is located here.
export function inspectFootprint(x,z,valid){
  const list=bGrid.get(Math.floor(x/NAV_CELL)+':'+Math.floor(z/NAV_CELL))||[];
  const b=list.find(p=>(p.source||p.evidence||p.street)&&p.poly&&footprintHit(p,x,z,0));
  if(!b)return null;
  const [provider,uid]=(b.source||b.evidence?.source||b.street.source).split(':');
  const height=b.heightConfidence==='real-mapped'?b.height+' m mapped':
    b.street?.levels?b.street.levels+' levels mapped':b.levelsMapped?b.floors+' levels mapped':b.heightConfidence==='photo-estimated'?'Photo-estimated height':'Height unknown';
  const info={outline:b,name:b.postcard?.label || b.evidence?.title || (provider==='OSM'?'OSM ':'Overture ')+uid.slice(0,9),
    evidence:(b.source_date||b.street?.source_date)+' · '+height+' · Exterior only'};
  const v=b.poly;let best=Infinity,point=null;
  for(let i=0;i<v.length;i+=2){
    const j=(i+2)%v.length,u=b.x+v[i]/2,w=b.z+v[i+1]/2;
    const dx=(v[j]-v[i])/2,dz=(v[j+1]-v[i+1])/2,len=Math.hypot(dx,dz);
    if(!len)continue;
    const t=Math.max(.05,Math.min(.95,((x-u)*dx+(z-w)*dz)/(len*len)));
    for(const offset of [2.2,-2.2,4,-4]){
      const a=u+dx*t-offset*dz/len,c=w+dz*t+offset*dx/len;
      const cost=Math.hypot(x-a,z-c)+(nearRoad(a,c,4)?0:8);
      if(cost>=best||footprintHit(b,a,c,.85)||!valid(a,c))continue;
      best=cost;point={...info,x:a,z:c,yaw:Math.atan2(a-x,c-z)};
    }
  }
  return point;
}

export function nearbyNewtownDoor(p) {
  const cx = Math.floor(p.x / NAV_CELL), cz = Math.floor(p.z / NAV_CELL);
  let best = null;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const list = bGrid.get((cx + dx) + ':' + (cz + dz));
      if (!list) continue;
      for (const b of list) {
        if (b.showcase || b.heroKind === 'park' || b.campus || b.source) continue;
        const rx = p.x - b.x, rz = p.z - b.z;
        const reach = b.heroKind ? 22 : Math.max(b.w, b.d) * 0.5 + 6.5;
        if (Math.abs(rx) > reach || Math.abs(rz) > reach) continue;
        const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0);
        const u = Math.abs(rx * c + rz * s), v = Math.abs(rz * c - rx * s);
        const d = b.heroKind
          ? Math.min(Math.hypot(rx, rz), b.doorX !== undefined ? Math.hypot(p.x - b.doorX, p.z - b.doorZ) : Infinity)
          : Math.hypot(Math.max(0, u - b.w * 0.35), Math.max(0, v - b.d * 0.5 - 3.0));
        if (d < (b.heroKind ? 24 : 6.0) && (!best || d < best.d)) {
          best = { d, type: 'entrance', b, name: b.name };
        }
      }
    }
  }
  return best;
}

let navGraph = null;
function buildNavGraph() {
  if (navGraph) return navGraph;
  const nodes = new Map();
  const rev = [];
  const adj = [];
  const snap = (x, z) => {
    const kx = Math.floor(x / 8 + 0.5) * 8, kz = Math.floor(z / 8 + 0.5) * 8;
    const key = kx + ':' + kz;
    let id = nodes.get(key);
    if (id === undefined) { id = rev.length; nodes.set(key, id); rev.push([kx, kz]); adj.push([]); }
    return id;
  };
  const link = (u, v, mul = 1) => {
    if (u === v) return;
    const d = Math.hypot(rev[u][0] - rev[v][0], rev[u][1] - rev[v][1]) * mul;
    adj[u].push([v, d]); adj[v].push([u, d]);
  };
  for (const [tier, flat] of ntData.roads) {
    const mul = tier === 0 ? 0.85 : tier === 1 ? 0.95 : tier === 2 ? 1.05 : tier === 4 ? 1.15 : 1.25;
    for (let i = 0; i < flat.length - 2; i += 2) link(snap(flat[i], flat[i + 1]), snap(flat[i + 2], flat[i + 3]), mul);
  }
  const traceSpine = pts => {
    for (let i = 0; i < pts.length - 1; i++) link(snap(pts[i][0], pts[i][1]), snap(pts[i + 1][0], pts[i + 1][1]), 0.9);
  };
  traceSpine([[711, 559], [711, 530], [708, 420], [1118, 420], [1292, 420], [1332, 420], [1345, 420]]);
  traceSpine([[1292, 420], [1312, 596], [1292, 740], [1278, 898], [1290, 908]]);
  traceSpine([[708, 420], [401, 420], [212, 420], [90, 420], [-25, 420]]);
  traceSpine([[1254, 898], [1278, 898]]);

  const okGraphNode = i => !newtownHit(rev[i][0], rev[i][1], 0.72);
  const startSeed = snap(1290, 908);
  const mainComp = new Uint8Array(rev.length);
  const bfsMain = seed => {
    const q = [seed];
    mainComp[seed] = 1;
    for (let qi = 0; qi < q.length; qi++) {
      for (const [v] of adj[q[qi]]) if (!mainComp[v] && okGraphNode(v)) { mainComp[v] = 1; q.push(v); }
    }
  };
  bfsMain(startSeed);
  const cellMap = new Map();
  const addCell = i => {
    const ck = Math.floor(rev[i][0] / 120) + ':' + Math.floor(rev[i][1] / 120);
    let arr = cellMap.get(ck); if (!arr) cellMap.set(ck, (arr = [])); arr.push(i);
  };
  for (let i = 0; i < rev.length; i++) if (mainComp[i]) addCell(i);

  const linkToMain = (tx, tz) => {
    let px = tx, pz = tz;
    if (newtownHit(px, pz, 0.72)) {
      for (let rad = 6; rad <= 48; rad += 6) {
        let found = false;
        for (let k = 0; k < 12 && !found; k++) {
          const ang = (k / 12) * Math.PI * 2;
          const cx = Math.round(tx + Math.cos(ang) * rad), cz = Math.round(tz + Math.sin(ang) * rad);
          if (!newtownHit(cx, cz, 0.72)) { px = cx; pz = cz; found = true; }
        }
        if (found) break;
      }
    }
    const p = snap(px, pz);
    if (mainComp[p] || newtownHit(rev[p][0], rev[p][1], 0.72)) return;
    let best = -1, bd = Infinity;
    for (let i = 0; i < rev.length; i++) {
      if (!mainComp[i] || newtownHit(rev[i][0], rev[i][1], 0.72)) continue;
      const d = Math.hypot(rev[i][0] - rev[p][0], rev[i][1] - rev[p][1]);
      if (d < bd) { bd = d; best = i; }
    }
    if (best !== -1) {
      link(p, best, 1.0);
      bfsMain(p);
      addCell(p);
    }
  };
  for (const h of NEWTOWN_HEROES) linkToMain(h.x, h.z);
  cellMap.clear();
  for (let i = 0; i < rev.length; i++) if (mainComp[i]) addCell(i);
  navGraph = { rev, adj, cellMap };
  return navGraph;
}

export function planNewtownRoute(start, end) {
  const { rev, adj, cellMap } = buildNavGraph();
  const okNode = i => !newtownHit(rev[i][0], rev[i][1], 0.72);
  const findNearest = (x, z) => {
    const cx = Math.floor(x / 120), cz = Math.floor(z / 120);
    let best = -1, bestD = Infinity;
    for (let rad = 0; rad <= 10; rad++) {
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) !== rad && Math.abs(dz) !== rad) continue;
          const arr = cellMap.get((cx + dx) + ':' + (cz + dz));
          if (!arr) continue;
          for (const i of arr) {
            if (!okNode(i)) continue;
            const d = Math.hypot(rev[i][0] - x, rev[i][1] - z);
            if (d < bestD) { bestD = d; best = i; }
          }
        }
      }
      if (best !== -1 && rad >= 1) break;
    }
    if (best === -1) {
      for (let i = 0; i < rev.length; i++) {
        if (!adj[i].length || !okNode(i)) continue;
        const d = Math.hypot(rev[i][0] - x, rev[i][1] - z);
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    return best;
  };
  const s = findNearest(start.x, start.z), g = findNearest(end.x, end.z);
  if (s === -1 || g === -1) return [];
  if (s === g) return [{ x: start.x, z: start.z }, { x: end.x, z: end.z }];

  const n = rev.length, dist = new Float32Array(n).fill(Infinity), parent = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const gx = rev[g][0], gz = rev[g][1], heap = [];
  const push = (u, f) => { let i = heap.length; heap.push({ u, f }); while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= f) break; heap[i] = heap[p]; i = p; } heap[i] = { u, f }; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; while (2 * i + 1 < heap.length) { let k = 2 * i + 1; if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++; if (last.f <= heap[k].f) break; heap[i] = heap[k]; i = k; } heap[i] = last; } return top.u; };
  dist[s] = 0; push(s, Math.hypot(rev[s][0] - gx, rev[s][1] - gz));
  while (heap.length) {
    const u = pop();
    if (closed[u]) continue; closed[u] = 1;
    if (u === g) { const pts = [{ x: end.x, z: end.z }]; let cur = g; while (cur !== -1) { pts.push({ x: rev[cur][0], z: rev[cur][1] }); cur = parent[cur]; } pts.push({ x: start.x, z: start.z }); return pts.reverse(); }
    for (const [v, w] of adj[u]) {
      if (closed[v] || (v !== g && !okNode(v))) continue;
      const nd = dist[u] + w;
      if (nd < dist[v]) { dist[v] = nd; parent[v] = u; push(v, nd + Math.hypot(rev[v][0] - gx, rev[v][1] - gz) * 0.85); }
    }
  }
  return [];
}

export function newtownTrafficSegments(x, z, radius = 480) {
  const out = [], r2 = radius * radius;
  for (let i = 0; i < DRIVABLE_SEGS.length; i++) {
    const s = DRIVABLE_SEGS[i], mx = (s.ax + s.bx) * 0.5, mz = (s.az + s.bz) * 0.5;
    if ((mx - x) ** 2 + (mz - z) ** 2 < r2) out.push(s);
  }
  return out;
}

function polyShape(outer, holes = []) {
  const shape = new T.Shape();
  for (let i = 0; i < outer.length; i += 2) {
    const px = outer[i], pz = -outer[i + 1];
    if (i === 0) shape.moveTo(px, pz); else shape.lineTo(px, pz);
  }
  shape.closePath();
  for (const h of holes) {
    if (h.length < 6) continue;
    const path = new T.Path();
    for (let i = 0; i < h.length; i += 2) {
      const hx = h[i], hz = -h[i + 1];
      if (i === 0) path.moveTo(hx, hz); else path.lineTo(hx, hz);
    }
    path.closePath(); shape.holes.push(path);
  }
  return shape;
}

function makeMonumentSign(title, sub, bg, fg, acc) {
  const cv = document.createElement('canvas');
  cv.width = 768; cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 768, 192);
  g.strokeStyle = acc; g.lineWidth = 8; g.strokeRect(8, 8, 752, 176);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 54px -apple-system, system-ui, sans-serif';
  g.fillText(title, 384, 72, 700);
  g.fillStyle = acc; g.font = '700 28px -apple-system, system-ui, sans-serif';
  g.fillText(sub, 384, 134, 680);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25, roughness: 0.35, side: T.DoubleSide });
}

// =========================================================================
// 2D INTERACTIVE MAP RENDERER (Action Areas I, II & III, Metro, Lakes)
// =========================================================================
export function drawNewtownAtlas(g, cx, cz, k, isMini, halfW, halfH) {
  const x0 = cx - halfW, x1 = cx + halfW, z0 = cz - halfH, z1 = cz + halfH;
  const cx0 = Math.floor(x0 / CHUNK), cx1 = Math.floor(x1 / CHUNK);
  const cz0 = Math.floor(z0 / CHUNK), cz1 = Math.floor(z1 / CHUNK);

  g.fillStyle = isMini ? '#5c6658' : '#131b18';
  g.fillRect(NEWTOWN_BOUNDS.minX, NEWTOWN_BOUNDS.minZ, NEWTOWN_BOUNDS.maxX - NEWTOWN_BOUNDS.minX, NEWTOWN_BOUNDS.maxZ - NEWTOWN_BOUNDS.minZ);

  if (!isMini&&k>.18) for (const {path,group} of district.parcels) {
    g.fillStyle=group==='work'?'#24344a':'#3e3829';
    g.beginPath();for(let j=0;j<path.length;j+=2)g.lineTo(path[j],path[j+1]);
    g.closePath();g.fill();
  }
  if (k>.18) for (const {path,type} of city.sites) {
    g.fillStyle = type==='hospital'?'#694449':'#265553';
    g.beginPath();
    for(let i=0;i<path.length;i+=2)g.lineTo(path[i],path[i+1]);
    g.closePath();g.fill();
  }
  const seenPk = new Set();
  g.fillStyle = isMini ? '#5f7356' : '#1d3225';
  for (let ix = cx0; ix <= cx1; ix++) for (let iz = cz0; iz <= cz1; iz++) {
    for (const pk of parkChunks.get(ix + ':' + iz) || []) {
      if (seenPk.has(pk)) continue; seenPk.add(pk);
      g.beginPath();
      for (let i = 0; i < pk.outer.length; i += 2) { if (i === 0) g.moveTo(pk.outer[i], pk.outer[i + 1]); else g.lineTo(pk.outer[i], pk.outer[i + 1]); }
      g.closePath(); g.fill();
    }
  }

  if(!isMini&&k>.75){
    g.save();g.lineCap='round';g.lineWidth=Math.max(1.2,1/k);
    for(let ix=cx0;ix<=cx1;ix++)for(let iz=cz0;iz<=cz1;iz++){
      for(const [,kind,a] of featureChunks.get(ix+':'+iz)||[]){
        if(!Array.isArray(a))continue;
        g.beginPath();
        for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
        if(['pitch','playground','swimming_pool','parking'].includes(kind)){
          g.fillStyle=kind==='parking'?'#4b5052':kind==='swimming_pool'?'#337f93':'#437353';
          g.fill();
        }else{
          g.strokeStyle=kind==='cycleway'?'#c97e63':'#978b72';g.stroke();
        }
      }
    }
    g.restore();
  }

  const seenW = new Set();
  g.fillStyle = isMini ? '#4c7491' : '#21536b';
  for (let ix = cx0; ix <= cx1; ix++) for (let iz = cz0; iz <= cz1; iz++) {
    for (const wt of waterChunks.get(ix + ':' + iz) || []) {
      if (seenW.has(wt)) continue; seenW.add(wt);
      g.beginPath();
      for (let i = 0; i < wt.outer.length; i += 2) { if (i === 0) g.moveTo(wt.outer[i], wt.outer[i + 1]); else g.lineTo(wt.outer[i], wt.outer[i + 1]); }
      g.closePath(); g.fill();
      if (!isMini) { g.strokeStyle = 'rgba(130, 210, 240, 0.25)'; g.lineWidth = 2.5 / k; g.stroke(); }
      if (wt.holes?.length) {
        g.save(); g.fillStyle = isMini ? '#5f7356' : '#1d3225';
        for (const h of wt.holes) {
          g.beginPath(); for (let i = 0; i < h.length; i += 2) { if (i === 0) g.moveTo(h[i], h[i + 1]); else g.lineTo(h[i], h[i + 1]); }
          g.closePath(); g.fill();
        }
        g.restore();
      }
    }
    for (const [cw, ax, az, bx, bz] of canalChunks.get(ix + ':' + iz) || []) {
      g.save(); g.strokeStyle = isMini ? '#4c7491' : '#21536b'; g.lineWidth = Math.max(cw, 2.2 / k); g.lineCap = 'round';
      g.beginPath(); g.moveTo(ax, az); g.lineTo(bx, bz); g.stroke(); g.restore();
    }
  }

  g.lineJoin = 'round'; g.lineCap = 'round';
  const showMinor = isMini || k > 0.22;
  const seenR = new Set();
  const visibleRoads = [];
  for (let ix = cx0; ix <= cx1; ix++) for (let iz = cz0; iz <= cz1; iz++) {
    for (const r of roadChunks.get(ix + ':' + iz) || []) {
      if (seenR.has(r) || (!showMinor && r.tier >= 2)) continue;
      seenR.add(r); visibleRoads.push(r);
    }
  }
  visibleRoads.sort((a, b) => b.tier - a.tier);
  for (const r of visibleRoads) {
    const w = r.tier === 0 ? Math.max(22, 4.6 / k) : r.tier === 1 ? Math.max(13, 2.8 / k) : r.tier === 2 ? Math.max(8, 1.5 / k) : Math.max(5.5, 0.9 / k);
    g.strokeStyle = isMini ? (r.tier <= 1 ? '#cbc9c2' : '#9c9e99') : (r.tier === 0 ? '#dfb868' : r.tier === 1 ? '#6b7884' : '#39424a');
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i < r.flat.length; i += 2) { if (i === 0) g.moveTo(r.flat[i], r.flat[i + 1]); else g.lineTo(r.flat[i], r.flat[i + 1]); }
    g.stroke();
  }

  if (!isMini) {
    g.save(); g.strokeStyle = '#ff8533'; g.lineWidth = Math.max(8, 2.8 / k); g.setLineDash([14 / k, 8 / k]);
    for (const [, flat] of ntData.metro) {
      g.beginPath(); for (let i = 0; i < flat.length; i += 2) { if (i === 0) g.moveTo(flat[i], flat[i + 1]); else g.lineTo(flat[i], flat[i + 1]); } g.stroke();
    }
    g.restore();
  }

  if (isMini || k > 0.14) {
    const visibleB = [];
    for (let ix = cx0; ix <= cx1; ix++) for (let iz = cz0; iz <= cz1; iz++) {
      for (const b of bldChunks.get(ix + ':' + iz) || []) visibleB.push(b);
    }
    drawMap3DBuildings2D(g, visibleB, k, isMini);
  }

  // Highlight Codex audited GIS pilot cell (T_-9_10 at Amity University)
  if (!isMini && AMITY_TILE_BOUNDS.tilePoly) {
    g.save();
    g.beginPath();
    AMITY_TILE_BOUNDS.tilePoly.forEach(([px, pz], idx) => (idx === 0 ? g.moveTo(px, pz) : g.lineTo(px, pz)));
    g.closePath();
    g.fillStyle = 'rgba(56, 193, 167, 0.14)';
    g.fill();
    g.strokeStyle = '#38c1a7';
    g.lineWidth = Math.max(4, 1.8 / k);
    g.setLineDash([10 / k, 6 / k]);
    g.stroke();
    g.restore();
  }

  // Highlight close-up Street Elevations (161 buildings) when zoomed in, plus Modeled Campus Studies at all map zooms
  if (!isMini && k > 0.28) {
    g.save();
    g.strokeStyle = 'rgba(90, 200, 250, 0.45)';
    g.lineWidth = Math.max(1.5, 1.3 / k);
    for (const b of DETAILED_BLOCKS) {
      if (!b.poly || b.x < x0 || b.x > x1 || b.z < z0 || b.z > z1) continue;
      g.beginPath();
      for (let i = 0; i < b.poly.length; i += 2) {
        const px = b.x + b.poly[i] * 0.5, pz = b.z + b.poly[i + 1] * 0.5;
        if (i === 0) g.moveTo(px, pz); else g.lineTo(px, pz);
      }
      g.closePath();
      g.stroke();
    }
    g.restore();
  }

  if (!isMini && k > 0.11) {
    g.save();
    g.fillStyle = 'rgba(124, 242, 203, 0.28)';
    g.strokeStyle = '#7cf2cb';
    g.lineWidth = Math.max(2.6, 1.9 / k);
    for (const b of [...CAMPUS_MODELS, ...CITY_MODELS, sxStudy]) {
      if (!b?.poly || b.x < x0 || b.x > x1 || b.z < z0 || b.z > z1) continue;
      g.beginPath();
      for (let i = 0; i < b.poly.length; i += 2) {
        const px = b.x + b.poly[i] * 0.5, pz = b.z + b.poly[i + 1] * 0.5;
        if (i === 0) g.moveTo(px, pz); else g.lineTo(px, pz);
      }
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  // Signalized junctions (Kolkata_digital-Twin 14 traffic signal gantries)
  if (!isMini && k > 0.5) {
    g.save();
    g.fillStyle = '#ffd166';
    g.strokeStyle = '#101418';
    g.lineWidth = 1.2 / k;
    for (const sg of ntData.signals || []) {
      const sx = sg[0], sz = sg[1];
      if (sx < x0 || sx > x1 || sz < z0 || sz > z1) continue;
      g.beginPath();
      g.arc(sx, sz, 4 / k, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  if (!isMini && k < 0.35) {
    g.save(); g.font = `800 ${Math.round(13 / k)}px -apple-system,system-ui,sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,0.22)';
    for (const [label, zx, zz] of [
      ['ACTION AREA I', -5350, 1280], ['ACTION AREA II', -4600, -520], ['ACTION AREA III', -1050, 1550],
      ['ECO PARK', -5250, -1380], ['SALT LAKE SEC V', -7550, 2150], ['SHUKHOBRISHTI', 680, 540],
      ['NEW TOWN BUS STAND', -6070, 1240], ['AMITY T_-9_10', -2860, -1668], ['NORTH DISTRICT', -4500, -5000]
    ]) {
      g.fillText(label, zx, zz);
    }
    g.restore();
  }
}

// =========================================================================
// GTA-GRADE SHADERS, BLENDER HERO DECODER & POLYGON EXTRUSION HELPERS
// =========================================================================
function buildBevelledKerbGeometry() {
  const pos = [], index = [], rgb = [];
  const section = [[0, -0.14], [0, 0.069], [0.024, 0.096], [0.161, 0.096], [0.184, 0.074], [0.184, -0.14]];
  for (const k of [-0.5, 0.5]) for (const [z, y] of section) {
    pos.push(k, y, z);
    const v = y < 0 ? 0.32 : y < 0.07 ? 0.74 : 1;
    rgb.push(v, v, v);
  }
  for (let j = 0; j < 5; j++) index.push(j, j + 1, j + 6, j + 1, j + 7, j + 6);
  for (const i of [0, 6]) for (let j = 1; j < 5; j++) index.push(i, i + j, i + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

// Instanced multi-story parallax shader glass (fragment-level flatSeed across all heights)
function makeCityGlazingMaterial(scene) {
  const dusk = scene.userData.dusk ??= { value: 0 };
  const mat = new T.MeshStandardMaterial({ color: '#637c86', roughness: 0.22, metalness: 0.25, emissive: '#ffc375', emissiveIntensity: 0 });
  mat.customProgramCacheKey = () => 'cityGlazingV3';
  mat.onBeforeCompile = s => {
    s.uniforms.dusk = dusk;
    s.vertexShader = 'uniform float dusk; varying vec3 paneRay; varying vec2 tileCoord; varying vec3 boxBasePos; varying float spandrelCut;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float faceW = abs(normal.x) > .5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
        float faceH = length(instanceMatrix[1].xyz);
        vec2 uvW = vec2(abs(normal.x) > .5 ? position.z + .5 : position.x + .5, position.y + .5);
        float panels = max(2., floor(faceW / 2.25 + .5));
        float stories = max(1., floor(faceH / 3.1 + .5));
        tileCoord = vec2(uvW.x * panels, uvW.y * stories);
        spandrelCut = step(.45, abs(normal.y));
        vec3 towardEye = cameraPosition - (instanceMatrix * vec4(position, 1.)).xyz;
        vec3 horizontal = normalize(abs(normal.x) > .5 ? instanceMatrix[2].xyz : instanceMatrix[0].xyz);
        paneRay = vec3(dot(towardEye, horizontal), towardEye.y, abs(dot(towardEye, cross(horizontal, vec3(0., 1., 0.)))));
        boxBasePos = instanceMatrix[3].xyz;
      `);
    s.fragmentShader = 'uniform float dusk; varying vec3 paneRay; varying vec2 tileCoord; varying vec3 boxBasePos; varying float spandrelCut;\n' +
      s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        if (spandrelCut > .5) {
          diffuseColor.rgb = vec3(.72, .71, .68);
          totalEmissiveRadiance = vec3(0.);
        } else {
          float heightW = fract(tileCoord.y), paneX = fract(tileCoord.x);
          float flatSeed = fract(dot(boxBasePos, vec3(.083, .377, .137)) + floor(tileCoord.y) * .173 + floor(tileCoord.x) * .317);
          float bandMask = smoothstep(.18, .22, heightW) * (1. - smoothstep(.86, .90, heightW));
          float curtain = step(.62, flatSeed) * smoothstep(.14, .18, abs(paneX - .5));
          float mullion = 1. - smoothstep(.022, .052, min(paneX, 1. - paneX));
          float border = max(mullion, 1. - bandMask);
          vec3 cool = diffuseColor.rgb * (.64 + heightW * .62 + flatSeed * .32);
          vec2 front = vec2(paneX, heightW);
          vec2 rear = front - paneRay.xy / max(paneRay.z, .65) * vec2(.22, .40);
          vec2 edge = min(rear, 1. - rear);
          float backWall = smoothstep(0., .03, min(edge.x, edge.y));
          float slats = step(.41, flatSeed) * step(flatSeed, .63) * step(.56, front.y) * smoothstep(.68, .84, fract(front.y * 16.));
          float cornice = 1. - smoothstep(.012, .035, abs(rear.y - .82));
          float silk = .54 + .18 * cos(tileCoord.x * 32. + flatSeed * 10.);
          float reflectance = pow(1. - clamp(paneRay.z / max(.01, length(paneRay)), 0., 1.), 3.);
          float skyBand = smoothstep(-.12, .06, normalize(paneRay).y + .1 * sin(flatSeed * 60.));
          cool = mix(cool * .64, cool * 1.24, backWall) * (.74 + .26 * smoothstep(0., .3, rear.y));
          cool = mix(cool, vec3(.47, .63, .75), (.14 + reflectance * .52) * skyBand * (1. - dusk * .85));
          float grille = step(.79, flatSeed) * step(front.y, .77) * max(step(.935, fract(front.y * 6.)), step(.935, fract(front.x * 7.)));
          cool += vec3(.09, .076, .054) * (slats + cornice * backWall);
          cool *= 1. - .52 * grille;
          float litRoom = step(.36, fract(flatSeed * 7.31));
          totalEmissiveRadiance *= litRoom * bandMask * (.32 + .68 * backWall) * (.82 + flatSeed * .28) * (1. - slats * .6) * (1. - border);
          vec3 glassCol = mix(cool, vec3(.44, .36, .28) * silk, curtain * .63);
          vec3 spandrelCol = mix(vec3(.24, .28, .31), vec3(.84, .82, .77), step(.86, heightW) + (1. - step(.18, heightW)));
          diffuseColor.rgb = mix(glassCol, spandrelCol, border);
          totalEmissiveRadiance *= mix(vec3(.89, .72, .61), vec3(.81, .94, 1.), flatSeed) * (.41 + .58 * heightW) * mix(1., silk, curtain);
        }
      `);
  };
  return mat;
}

// World-Space Triplanar Multi-Story Architectural Curtain Shader (works on curved Blender Hero rings & complex OSM polygons!)
function makeWorldGlazingMaterial(scene) {
  const dusk = scene.userData.dusk ??= { value: 0 };
  const mat = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.18, metalness: 0.30, emissive: '#ffc375', emissiveIntensity: 0 });
  mat.customProgramCacheKey = () => 'worldGlazingV1';
  mat.onBeforeCompile = s => {
    s.uniforms.dusk = dusk;
    s.vertexShader = 'uniform float dusk; varying vec3 wPos; varying vec3 wNrm; varying vec3 wTang;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        wPos = (modelMatrix * vec4(position, 1.)).xyz;
        wNrm = normalize(mat3(modelMatrix) * normal);
        wTang = abs(wNrm.y) < .88 ? normalize(vec3(-wNrm.z, 0., wNrm.x)) : vec3(1., 0., 0.);
      `);
    s.fragmentShader = 'uniform float dusk; varying vec3 wPos; varying vec3 wNrm; varying vec3 wTang;\n' +
      s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        if (abs(wNrm.y) > .62) {
          diffuseColor.rgb = vec3(.70, .71, .73);
          totalEmissiveRadiance = vec3(0.);
        } else {
          float u = dot(wPos, wTang) / 2.4;
          float v = wPos.y / 3.1;
          float heightW = fract(v), paneX = fract(u);
          float flatSeed = fract(sin(dot(floor(vec2(u, v)), vec2(12.9898, 78.233)) + floor(wPos.x * .02 + wPos.z * .02) * 3.1) * 43758.5453);
          float bandMask = smoothstep(.16, .21, heightW) * (1. - smoothstep(.87, .91, heightW));
          float mullion = 1. - smoothstep(.024, .054, min(paneX, 1. - paneX));
          float border = max(mullion, 1. - bandMask);
          vec3 towardEye = normalize(cameraPosition - wPos);
          float fresnel = pow(1. - clamp(abs(dot(towardEye, wNrm)), 0., 1.), 3.);
          float skyBand = smoothstep(-.15, .15, towardEye.y + .1 * sin(flatSeed * 40.));
          float curtain = step(.60, flatSeed) * smoothstep(.15, .20, abs(paneX - .5));
          vec3 glassCol = diffuseColor.rgb * (.68 + heightW * .56 + flatSeed * .30);
          glassCol = mix(glassCol, vec3(.48, .66, .79), (.18 + fresnel * .56) * skyBand * (1. - dusk * .82));
          glassCol = mix(glassCol, vec3(.42, .34, .26), curtain * .55);
          vec3 spandrel = mix(vec3(.22, .26, .29), vec3(.78, .77, .74), step(.86, heightW) + (1. - step(.17, heightW)));
          diffuseColor.rgb = mix(glassCol, spandrel, border);
          float lit = step(.38, fract(flatSeed * 9.7)) * bandMask * (1. - border);
          totalEmissiveRadiance *= lit * mix(vec3(.92, .74, .58), vec3(.80, .93, 1.), flatSeed);
        }
      `);
  };
  return mat;
}

function decodeHeroBuffer(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  const dv = new DataView(bytes.buffer);
  const vCount = (len / 12) | 0;
  const pos = new Float32Array(vCount * 3);
  const nrm = new Float32Array(vCount * 3);
  const col = new Float32Array(vCount * 3);
  const c = new T.Color();
  for (let i = 0, o = 0; i < vCount; i++, o += 12) {
    const p3 = i * 3;
    pos[p3] = dv.getInt16(o, true) * 0.02;
    pos[p3 + 1] = dv.getInt16(o + 2, true) * 0.02;
    pos[p3 + 2] = dv.getInt16(o + 4, true) * 0.02;
    nrm[p3] = dv.getInt8(o + 6) / 127;
    nrm[p3 + 1] = dv.getInt8(o + 7) / 127;
    nrm[p3 + 2] = dv.getInt8(o + 8) / 127;
    c.setRGB(bytes[o + 9] / 255, bytes[o + 10] / 255, bytes[o + 11] / 255, T.SRGBColorSpace);
    col[p3] = c.r; col[p3 + 1] = c.g; col[p3 + 2] = c.b;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nrm, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  return geo;
}

export function createNewtown(scene, software = false, coarse = false, assets = {}) {
  if (software || typeof document === 'undefined') return { update() {}, root: null };

  const root = new T.Group();
  root.name = 'NewTownCity';
  scene.add(root);

  // Full Unreal PBR materials shared with Shapoorji
  const matRoadMain = new T.MeshStandardMaterial({ color: '#637485', roughness: 0.92, metalness: 0 });
  surface(matRoadMain, '#637485', false, scene);

  const matSidewalk = new T.MeshStandardMaterial({ color: '#c9c2b5', roughness: 0.88, metalness: 0 });
  surface(matSidewalk, '#c9c2b5', false, scene);

  const matApron = new T.MeshStandardMaterial({ color: '#bdbeb9', roughness: 0.88, metalness: 0 });
  surface(matApron, '#bdbeb9', false, scene);

  const matPark = new T.MeshStandardMaterial({ color: '#86ac60', roughness: 0.95, metalness: 0 });
  surface(matPark, '#86ac60', false, scene);

  const matWater = new T.MeshStandardMaterial({ color: '#2f5a54', roughness: 0.29, metalness: 0.18 });
  surface(matWater, '#2f5a54', false, scene);

  const matPlaster = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, metalness: 0 });
  surface(matPlaster, '#f0eee8', false, scene);

  const matVtxPlaster = new T.MeshStandardMaterial({ color: '#f4f2ec', vertexColors: true, roughness: 0.78, metalness: 0.05 });
  surface(matVtxPlaster, '#f0eee8', false, scene);

  const matVtxPaving = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.88 });
  surface(matVtxPaving, '#c9c2b5', false, scene);

  const matVtxLawn = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.94 });
  surface(matVtxLawn, '#86ac60', false, scene);

  const matVtxWater = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.24, metalness: 0.18 });
  surface(matVtxWater, '#2f5a54', false, scene);

  const matVtxAccent = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.28, metalness: 0.60, emissive: '#d6a442', emissiveIntensity: 0.16 });
  const matVtxGlow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

  const matTrim = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.04 });
  surface(matTrim, '#ebe6da', false, scene);

  const matRoofPitched = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0.02 });
  surface(matRoofPitched, '#d27a57', false, scene);

  const matStiltDark = new T.MeshStandardMaterial({ color: '#3b4042', roughness: 0.84 });
  surface(matStiltDark, '#43474a', false, scene);

  const matCityGlazing = makeCityGlazingMaterial(scene);
  const matWorldGlazing = makeWorldGlazingMaterial(scene);

  const matKerb = new T.MeshStandardMaterial({ roughness: 0.89, vertexColors: true, side: T.DoubleSide });
  stoneFinish(matKerb);

  const matStripe = new T.MeshBasicMaterial({ color: '#f2eee0' });
  const matMetroDeck = new T.MeshStandardMaterial({ color: '#d8d4ca', roughness: 0.82 });
  surface(matMetroDeck, '#c9c2b5', false, scene);
  const matMetroOrange = new T.MeshStandardMaterial({ color: '#e86a24', roughness: 0.45 });
  const matMetroPier = new T.MeshStandardMaterial({ color: '#9e9b93', roughness: 0.88 });
  surface(matMetroPier, '#aba596', false, scene);

  const matTreeFar = assets.treeMat || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide });
  const matRepoRibbon = makeRepoRibbonMaterial(scene);
  const matRepoBuilding = makeRepoBuildingMaterial(scene);
  const repoTrees = makeRepoTreeResources();

  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const hipRoofGeo = new T.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI * 0.25); // clean square/rect hip roof!
  const kerbGeo = buildBevelledKerbGeometry();
  const farTreeGeo = assets.treeGeo || boxGeo;

  const slotMatMap = {
    plaster: matVtxPlaster,
    glass: matWorldGlazing,
    paving: matVtxPaving,
    lawn: matVtxLawn,
    water: matVtxWater,
    accent: matVtxAccent,
    glow: matVtxGlow,
  };

  // =========================================================================
  // MOUNT ALL 19 BESPOKE BLENDER 5.3.0 LANDMARK MODELS + METRO STATIONS + GANTRIES
  // =========================================================================
  const sky = new T.Group();
  sky.name = 'NewTownSkyline';
  root.add(sky);

  for (const h of HERO_PLACEMENTS) {
    const packed = ntLandmarks[h.key];
    if (!packed) continue;
    const g = new T.Group();
    g.name = h.key;
    g.position.set(h.x, 0, h.z);
    g.rotation.y = h.ry;
    for (const [slot, b64] of Object.entries(packed)) {
      const mat = slotMatMap[slot] || matVtxPlaster;
      const m = new T.Mesh(decodeHeroBuffer(b64), mat);
      m.castShadow = !coarse && slot !== 'water' && slot !== 'paving' && slot !== 'lawn';
      m.receiveShadow = true;
      g.add(m);
    }
    sky.add(g);
  }

  // Monument bilingual sky signs above key landmarks
  for (const [title, sub, x, y, z, bg, fg, acc, rotY] of [
    ['BISWA BANGLA GATE', 'বিশ্ব বাংলা গেট · NEW TOWN KOLKATA', -3874, 27, 968, '#12283d', '#ffffff', '#63c5ff', 0],
    ['BISWA BANGLA CONVENTION', 'AUDITORIUM & CONVENTION HOTEL · AA-I', -3735, 19, 460, '#182436', '#ffffff', '#63c5ff', 0.14],
    ['RABINDRA TIRTHA', 'TAGORE CULTURAL AUDITORIUM · NEW TOWN', -3701, 14, 868, '#281d18', '#ffffff', '#e8a23a', 0.18],
    ['THE WESTIN KOLKATA', '35-STORY LUXURY HOTEL · HELIPAD TOWER', -4034, 20, -735, '#1d2b3a', '#ffffff', '#e6c27a', 0.25],
    ['MOTHER\'S WAX MUSEUM', 'FINANCE CENTRE · OPPOSITE ECO PARK GATE 2', -4650, 14, -1488, '#162430', '#ffffff', '#5ac8fa', 0.14],
    ['AXIS MALL · AA-I', 'SHOPPING · MULTIPLEX · ACTION AREA I', -5216, 16, 1272, '#1a2028', '#ffffff', '#f04e37', 0.12],
    ['CENTRAL MALL · CENTRO', 'ACTION AREA I · MAJOR ARTERIAL ROAD', -5494, 15, 955, '#1e252e', '#ffffff', '#f5a623', 0.12],
    ['CITY CENTRE 2', 'CELEBRATION KUND · CHINAR PARK · AA-II', -7952, 17, -3415, '#281d18', '#ffffff', '#e8a23a', 0.08],
    ['ECO PARK · SEVEN WONDERS', 'PRAKRITI TIRTHA · NEW TOWN LAKE', -5606, 6.8, -2485, '#1b4a33', '#ffffff', '#b8e06c', 0.0],
    ['COAL INDIA · COAL BHAWAN', 'RAJ REWAL · SOLAR-LOUVERED HEADQUARTERS', -6702, 16, 1455, '#2c201b', '#ffffff', '#ff9f43', 0.14],
    ['MANI CASADONA', 'LEED GOLD SKY-BRIDGE · ACTION AREA II', -2558, 17, -305, '#152432', '#ffffff', '#63c5ff', 0.48],
    ['AMITY UNIVERSITY KOLKATA', 'CODEX GIS PILOT T_-9_10 · HARSHRINGAR CAMPUS', -2860, 17, -1690, '#1e2a2f', '#ffffff', '#38c1a7', 0.31],
    ['TAJ TAAL KUTIR', 'STUDIO LOTUS · ECO PARK LAKEFRONT', -4929, 11, -660, '#2b1814', '#ffffff', '#f0b86e', 0.10],
    ['NAZRUL TIRTHA', 'ABIN DESIGN STUDIO · NEW TOWN', -6547, 12, 1430, '#23272b', '#ffffff', '#ffb86c', 0.14],
    ['TCS ECOSPACE', 'AMBUJA NEOTIA · ACTION AREA II', -2274, 15, -498, '#16292a', '#ffffff', '#4cd964', 0.1],
    ['DLF IT PARK 1', 'HAFEEZ CONTRACTOR · ACTION AREA I', -6279, 16, 1424, '#182430', '#ffffff', '#5ac8fa', 0.12],
    ['GODREJ WATERSIDE', 'SECTOR V WATERFRONT IT TOWERS', -7410, 16, 2848, '#15262e', '#ffffff', '#58d5c9', 0.14],
    ['OMEGA · INFINITY @5', 'SECTOR V IT SKYLINE · KOLKATA', -7823, 19, 3440, '#132136', '#ffffff', '#5ac8fa', 0.13],
  ]) {
    const sm = new T.Mesh(new T.PlaneGeometry(18, 4.4), makeMonumentSign(title, sub, bg, fg, acc));
    sm.position.set(x, y, z); sm.rotation.y = rotY;
    sky.add(sm);
  }

  // Elevated Metro Orange Line Stations + Dual Escalator/Stair Portals
  for (const h of NEWTOWN_HEROES) {
    if (h.heroKind !== 'transit' || h.name.includes('Gate')) continue;
    const addBox = (x, y, z, w, hh, d, mat) => {
      const m = new T.Mesh(boxGeo, mat);
      m.position.set(x, y, z); m.scale.set(w, hh, d); m.rotation.y = 0.15;
      m.castShadow = !coarse; m.receiveShadow = true; sky.add(m);
    };
    addBox(h.x, 9.2, h.z, 36, 4.4, 15, matVtxPlaster);
    const gl = new T.InstancedMesh(boxGeo, matCityGlazing, 1);
    const dum = new T.Object3D();
    dum.position.set(h.x, 9.2, h.z); dum.scale.set(34, 2.8, 15.25); dum.rotation.set(0, 0.15, 0); dum.updateMatrix();
    gl.setMatrixAt(0, dum.matrix); gl.instanceMatrix.needsUpdate = true; sky.add(gl);
    addBox(h.x, 11.7, h.z, 38, 0.85, 16.5, matMetroOrange);
    addBox(h.x - 11, 4.5, h.z, 3.2, 9.0, 3.2, matMetroPier);
    addBox(h.x + 11, 4.5, h.z, 3.2, 9.0, 3.2, matMetroPier);
    for (const sx of [-18, 18]) {
      addBox(h.x + sx, 1.8, h.z + 9, 4.2, 3.6, 4.8, matVtxPlaster);
      addBox(h.x + sx, 3.8, h.z + 9, 4.8, 0.35, 5.4, matMetroOrange);
    }
    const mp = new T.Mesh(new T.PlaneGeometry(18, 3.8), makeMonumentSign(h.name.toUpperCase(), 'KOLKATA METRO ORANGE LINE · ELEVATED CONCOURSE', '#1b2631', '#ffffff', '#ff7a29'));
    mp.position.set(h.x, 9.4, h.z + 8.0); sky.add(mp);
  }

  // Green Indian Expressway Overhead Sign Gantries spanning across Biswa Bangla Sarani!
  const matGantryBoard = makeMonumentSign('↑ ECO PARK · AIRPORT', '← BISWA BANGLA GATE  ·  SECTOR V →', '#0d5e37', '#ffffff', '#ffffff');
  const matSteelTruss = new T.MeshStandardMaterial({ color: '#c4cad0', roughness: 0.45, metalness: 0.55 });
  for (let i = 0; i < GANTRY_SPOTS.length && i < 18; i++) {
    const gs = GANTRY_SPOTS[i];
    if (inShukhoRough(gs.x, gs.z)) continue;
    const span = gs.hw * 2 + 2.4;
    const beam = new T.Mesh(boxGeo, matSteelTruss);
    beam.position.set(gs.x, 7.6, gs.z); beam.scale.set(0.8, 0.7, span); beam.rotation.y = gs.rot;
    sky.add(beam);
    const nx = -Math.sin(gs.rot), nz = Math.cos(gs.rot);
    for (const side of [-1, 1]) {
      const post = new T.Mesh(cylGeo, matSteelTruss);
      post.position.set(gs.x + nx * side * (span * 0.5), 3.8, gs.z + nz * side * (span * 0.5));
      post.scale.set(0.45, 7.6, 0.45); sky.add(post);
    }
    const board = new T.Mesh(new T.BoxGeometry(0.18, 2.2, 11.0), matGantryBoard);
    board.position.set(gs.x, 7.4, gs.z); board.rotation.y = gs.rot; sky.add(board);
  }

  // =========================================================================
  // POOLED NEAR-PLAYER STREETLIGHTS (VergeLamp) + WARM GROUND GLOW + HERO CARS
  // =========================================================================
  const lampCountMax = coarse ? 45 : 135;
  const lampPool = new T.InstancedMesh(assets.lampGeo || boxGeo, assets.lampMat || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }), lampCountMax);
  lampPool.name = 'NewTownLamps';
  lampPool.count = 0; lampPool.frustumCulled = false; lampPool.castShadow = !coarse;
  lampPool.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(lampPool);

  const poolTexSize = 64, poolData = new Uint8Array(poolTexSize * poolTexSize * 4);
  for (let i = 0; i < poolTexSize * poolTexSize; i++) {
    const r = Math.hypot((i % poolTexSize) - 31.5, Math.floor(i / poolTexSize) - 31.5) / 32;
    poolData.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 2)], 4 * i);
  }
  const poolTex = new T.DataTexture(poolData, poolTexSize, poolTexSize);
  poolTex.magFilter = T.LinearFilter; poolTex.needsUpdate = true;
  const glowMat = new T.MeshBasicMaterial({ map: poolTex, color: '#ffb648', depthWrite: false, transparent: true, blending: T.AdditiveBlending });
  const glowPool = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glowMat, lampCountMax);
  glowPool.count = 0; glowPool.frustumCulled = false; glowPool.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(glowPool);

  if (!coarse) {
    const parkedCars = [
      ['taxi', '#f5b700', -3922, 952, 0.25], ['roxx', '#1e2124', -3936, 945, 0.3], ['thar', '#b83227', -3864, 948, -0.4],
      ['bus', '#2476b5', -6052, 1260, 0.14], ['taxi', '#f5b700', -6082, 1256, 0.14], ['auto', '#236650', -6105, 1258, 0.2],
      ['bus', '#2476b5', -5445, 2036, 0.12], ['taxi', '#f5b700', -5202, 1185, 0.1], ['suv', '#f2f3f5', -4910, 1126, 0.1],
      ['roxx', '#2b455e', -4965, 1122, -0.2], ['thar', '#1f2326', -4680, -1502, 0.2], ['suv', '#dcd8cf', -4735, -1498, 0.2],
      ['taxi', '#f5b700', -7935, -3404, 0.15], ['suv', '#30485e', -7945, -3406, 0.15], ['hatchback', '#e07a3d', -8002, -3404, -0.15],
      ['truck', '#d34c37', -7840, 2750, 0.18], ['roxx', '#26292c', -4900, -1505, 0.6], ['car', '#eae6dc', -6250, 1418, 0.1],
    ];
    for (const [kind, col, cx, cz, ry] of parkedCars) {
      const mesh = motor(scene, kind, col, false);
      mesh.position.set(cx, 0.11, cz); mesh.rotation.y = ry;
    }
  }

  const updateNearProps = (p) => {
    const lightLv = scene.userData.lightLevel || 0;
    matCityGlazing.emissiveIntensity = lightLv * 1.62;
    matWorldGlazing.emissiveIntensity = lightLv * 1.62;
    glowPool.visible = lightLv > 0.02;
    glowMat.opacity = lightLv * 0.54;

    if (p.x > 160 && p.x < 1200 && p.z > 160 && p.z < 880) {
      lampPool.count = 0; glowPool.count = 0;
      lampPool.instanceMatrix.needsUpdate = true; glowPool.instanceMatrix.needsUpdate = true;
      return;
    }
    const nearLamps = queryCellMap(lampChunks, p.x, p.z, coarse ? 115 : 170)
      .sort((a, b) => ((a.x - p.x) ** 2 + (a.z - p.z) ** 2) - ((b.x - p.x) ** 2 + (b.z - p.z) ** 2));
    const dum = new T.Object3D();
    lampPool.count = 0; glowPool.count = 0;
    for (let i = 0; i < nearLamps.length && lampPool.count < lampCountMax; i++) {
      const l = nearLamps[i];
      dum.position.set(l.x, 0.08, l.z); dum.rotation.set(0, Math.PI / 2 - l.rot, 0); dum.scale.set(1, 1, 1);
      dum.updateMatrix(); lampPool.setMatrixAt(lampPool.count++, dum.matrix);
      dum.position.set(l.x, 0.13, l.z); dum.rotation.set(0, 0, 0); dum.scale.set(18, 1, 18);
      dum.updateMatrix(); glowPool.setMatrixAt(glowPool.count++, dum.matrix);
    }
    lampPool.instanceMatrix.needsUpdate = true; glowPool.instanceMatrix.needsUpdate = true;
  };

  // =========================================================================
  // DYNAMIC SLIDING STREAMED CHUNKS (REAL OSM POLYGONS + ARCHETYPE DIVERSITY)
  // =========================================================================
  const activeChunks = new Map();
  let lastCx = Infinity, lastCz = Infinity;
  let lastPropX = Infinity, lastPropZ = Infinity;

  const APT_WALLS = ['#f0eee8', '#e8c79b', '#e9dfd0', '#edeae2', '#e8d3b2', '#dfd2bf'];
  const HOUSE_WALLS = ['#f4efe6', '#ecd5b5', '#dde3d5', '#edd8c9', '#e8dec6'];
  const HOUSE_ROOFS = ['#b0543b', '#414950', '#48664b', '#8d4332'];
  const SHOP_AWNINGS = ['#d95e28', '#682c61', '#267546', '#1e649c', '#d19228'];
  const STILT_COLS = ['#ebe9e2', '#dfdbd2'];
  const TRIM_COLS = ['#ebe6da', '#ded8c3', '#c7b393'];

  function buildChunk(cx, cz) {
    const k = cx + ':' + cz;
    const g = new T.Group();
    g.name = 'NT_Chunk_' + k;
    const disposables = [];
    const dummy = new T.Object3D();
    const tint = new T.Color();

    const sxHere=cx===Math.floor(sx[2]/CHUNK)&&cz===Math.floor(sx[3]/CHUNK);
    if(featureChunks.has(k)){
      const street=new T.Group();street.name='Mapped infrastructure';
      districtLayer(street,disposables,featureChunks.get(k),polyShape);g.add(street);
    }
    const wings=CAMPUS_MODELS.filter(b=>cx===Math.floor(b.x/CHUNK)&&cz===Math.floor(b.z/CHUNK));
    if (spotChunks.has(k) || siteChunks.has(k) || sxHere || wings.length) {
      const decor=new T.Group(); decor.name='CityDecor';
      addStreetscape(decor,disposables,spotChunks.get(k)||[],siteChunks.get(k)||[],polyShape,isNewtownSurfaceBlocked);
      for(const b of wings)drawCampus(decor,disposables,b,scene);
      if(sxHere)facade(decor,disposables,sx,scene);
      decor.visible=document.getElementById('cityDecor')?.checked ?? true;
      g.add(decor);
    }
    // 1. Parks
    for (const pk of parkChunks.get(k) || []) {
      const geo = new T.ShapeGeometry(polyShape(pk.outer, pk.holes));
      geo.rotateX(-Math.PI * 0.5); disposables.push(geo);
      const m = new T.Mesh(geo, matPark); m.position.y = 0.002; m.receiveShadow = true; g.add(m);
    }

    // 2. Waters
    for (const wt of waterChunks.get(k) || []) {
      const geo = new T.ShapeGeometry(polyShape(wt.outer, wt.holes));
      geo.rotateX(-Math.PI * 0.5); disposables.push(geo);
      const m = new T.Mesh(geo, matWater); m.position.y = 0.055; g.add(m);
    }

    // 3. Canals
    const canals = canalChunks.get(k) || [];
    if (canals.length) {
      const cm = new T.InstancedMesh(boxGeo, matWater, canals.length);
      canals.forEach(([w, ax, az, bx, bz], i) => {
        const dx = bx - ax, dz = bz - az;
        dummy.position.set((ax + bx) * 0.5, 0.045, (az + bz) * 0.5);
        dummy.rotation.set(0, -Math.atan2(dz, dx), 0); dummy.scale.set(Math.hypot(dx, dz) + 2, 0.04, w);
        dummy.updateMatrix(); cm.setMatrixAt(i, dummy.matrix);
      });
      cm.instanceMatrix.needsUpdate = true; g.add(cm);
    }

    // 4. Streets, Sidewalks, MAR Green Medians & Blue-White Kerbstones (Kolkata_digital-Twin Ribbon GLSL!)
    const rList = roadChunks.get(k) || [];
    if (rList.length) {
      const ribbonGeo = buildRibbonRoadsGeometry(rList, cx, cz, CHUNK, (mx, mz) => inAmityTile(mx, mz) || inShukhoRough(mx, mz));
      if (ribbonGeo) {
        disposables.push(ribbonGeo);
        const rMesh = new T.Mesh(ribbonGeo, matRepoRibbon);
        rMesh.receiveShadow = true;
        g.add(rMesh);
      }
      const medianItems = [], kerbItems = [];
      for (const r of rList) {
        if (r.tier > 2) continue;
        for (let i = 0; i < r.flat.length - 2; i += 2) {
          const ax = r.flat[i], az = r.flat[i + 1], bx = r.flat[i + 2], bz = r.flat[i + 3];
          const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
          if (Math.floor(mx / CHUNK) !== cx || Math.floor(mz / CHUNK) !== cz) continue;
          if (inAmityTile(mx, mz) || inShukhoRough(mx, mz)) continue;
          const len = Math.hypot(bx - ax, bz - az);
          if (len < 10) continue;
          const dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx;
          const ry = -Math.atan2(dz, dx);
          if (r.tier === 0 && len > 16) medianItems.push({ x: mx, z: mz, l: len - 5, w: 2.2, ry });
          if (r.tier <= 1 || (!coarse && r.tier === 2 && len > 18)) {
            const stepK = 4.2, blueWhite = r.tier <= 1;
            for (let dist = 3; dist < len - 3; dist += stepK) {
              const kxB = ax + dx * dist, kzB = az + dz * dist;
              const colHex = (Math.floor(dist / stepK) % 2 === 0) ? '#efeee8' : (blueWhite ? '#295a9c' : '#3a3f42');
              for (const side of [-1, 1]) kerbItems.push({ x: kxB + nx * side * (r.hw + 0.08), z: kzB + nz * side * (r.hw + 0.08), l: stepK - 0.04, ry: ry + (side > 0 ? 0 : Math.PI), col: colHex });
              if (r.tier === 0) for (const side of [-1, 1]) kerbItems.push({ x: kxB + nx * side * 1.12, z: kzB + nz * side * 1.12, l: stepK - 0.04, ry: ry + (side > 0 ? Math.PI : 0), col: colHex });
            }
          }
        }
      }
      if (medianItems.length) {
        const mdM = new T.InstancedMesh(boxGeo, matPark, medianItems.length);
        medianItems.forEach((m, i) => { dummy.position.set(m.x, 0.095, m.z); dummy.rotation.set(0, m.ry, 0); dummy.scale.set(m.l, 0.11, m.w); dummy.updateMatrix(); mdM.setMatrixAt(i, dummy.matrix); });
        mdM.instanceMatrix.needsUpdate = true; mdM.receiveShadow = true; g.add(mdM);
      }
      if (kerbItems.length) {
        const kbM = new T.InstancedMesh(kerbGeo, matKerb, kerbItems.length);
        kerbItems.forEach((kb, i) => { dummy.position.set(kb.x, 0.064, kb.z); dummy.rotation.set(0, kb.ry, 0); dummy.scale.set(kb.l, 1.0, 1.08); dummy.updateMatrix(); kbM.setMatrixAt(i, dummy.matrix); kbM.setColorAt(i, tint.set(kb.col)); });
        kbM.instanceMatrix.needsUpdate = true; if (kbM.instanceColor) kbM.instanceColor.needsUpdate = true; kbM.receiveShadow = true; g.add(kbM);
      }
    }

    // 5. Metro Orange Line Viaducts
    const mSpans = metroChunks.get(k) || [];
    if (mSpans.length) {
      const deckM = new T.InstancedMesh(boxGeo, matMetroDeck, mSpans.length);
      const railM = new T.InstancedMesh(boxGeo, matMetroOrange, mSpans.length);
      const pierM = new T.InstancedMesh(boxGeo, matMetroPier, mSpans.length * 2);
      mSpans.forEach(([_, ax, az, bx, bz], i) => {
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
        dummy.position.set((ax + bx) * 0.5, 9.2, (az + bz) * 0.5); dummy.rotation.set(0, ry, 0); dummy.scale.set(len + 2, 1.3, 8.2); dummy.updateMatrix(); deckM.setMatrixAt(i, dummy.matrix);
        dummy.position.set((ax + bx) * 0.5, 10.05, (az + bz) * 0.5); dummy.scale.set(len + 2, 0.45, 8.5); dummy.updateMatrix(); railM.setMatrixAt(i, dummy.matrix);
        dummy.position.set(ax, 4.4, az); dummy.scale.set(2.1, 8.8, 2.5); dummy.updateMatrix(); pierM.setMatrixAt(i * 2, dummy.matrix);
        dummy.position.set((ax + bx) * 0.5, 4.4, (az + bz) * 0.5); dummy.updateMatrix(); pierM.setMatrixAt(i * 2 + 1, dummy.matrix);
      });
      deckM.instanceMatrix.needsUpdate = true; railM.instanceMatrix.needsUpdate = true; pierM.instanceMatrix.needsUpdate = true;
      g.add(deckM, railM, pierM);
    }

    // 6. REAL NON-RECTANGULAR POLYGONS + COURTYARD HOLES + PITCHED HOUSES + BALCONIES + ARCHITECTURAL FACADES
    const bList = bldChunks.get(k) || [];
    if (bList.length) {
      const aprons = [], darkCores = [], plasterMass = [], glazingSkins = [], trimParts = [], pitchedRoofs = [], tankParts = [];
      const polyPlast = { pos: [], nrm: [], col: [], cell: [], info: [] };
      const polyTrim = { pos: [], nrm: [], col: [], cell: [], info: [] };
      const polyGlass = { pos: [], nrm: [], col: [] };

      for (let bi = 0; bi < bList.length; bi++) {
        const b = bList[bi];
        const ang = -b.a, c = Math.cos(b.a), s = Math.sin(b.a);
        const toW = (u, v) => ({ x: b.x + c * u - s * v, z: b.z + s * u + c * v });
        const totalH = b.height || Math.max(4.8, b.floors * 3.1 + (b.bkind === 4 ? 1.8 : 3.6));
        const isGlassIT = b.bkind === 1, isMall = b.bkind === 2, isCivic = b.bkind === 3;
        const isHouse = b.bkind === 4 && b.floors <= 4, isParking = b.bkind === 5, isWorship = b.bkind === 6, isSkylight = b.bkind === 7;
        const wallCol = b.campus ? '#f0e1c6' : (b.col || (isGlassIT ? '#dce2e8' : isMall ? '#efe8da' : isParking ? '#8d9297' : isWorship ? '#f5efe2' : isHouse ? HOUSE_WALLS[(bi + Math.abs(Math.round(b.x))) % HOUSE_WALLS.length] : isCivic ? '#eef1f4' : APT_WALLS[(Math.abs(Math.round(b.x + b.z)) + bi) % APT_WALLS.length]));
        const trimCol = b.campus ? ['#41787b', '#ab583e', '#365f77', '#b57c4a'][b.campus % 4] : (isGlassIT ? '#526470' : isMall ? SHOP_AWNINGS[bi % SHOP_AWNINGS.length] : isWorship ? '#d4822a' : TRIM_COLS[bi % TRIM_COLS.length]);
        const stiltCol = STILT_COLS[bi % 2];

        if(!b.evidence&&!b.campus&&(b.parcel||b.bkind===1||b.bkind===0)&&b.poly)districtRelief(b,totalH,trimParts,b.parcel==='work'||isGlassIT);
        if (b.campus&&!b.model&&!b.study&&!b.evidence) campusRelief(b, totalH, trimParts, trimCol);
        if (!b.poly) aprons.push({ x: b.x, y: 0.075, z: b.z, w: b.w + 2.0, h: 0.15, d: b.d + 2.0, ry: ang });

        // Exact OSM multi-vertex polygon + courtyard hole extrusion (L/U/H/courtyard/curved shapes!)
        if (b.poly && b.poly.length >= 6) {
          const pts2 = [];
          for (let i = 0; i < b.poly.length; i += 2) pts2.push(new T.Vector2(b.poly[i] * 0.5, -b.poly[i + 1] * 0.5));
          const holeLoops = b.holes ? b.holes.map(hr => {
            const arr = [];
            for (let i = 0; i < hr.length; i += 2) arr.push(new T.Vector2(hr[i] * 0.5, -hr[i + 1] * 0.5));
            return arr;
          }) : null;
          extrudeOsmFootprint(polyPlast, polyTrim, polyGlass, pts2, holeLoops, b.x, b.z, 0, totalH, wallCol, trimCol, { balconies: b.bkind === 0 && !b.postcard, floors: b.floors, skylight: isSkylight });
          if (!isSkylight && !b.source && footprintHit(b, b.x, b.z, 0)) {
            trimParts.push({ x: b.x, y: totalH + 1.35, z: b.z, w: Math.min(3.4, b.w * 0.25), h: 2.3, d: Math.min(3.4, b.d * 0.25), ry: ang, col: '#e8e6df' });
            if (b.floors >= 2) {
              const tkP = toW(b.w * 0.22, -b.d * 0.18);
              tankParts.push({ x: tkP.x, y: totalH + 0.95, z: tkP.z, w: 1.5, h: 1.6, d: 1.5, ry: ang, col: (bi % 3 === 0) ? '#214d72' : '#1e2024' });
            }
          }
          if (b.sign && !coarse) {
            const sMesh = new T.Mesh(new T.PlaneGeometry(Math.min(18, b.w * 0.65), 3.6), makeMonumentSign(b.sign.toUpperCase(), b.name, '#15222e', '#ffffff', '#63c5ff'));
            sMesh.position.set(b.x, totalH + 3.2, b.z); sMesh.rotation.y = ang; g.add(sMesh);
          }
          continue;
        }

        // Parking Decks (bkind === 5): open multi-story concrete floor trays & low perimeter curbs
        if (isParking) {
          const decks = Math.max(2, Math.min(5, b.floors));
          darkCores.push({ x: b.x, y: (decks * 2.8) * 0.5, z: b.z, w: Math.max(4, b.w - 3.6), h: decks * 2.8, d: Math.max(4, b.d - 3.6), ry: ang });
          for (let f = 0; f <= decks; f++) {
            trimParts.push({ x: b.x, y: 0.4 + f * 2.8, z: b.z, w: b.w, h: 0.55, d: b.d, ry: ang, col: '#c6c9cc' });
          }
          continue;
        }

        // Places of Worship (bkind === 6): Plinth + sandstone shrine + Shikhara spire or Dome
        if (isWorship) {
          plasterMass.push({ x: b.x, y: 0.7, z: b.z, w: b.w + 1.4, h: 1.4, d: b.d + 1.4, ry: ang, col: '#e9dfd0' });
          plasterMass.push({ x: b.x, y: 3.4, z: b.z, w: b.w * 0.86, h: 4.4, d: b.d * 0.86, ry: ang, col: wallCol });
          pitchedRoofs.push({ x: b.x, y: 7.8, z: b.z, w: Math.min(b.w, b.d) * 0.55, h: 4.8, d: Math.min(b.w, b.d) * 0.55, ry: ang, col: trimCol });
          continue;
        }

        // Plotted Independent Houses / Sector Villas (bkind === 4): Multi-tier terraces, pitched or parapet roofs + water tank
        if (isHouse) {
          const sw = Math.max(4.5, b.w), sd = Math.max(4.5, b.d), roofCol = HOUSE_ROOFS[(bi + Math.abs(Math.round(b.z))) % HOUSE_ROOFS.length];
          const hasPitched = (bi + Math.round(b.x)) % 2 === 0;
          const twoTier = b.floors >= 2 && sw > 7.5 && sd > 7.5 && bi % 3 !== 0;
          const mainH = twoTier ? totalH * 0.68 : totalH;
          plasterMass.push({ x: b.x, y: mainH * 0.5, z: b.z, w: sw, h: mainH, d: sd, ry: ang, col: wallCol });
          glazingSkins.push({ x: b.x, y: mainH * 0.52, z: b.z, w: Math.max(2.2, sw - 1.6), h: Math.max(2.2, mainH - 1.1), d: sd + 0.12, ry: ang });
          glazingSkins.push({ x: b.x, y: mainH * 0.52, z: b.z, w: sw + 0.12, h: Math.max(2.2, mainH - 1.1), d: Math.max(2.2, sd - 1.6), ry: ang });
          if (twoTier) {
            const uP = toW(-sw * 0.12, -sd * 0.10), uH = totalH * 0.36;
            plasterMass.push({ x: uP.x, y: mainH + uH * 0.5, z: uP.z, w: sw * 0.66, h: uH, d: sd * 0.68, ry: ang, col: wallCol });
            glazingSkins.push({ x: uP.x, y: mainH + uH * 0.5, z: uP.z, w: sw * 0.50, h: uH * 0.72, d: sd * 0.68 + 0.12, ry: ang });
            trimParts.push({ x: b.x, y: mainH + 0.42, z: b.z, w: sw + 0.3, h: 0.75, d: sd + 0.3, ry: ang, col: '#ebe6da' });
          }
          const topBase = twoTier ? mainH + totalH * 0.36 : mainH;
          if (hasPitched || b.roof > 0) {
            const rP = twoTier ? toW(-sw * 0.12, -sd * 0.10) : { x: b.x, z: b.z };
            const rw = twoTier ? sw * 0.66 + 1.0 : sw + 1.1, rd = twoTier ? sd * 0.68 + 1.0 : sd + 1.1;
            const roofH = Math.max(1.7, Math.min(3.8, Math.min(rw, rd) * 0.28));
            pitchedRoofs.push({ x: rP.x, y: topBase + roofH * 0.5 - 0.1, z: rP.z, w: rw, h: roofH, d: rd, ry: ang, col: roofCol });
          } else {
            trimParts.push({ x: b.x, y: topBase + 0.35, z: b.z, w: sw + 0.25, h: 0.70, d: sd + 0.25, ry: ang, col: roofCol });
            const tk = toW(sw * 0.18, -sd * 0.18);
            trimParts.push({ x: tk.x, y: topBase + 0.95, z: tk.z, w: 1.4, h: 1.3, d: 1.4, ry: ang, col: '#2b5876' }); // classic Kolkata terrace water tank!
          }
          const vp = toW(0, sd * 0.5 + 0.8);
          trimParts.push({ x: vp.x, y: Math.min(3.3, mainH * 0.65), z: vp.z, w: Math.min(sw * 0.6, 4.4), h: 0.26, d: 1.8, ry: ang, col: roofCol });
          continue;
        }

        // Distinct L-Wing / Twin-Wing / Stepped-Crown Multi-Story Towers (Apartments, IT, Malls, Institutional)
        const splitTwin = b.w > 34 && b.d > 34 && !isMall;
        const lWing = !splitTwin && b.bkind === 0 && b.w > 22 && b.d > 14 && bi % 3 === 1;
        const subTowers = splitTwin
          ? [{ u: -b.w * 0.25, v: 0, w: b.w * 0.44, d: b.d * 0.88, H: totalH }, { u: b.w * 0.25, v: 0, w: b.w * 0.44, d: b.d * 0.88, H: totalH * 0.90 }]
          : lWing
          ? [{ u: -b.w * 0.14, v: 0, w: b.w * 0.68, d: b.d * 0.84, H: totalH }, { u: b.w * 0.26, v: b.d * 0.14, w: b.w * 0.42, d: b.d * 0.64, H: totalH * 1.15 }]
          : [{ u: 0, v: 0, w: b.w, d: b.d, H: totalH }];

        if (splitTwin) {
          plasterMass.push({ x: b.x, y: 2.2, z: b.z, w: b.w, h: 4.4, d: b.d, ry: ang, col: '#e6e1d6' });
          glazingSkins.push({ x: b.x, y: 2.2, z: b.z, w: b.w - 2.4, h: 3.4, d: b.d + 0.14, ry: ang });
          glazingSkins.push({ x: b.x, y: 2.2, z: b.z, w: b.w + 0.14, h: 3.4, d: b.d - 2.4, ry: ang });
        }

        for (const sub of subTowers) {
          const wp = toW(sub.u, sub.v);
          const sw = Math.max(5.5, sub.w), sd = Math.max(5.5, sub.d), H = sub.H, baseH = isGlassIT || isMall ? 4.2 : 3.6;

          darkCores.push({ x: wp.x, y: baseH * 0.5, z: wp.z, w: Math.max(2.6, sw - 2.4), h: baseH, d: Math.max(2.6, sd - 2.4), ry: ang });
          for (const cu of [-1, 1]) for (const cv of [-1, 1]) {
            const cp = toW(sub.u + cu * (sw * 0.5 - 0.42), sub.v + cv * (sd * 0.5 - 0.42));
            trimParts.push({ x: cp.x, y: baseH * 0.5, z: cp.z, w: 0.72, h: baseH, d: 0.72, ry: ang, col: stiltCol });
          }
          if (sw > 14) for (const cv of [-1, 1]) {
            const mp = toW(sub.u, sub.v + cv * (sd * 0.5 - 0.42));
            trimParts.push({ x: mp.x, y: baseH * 0.5, z: mp.z, w: 0.72, h: baseH, d: 0.72, ry: ang, col: stiltCol });
          }
          const porchPos = toW(sub.u, sub.v + sd * 0.5 + 0.9);
          trimParts.push({ x: porchPos.x, y: isMall ? 3.9 : baseH - 0.1, z: porchPos.z, w: isMall ? sw * 0.85 : Math.min(sw * 0.55, 5.8), h: isMall ? 0.55 : 0.28, d: isMall ? 2.6 : 2.1, ry: ang, col: isMall ? trimCol : '#dfdbd2' });

          const shaftH = Math.max(3.2, H - baseH), midY = baseH + shaftH * 0.5;
          plasterMass.push({ x: wp.x, y: midY, z: wp.z, w: sw, h: shaftH, d: sd, ry: ang, col: wallCol });

          const gW = isGlassIT ? sw - 0.7 : Math.max(2.6, sw - 2.0), gD = isGlassIT ? sd - 0.7 : Math.max(2.6, sd - 2.0), gH = Math.max(2.5, shaftH - 0.7);
          glazingSkins.push({ x: wp.x, y: midY, z: wp.z, w: gW, h: gH, d: sd + 0.14, ry: ang });
          glazingSkins.push({ x: wp.x, y: midY, z: wp.z, w: sw + 0.14, h: gH, d: gD, ry: ang });

          trimParts.push({ x: wp.x, y: baseH + 0.08, z: wp.z, w: sw + 0.34, h: 0.24, d: sd + 0.34, ry: ang, col: '#ebe6da' });
          const bandStep = b.floors > 12 ? 3 : 2;
          for (let f = bandStep; f < b.floors; f += bandStep) {
            const fy = baseH + f * 3.1;
            if (fy < H - 1.2) {
              trimParts.push({ x: wp.x, y: fy, z: wp.z, w: sw + (isCivic ? 0.75 : 0.36), h: 0.22, d: sd + (isCivic ? 0.75 : 0.36), ry: ang, col: isGlassIT ? trimCol : isCivic ? '#dcd5c6' : '#f1efe9' });
            }
          }

          // Projecting staggered balconies on Apartments OR Vertical ACP Curtain Mullion Fins on IT/Glass towers!
          if (!coarse && b.bkind === 0 && sw > 10 && b.floors >= 5) {
            const balStep = b.floors > 12 ? 3 : 2;
            const bw = Math.min(4.8, sw * 0.28);
            for (const cv of [-1, 1]) {
              const coreP = toW(sub.u, sub.v + cv * (sd * 0.5 + 0.16));
              trimParts.push({ x: coreP.x, y: midY + 0.2, z: coreP.z, w: Math.min(3.0, sw * 0.18), h: shaftH + 0.6, d: 0.44, ry: ang, col: '#4f606e' });
              for (const cu of [-0.28, 0.28]) {
                for (let f = 2; f < b.floors; f += balStep) {
                  const fy = baseH + f * 3.1 - 1.3;
                  if (fy >= H - 1.2) break;
                  const bp = toW(sub.u + cu * sw, sub.v + cv * (sd * 0.5 + 0.55));
                  trimParts.push({ x: bp.x, y: fy, z: bp.z, w: bw, h: 0.18, d: 1.15, ry: ang, col: '#e8e4da' });
                  darkCores.push({ x: bp.x, y: fy + 0.45, z: bp.z, w: bw, h: 0.72, d: 1.12, ry: ang });
                }
              }
            }
          } else if (!coarse && isGlassIT && sw > 12) {
            const finCount = Math.min(4, Math.floor(sw / 10));
            for (let fi = 1; fi <= finCount; fi++) {
              const fu = -sw * 0.5 + (sw * fi) / (finCount + 1);
              const fp = toW(sub.u + fu, sub.v);
              trimParts.push({ x: fp.x, y: midY, z: fp.z, w: 0.34, h: shaftH, d: sd + 0.45, ry: ang, col: '#4c5b67' });
            }
          }

          if (isGlassIT && sw > 10) {
            trimParts.push({ x: wp.x, y: H + 2.2, z: wp.z, w: sw * 0.68, h: 4.2, d: sd * 0.68, ry: ang, col: '#3a4650' });
          } else {
            trimParts.push({ x: wp.x, y: H + 0.14, z: wp.z, w: sw + 0.44, h: 0.36, d: sd + 0.44, ry: ang, col: trimCol });
            trimParts.push({ x: wp.x, y: H + 1.45, z: wp.z, w: Math.min(3.4, sw * 0.32), h: 2.3, d: Math.min(3.4, sd * 0.34), ry: ang, col: '#e8e6df' });
            if (sw > 12) {
              const tkP = toW(sub.u + sw * 0.24, sub.v);
              trimParts.push({ x: tkP.x, y: H + 1.15, z: tkP.z, w: 2.1, h: 1.7, d: 2.1, ry: ang, col: '#d5d5cb' });
            }
          }
        }
      }

      const emitBatch = (items, mat, tinted = false, shadows = true, geo = boxGeo) => {
        if (!items.length) return;
        const im = new T.InstancedMesh(geo, mat, items.length);
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(0, it.ry, 0); dummy.scale.set(it.w, it.h, it.d);
          dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
          if (tinted && it.col) im.setColorAt(i, tint.set(it.col));
        }
        im.instanceMatrix.needsUpdate = true;
        if (tinted && im.instanceColor) im.instanceColor.needsUpdate = true;
        im.receiveShadow = true; im.castShadow = shadows && !coarse; g.add(im);
      };

      const emitPolyGeo = (buf, mat, shadows = true) => {
        if (!buf.pos.length) return;
        const pg = new T.BufferGeometry();
        pg.setAttribute('position', new T.Float32BufferAttribute(buf.pos, 3));
        pg.setAttribute('normal', new T.Float32BufferAttribute(buf.nrm, 3));
        pg.setAttribute('color', new T.Float32BufferAttribute(buf.col, 3));
        if (buf.cell && buf.cell.length === (buf.pos.length / 3) * 2) {
          pg.setAttribute('aCell', new T.Float32BufferAttribute(buf.cell, 2));
        }
        if (buf.info && buf.info.length === buf.pos.length) {
          pg.setAttribute('aInfo', new T.Float32BufferAttribute(buf.info, 3));
        }
        disposables.push(pg);
        const m = new T.Mesh(pg, mat);
        m.castShadow = shadows && !coarse; m.receiveShadow = true; g.add(m);
      };

      emitBatch(aprons, matApron, false, false);
      emitBatch(darkCores, matStiltDark, false, false);
      emitBatch(plasterMass, matPlaster, true, true);
      emitBatch(glazingSkins, matCityGlazing, false, false);
      emitBatch(trimParts, matTrim, true, true);
      emitBatch(tankParts, matTrim, true, true, cylGeo);
      emitBatch(pitchedRoofs, matRoofPitched, true, true, hipRoofGeo);
      emitPolyGeo(polyPlast, matRepoBuilding, true);
      emitPolyGeo(polyTrim, matRepoBuilding, true);
      emitPolyGeo(polyGlass, matWorldGlazing, false);
    }

    // 7. Kolkata_digital-Twin 5-Cluster Dappled Foliage Trees & Trunks
    const chunkTrees = [];
    const tx0 = Math.floor((cx * CHUNK) / 120), tx1 = Math.floor(((cx + 1) * CHUNK) / 120);
    const tz0 = Math.floor((cz * CHUNK) / 120), tz1 = Math.floor(((cz + 1) * CHUNK) / 120);
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
      for (const tr of treeChunks.get(tx + ':' + tz) || []) if (Math.floor(tr.x / CHUNK) === cx && Math.floor(tr.z / CHUNK) === cz) chunkTrees.push(tr);
    }
    if (chunkTrees.length) {
      const cap = Math.min(chunkTrees.length, coarse ? 55 : 165);
      const fm = new T.InstancedMesh(repoTrees.canopyGeo, repoTrees.canopyMat, cap);
      const tm = new T.InstancedMesh(repoTrees.trunkGeo, repoTrees.trunkMat, cap);
      const stride = Math.max(1, Math.floor(chunkTrees.length / cap));
      const GREENS = ['#385124', '#425b28', '#2e4422', '#4c5f2b', '#3a4e1f', '#2a3c20'];
      let idx = 0;
      for (let i = 0; i < chunkTrees.length && idx < cap; i += stride) {
        const tr = chunkTrees[i], kA = tr.tone * 8, sc = tr.s * 0.85;
        dummy.position.set(tr.x, 0.02, tr.z); dummy.rotation.set(0, kA, 0); dummy.scale.set(sc * (0.95 + (tr.tone % 0.3)), sc, sc * (0.95 + (tr.tone % 0.3)));
        dummy.updateMatrix(); fm.setMatrixAt(idx, dummy.matrix);
        dummy.scale.setScalar(sc); dummy.updateMatrix(); tm.setMatrixAt(idx, dummy.matrix);
        tint.set(GREENS[Math.floor(tr.tone * 29) % GREENS.length]).multiplyScalar(0.84 + tr.tone * 0.28);
        fm.setColorAt(idx, tint);
        idx++;
      }
      fm.count = idx; tm.count = idx;
      fm.instanceMatrix.needsUpdate = true; tm.instanceMatrix.needsUpdate = true;
      if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
      fm.castShadow = !coarse; fm.receiveShadow = true; tm.receiveShadow = true;
      g.add(fm, tm);
    }

    root.add(g);
    return { g, disposables };
  }

  const streetWalk=streetStream(root,boulevardIndex(CITY_MODELS),coarse,scene,drawBoulevard);
  const sides=streetStream(root,STREET_INDEX,coarse,scene);
  const streets=streetLOD(root,scene,coarse),decorSwitch=document.getElementById('cityDecor');
  const amityPilot = createAmityPilot(scene, root, software, coarse);
  const sigFacGrp = createSignalsAndFacilities(scene, root, ntData.signals || [], ntData.facilities || [], makeMonumentSign, coarse);
  const busStations = (ntData.facilities || []).filter(f => f[0] === 'bus_station');
  const vehSys = createNewtownVehicleSystem(scene, root, DRIVABLE_SEGS, busStations, ntData.signals || [], coarse);
  let lastT = 0;

  function update(p, overhead = false, time = 0) {
    const dt = lastT ? Math.min(0.08, Math.max(0.001, time - lastT)) : 0.016;
    lastT = time;
    amityPilot.update(p, overhead);
    sigFacGrp.userData.updateSignals?.(time);
    vehSys.update(p, dt, time);
    const show = !overhead && (decorSwitch?.checked ?? true);
    streets.update(p, vintage, show);
    sides.refresh(p, show);
    streetWalk.refresh(p,show);
    if ((p.x - lastPropX) ** 2 + (p.z - lastPropZ) ** 2 >= 16) {
      lastPropX = p.x; lastPropZ = p.z; updateNearProps(p);
    } else {
      const lightLv = scene.userData.lightLevel || 0;
      matCityGlazing.emissiveIntensity = lightLv * 1.62;
      matWorldGlazing.emissiveIntensity = lightLv * 1.62;
    }

    const cx = Math.floor(p.x / CHUNK), cz = Math.floor(p.z / CHUNK);
    if (cx === lastCx && cz === lastCz) return;
    lastCx = cx; lastCz = cz;

    const want = new Set();
    const rad = coarse ? 1 : 2;
    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) want.add((cx + dx) + ':' + (cz + dz));
    for (const [k, item] of activeChunks) {
      if (!want.has(k)) { root.remove(item.g); item.g.traverse(m=>{if(m.isInstancedMesh)m.dispose()}); for (const d of item.disposables) d.dispose(); activeChunks.delete(k); }
    }
    for (const k of want) {
      if (!activeChunks.has(k)) { const [kx, kz] = k.split(':').map(Number); activeChunks.set(k, buildChunk(kx, kz)); }
    }
  }

  document.getElementById('cityDecor')?.addEventListener('change', e=>{
    for(const {g} of activeChunks.values()){
      const deco=g.getObjectByName('CityDecor');
      if(deco)deco.visible=e.target.checked;
    }
  });
  return { update, setAudit: amityPilot.setAudit, root };
}
