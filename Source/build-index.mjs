// Build an offline visual index from the game's own directory. The map and
// the location references are separate so a source never certifies a game door.
import {readFileSync,writeFileSync} from 'node:fs';
import {residences,supported} from './src/residences.js';
import {outline,roads,minor,lake} from './src/layout.js';
import assert from 'node:assert/strict';
const report=readFileSync('SHUKHOBRISHTI-RESEARCH.md','utf8');
const urls={},sources={};
for(const [,label,url] of report.matchAll(/\[([^\]]+)\]\((https?:[^)]+)\)/g)){
 const id=label.split(' · ')[0];
 urls[id]=url;
}
function cite(id,names){
 assert(urls[id],id);
 for(const name of names.split(' '))(sources[name]??=[]).push(id);
}
for(const [,id,codes] of report.matchAll(/^\| \[(R\d+)\]\([^)]+\) \| ([^|]+) \|/gm))cite(id,codes.replaceAll(',',''));
cite('GS','A-34 B-189 K-26 K-29 K-31 K-35 K-41');
cite('Mio Amore locator','B-175');
cite('A','C-238');
cite('G','D-256 M-72 M-74 M-81 M-86 M-87 M-91');
cite('GE','E-368 E-439 E-465 E-496');
cite('GN','H-92 H-93 H-94 H-95 H-96 H-97 H-98 H-99 H-101');
cite('M','J-18 M-86');
cite('L48 address index','L-48');
cite('M88 address example','M-88');
cite('M86','M-86 M-87');
assert.deepEqual(Object.keys(sources).sort(),supported.slice().sort());
const index=residences().map(b=>({
 id:b.name,letter:b.provisional?null:b.cluster,number:b.number,series:b.series,
 evidence:sources[b.name]||[],letterConfidence:b.provisional?'unknown':['M-86','M-87','C-238'].includes(b.name)?'high':'medium',
 gameX:+b.x.toFixed(2),gameZ:+b.z.toFixed(2),width:+b.w.toFixed(2),depth:b.d,angle:+b.a.toFixed(4),
 family:b.family,gameBHK:b.bhk,gameFloors:b.floors,gameUnitsPerFloor:b.perFloor
}));
const result={
 notes:'Approximate game coordinates in plan orientation. X increases right and Z down. Source P informs the rows. Confidence is medium for row placement, low for individual centres and unknown for real entrances. Letter confidence applies to the label only. Geometry, housing mix and capacity are gameplay assumptions. See SHUKHOBRISHTI-RESEARCH.md.',
 sources:Object.fromEntries([...new Set(['P',...index.flatMap(b=>b.evidence)])].map(k=>[k,urls[k]])),index};
writeFileSync('BUILDING-INDEX.json',JSON.stringify(result,null,2)+'\n');
const html=readFileSync('guide-template.html','utf8');
writeFileSync('../Block guide.html',html.replace('/*DIRECTORY*/null',()=>JSON.stringify({...result,outline,roads,minor,lake})));
console.log('Indexed',index.length,'stairs and',Object.keys(sources).length,'sourced labels');
