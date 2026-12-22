// Bundle this copy for a local, solo game. Do not edit the live Worker entry.
import {build} from 'esbuild';
import {readFile, writeFile} from 'node:fs/promises';
const input = await readFile('src/main.js','utf8');
const entry = input
  .replace(/function startNetworking\(\)\{[^\n]+\}/, "function startNetworking(){netStatus(false);}")
  .replace(/^window\.addEventListener\('pagehide',.*$/m,'')
  .replace('Private prototype','Offline · Solo');
if (entry.includes('setInterval(syncWorld') || entry.includes('sendBeacon')) throw Error('Check network calls before making a solo bundle');
const result = await build({
  stdin:{contents:entry,resolveDir:process.cwd()+'/src',loader:'js',sourcefile:'main.js'},
  bundle:true,platform:'browser',target:'es2020',minify:true,write:false,outfile:'play.js',format:'iife',
  legalComments:'inline'
});
const data = ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text;
let page=await readFile('index.html','utf8');
const tag='<script type="module" src="/src/main.js"></script>';
if (!page.includes(tag)) throw Error('Cannot locate game entry point');
page=page.replace('</head>',()=>'<style>'+data('.css')+'</style></head>')
  .replace(tag,()=>'<script>'+data('.js')+'</script>');
await writeFile('../Play.html',page);
