// Offline regression checks for the 2026-12-16.0 reconciliation and the third rotary.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import {gate,buildGate,feet,gateView} from '../src/rotary.js';
import {courtView} from '../src/amityPilot.js';
import {NEWTOWN_BUILDINGS as city,newtownHit,footprintHit,STREET_INDEX} from '../src/newtown.js';
import {buildRibbonRoadsGeometry} from '../src/newtownRepoKit.js';
import data from '../src/reconciled.json' with {type:'json'};

const sources=new Set(city.filter(b=>b.source).map(b=>b.source)), sites=new Map();
let active=0,suppressed=0;
for(const [index,row] of Object.entries(data.records)){
  const b=city[index];
  if(b.heroCovered){assert(!b.survey);suppressed++;continue;}
  active++;
  assert.equal(b.survey.source,'Overture Buildings:'+row[5]);
  assert.equal(b.survey.source_date,data.date);
  assert.equal(b.survey.confidence,'real-mapped');
  assert(!sources.has(b.survey.source));
  sources.add(b.survey.source);
  assert.equal(b.heightConfidence,'filler');
  assert.equal(b.finish,'filler');
  assert(b.survey.overlap>=.81);
  assert.deepEqual(b.poly,row[6].map(v=>v*.2));
  assert(footprintHit(b,b.x+row[6][0]/10,b.z+row[6][1]/10,.01));
  assert(!footprintHit(b,b.x+1000,b.z+1000,0));
  if(b.campus)sites.set(b.campus,(sites.get(b.campus)||0)+1);
}
assert.deepEqual([active,suppressed],[17036,8]);
assert.equal(STREET_INDEX.entries.length,33865);
const tiles=readFileSync(new URL('../realcity/tiles.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1);
assert.equal(new Set(tiles.map(r=>r.split(',')[0])).size,606);
assert.equal(tiles.reduce((n,row)=>n+Number(row.split(',')[3]),0),active);
for(const pos of [gateView,gate,courtView])assert(!newtownHit(pos.x,pos.z,.65));
for(const f of feet)assert(newtownHit(f.x,f.z,.65));
for(const low of [true,false]){
  const asset=buildGate(low,false);
  for(const c of asset.root.children)assert(c.userData.source&&c.userData.source_date&&c.userData.confidence,c.name);
  for(const name of ['Catenary 1','Catenary 2']){
    const arch=asset.root.getObjectByName(name);
    arch.geometry.computeBoundingBox();
    assert(Math.abs(arch.geometry.boundingBox.max.y-55)<.05);
    asset.light(1);assert(arch.material.emissiveIntensity>1);
    asset.light(0);assert.equal(arch.material.emissiveIntensity,0);
  }
  asset.illustrations(false);
  for(const c of asset.root.children)assert.equal(c.visible,c.userData.confidence!=='filler');
  asset.illustrations(true);
  assert(asset.root.children.every(c=>c.visible));
}
// A road viewed from above must be front-facing.
const g=buildRibbonRoadsGeometry([{tier:0,flat:[10,10,110,10],hw:11.5}],0,0,360);
const v=i=>new Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i));
assert(g.index.count>=6);
for(let i=0;i<g.index.count;i+=3){
  assert(v(i+1).sub(v(i)).cross(v(i+2).sub(v(i))).y>0);
}
console.log('PASS',active,'active footprints;',suppressed,'reserved;',tiles.length,'cells; campus IDs',Object.fromEntries(sites),'; arrival, gate, lighting, roads and collision');
