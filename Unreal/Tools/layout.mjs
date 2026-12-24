// Export the game coordinate system directly, without re-tracing the street grid.
import {buildings,roads,minor,footways,crossings,landmarks,rides} from '../../Source/src/layout.js';
import {north,south} from '../../Source/src/pond.js';
import {plan} from '../../Source/src/plans.js';
import {writeFileSync} from 'node:fs';
const homes=[1,2,3].map(n=>plan(buildings.find(b=>b.bhk===n),1,1));
writeFileSync(new URL('../SourceArt/plan.json',import.meta.url),JSON.stringify({buildings,roads,minor,footways,crossings,landmarks,rides,north,south,homes})+'\n');
