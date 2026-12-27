const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
process.chdir(__dirname);
const mod=path.dirname(require.resolve('three'));
const js=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['./main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',nodePaths:[path.dirname(path.dirname(mod))]}).outputFiles[0].text;
const page=fs.readFileSync('template.html','utf8').replace('__GLB__',()=>fs.readFileSync('../results/T_-9_10.glb','base64')).replace('__PLAN__',()=>fs.readFileSync('../data/tile.json','utf8').replaceAll('<','\\u003c')).replace('__SCRIPT__',()=>js.replace(/<\/script/gi,'<\\/script'));
fs.copyFileSync(path.join(mod,'../LICENSE'),'THREE-LICENSE.txt');
fs.writeFileSync('../Walk.html',page);
