// Bundle this copy for a local, solo game. Do not edit the live Worker entry.
import {gzipSync} from 'node:zlib';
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
// Large GIS arrays and library assets are embedded in the single-file edition.
// Decode a gzip stream without eval, CDNs or fetching any local files.
const compressed=gzipSync(data('.js'),{level:9}).toString('base64');
const loader=`<div id="boot" style="position:fixed;inset:0;display:grid;place-items:center;z-index:2147483647;background:#102526;color:#c4eadb;font:600 17px system-ui">Loading New Town…</div>
<script type="application/octet-stream" id="payload">${compressed}</script>
<script>
(async()=>{
 const boot=document.getElementById('boot');
 try{
  if(!window.DecompressionStream)throw new Error('Use a recent version of Safari, Chrome or Firefox.');
  const node=document.getElementById('payload');
  const raw=atob(node.textContent);node.remove();
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const decoded=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const script=document.createElement('script');
  script.textContent=await new Response(decoded).text();
  document.body.appendChild(script);script.remove();boot.remove();
 }catch(error){boot.textContent='Cannot start New Town. '+error.message}
})();
</script>`;
page=page.replace('</head>',()=>'<style>'+data('.css')+'</style></head>')
  .replace(tag,()=>loader);
await writeFile('../Play.html',page);
