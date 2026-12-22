import {build} from 'vite';
import {mkdir,readFile,writeFile,readdir,rm,copyFile} from 'node:fs/promises';
import path from 'node:path';
const temp='.client-build';
await rm(temp,{recursive:true,force:true});await rm('dist',{recursive:true,force:true});
await build({build:{outDir:temp,emptyOutDir:true,target:'es2020',assetsInlineLimit:0}});
let assets={};async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isDirectory()){await walk(p);continue;}const req='/'+path.relative(temp,p);assets[req]={body:await readFile(p,'utf8'),mime:entry.name.endsWith('.js')?'text/javascript; charset=utf-8':entry.name.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8'}}}
await walk(temp);assets['/']=assets['/index.html'];await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const api=await readFile('worker/api.js','utf8');
await writeFile('dist/server/index.js',api+'\nconst ASSETS='+JSON.stringify(assets)+';\nexport default {async fetch(req,env){const u=new URL(req.url);if(u.pathname==="/api/social"||u.pathname==="/api/world"||u.pathname==="/api/leave"){try{return await worldAPI(req,env)}catch(e){console.error("world API", e.message);return json({error:"World service unavailable"},503)}}const asset=ASSETS[u.pathname];if(!asset)return new Response("Not found",{status:404});return new Response(asset.body,{headers:{"Content-Type":asset.mime,"Cache-Control":u.pathname.startsWith("/assets/")?"public, max-age=31536000, immutable":"no-cache","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}})}};\n');
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');await rm(temp,{recursive:true,force:true});console.log('Worker built with '+Object.keys(assets).length+' served asset paths.');
