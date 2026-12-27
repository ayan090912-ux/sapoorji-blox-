// Build a pocket review page, using the game code (not a screenshot or GLB proxy).
import {build} from 'esbuild';
import {writeFile,readFile} from 'node:fs/promises';
import {CAMPUS_MODELS} from '../src/newtown.js';
const result=await build({entryPoints:['campuses/preview.js'],platform:'browser',format:'iife',bundle:true,
  minify:true,write:false,legalComments:'inline',target:'es2020',define:{CAMPUS_SELECTION:JSON.stringify(CAMPUS_MODELS)}});
const html=await readFile('campuses/template.html','utf8');
await writeFile('campuses/Campuses.html',html.replace('/*bundle*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
