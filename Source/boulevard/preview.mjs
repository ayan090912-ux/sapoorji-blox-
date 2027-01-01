// Standalone review without the city arrays or a server.
import {build} from 'esbuild';
import {writeFile,readFile} from 'node:fs/promises';
import {CITY_MODELS} from '../src/newtown.js';
import {places06} from '../src/boulevard.js';
const list=places06.map(m=>CITY_MODELS.find(b=>b.postcard.key===m.key));
if(list.some(b=>!b))throw Error('Recheck mapped IDs after refreshing city data');
const result=await build({entryPoints:['boulevard/preview.js'],platform:'browser',format:'iife',bundle:true,
  minify:true,write:false,legalComments:'inline',target:'es2020',define:{STREET_SELECTION:JSON.stringify(list)}});
const html=await readFile('boulevard/template.html','utf8');
await writeFile('boulevard/Street.html',html.replace('/*bundle*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
await writeFile('boulevard/selection.json',JSON.stringify(list.map(({postcard:m,x,z,source_date,levelsMapped,poly})=>({
  key:m.key,label:m.label,idx:m.idx,mapRef:m.footprint,snapshot:source_date,x,z,poly,ref:m.ref,estimatedHeight:m.height,floors:m.floors,
  levelSource:levelsMapped?'real-mapped':'photo-estimated',confidence:'photo-estimated',placement:'assumed'
})),null,2)+'\n');
