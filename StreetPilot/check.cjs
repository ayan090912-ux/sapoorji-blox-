// Offline regression checks. Parse the actual packed JS and run only its pure layout,
// collision and routing helpers (no browser, render loop, or network).
const fs = require('node:fs');
const {gunzipSync} = require('node:zlib');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = p => fs.readFileSync('dist/'+p, 'utf8');
const source = gunzipSync(fs.readFileSync('dist/shukhobrishti.bin')).toString();
new vm.Script(source);
const html = read('index.html');
assert(!fs.existsSync('dist/newtown.bin'));
assert(read('play.js').includes("fetch('./shukhobrishti.bin')"));
assert.doesNotMatch([html,source,read('play.js')].join('\n'),/New Town|Amity University|Biswa Bangla Gate|Eco Park|id="cityTrail"|id="campusTrail"|Hero_Adventz|newtown\.bin/);
assert.deepEqual(Array.from(html.matchAll(/data-filter="(\w+)"/g),m=>m[1]),['all','games','places','shops','rides','blocks']);
function part(from,to) {
 const i=source.indexOf(from), j=source.indexOf(to,i+from.length);
 assert(i>=0&&j>i,from);
 return source.slice(i,j);
}
const level = vm.runInNewContext('(()=>{'+[
 part('var p4={minX:32','function it(w,A,B,e,Q,C)'),
 part('var P2=[[538,','function C0(w,A)'),
 part('var Ws="A-15','var $t=[["Maya"'),
 part('function u0(w,A,B,e=.65)','function HM('),
 part('var L7=1.5,','function hI({player:'),
 'function HM(){return false}', // no furniture; test the boundary itself
 'return ({inside:inSociety, valid:u0, focus:localTarget, find:GI(u0), blocks:Q4, pins:r4})'
].join('\n')+'})()', {}, {timeout:30000});
const {inside,valid,focus,find,blocks,pins}=level;
assert.equal(blocks.length,668);
assert.equal(pins.length,70);
for(const p of [...blocks,...pins]) assert(inside(p.x,p.z),p.name);
const start=pins.find(p=>p.name==='Garden walk'),bridge=pins.find(p=>p.name==='Island bridge');
assert(start && bridge && valid(start.x,start.z));
const path=find(start,bridge);
assert(path.length>1&&path.every(p=>inside(p.x,p.z)));
for(const [x,z] of [[-3874,900],[0,0],[50,600],[420,99],[300,990],[1370,650],[1111,1100],[NaN,0]]){
 assert(!valid(x,z));
 assert.equal(find(start,{x,z}).length,0);
 assert.equal(focus(x,z,start).x,start.x);
 assert.equal(focus(x,z,start).z,start.z);
}
console.log('PASS:',blocks.length,'in-game building entries,',pins.length,'waypoints, local routing, outside points rejected, no city pack.');
