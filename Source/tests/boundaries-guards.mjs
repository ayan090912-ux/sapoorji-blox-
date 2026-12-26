import assert from 'node:assert/strict';
import { A_BLOCK_POLY, E_BLOCK_POLY, GATE_DEFS } from '../src/boundaries.js';
import { guardStations, towerHomes } from '../src/guards.js';
import { residences } from '../src/residences.js';

const inPoly = (x, z, poly) => {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [c, d] = poly[j];
    if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) ins = !ins;
  }
  return ins;
};

const bs = residences();
const aIn = bs.filter((b) => inPoly(b.x, b.z, A_BLOCK_POLY));
const eIn = bs.filter((b) => inPoly(b.x, b.z, E_BLOCK_POLY));
assert.equal(aIn.length, 95, `A-block count ${aIn.length}`);
assert.equal(aIn.filter((b) => !b.provisional && b.cluster !== 'A').length, 0);
assert.equal(eIn.length, 141, `E-block count ${eIn.length}`);
assert.equal(eIn.filter((b) => !b.provisional && b.cluster !== 'E').length, 0);

// Zero building overlaps on A & E boundary walls
for (const [label, poly] of [['A-block', A_BLOCK_POLY], ['E-block', E_BLOCK_POLY]]) {
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az));
    for (let k = 0; k <= steps; k++) {
      const f = k / (steps || 1);
      const x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      for (const b of bs) {
        const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0);
        const dx = x - b.x, dz = z - b.z;
        const lx = dx * c + dz * s, lz = -dx * s + dz * c;
        assert(!(Math.abs(lx) < b.w / 2 + 0.4 && Math.abs(lz) < b.d / 2 + 0.4), `${label} seg ${i} hits ${b.name}`);
      }
    }
  }
}

assert.equal(GATE_DEFS.filter((g) => g.id.startsWith('a-gate-')).length, 3);
assert.equal(GATE_DEFS.filter((g) => g.id.startsWith('e-')).length, 3);
assert.equal(towerHomes.length, 120);
assert.equal(guardStations.length, 120);
assert.equal(new Set(guardStations.map((s) => s.building.gameName)).size, 120);
console.log('PASS: A-block (95/95, 3 gates, 0 overlaps), E-block (141/141, 3 gates, 0 overlaps), 120/120 tower guard stations');
