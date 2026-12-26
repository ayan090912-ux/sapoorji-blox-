import * as T from 'three';
import maps from './materialMaps.json' with {type:'json'};
import unrealPBR from './unrealPBR.json' with {type:'json'};

const cache=new Map();
const pbrCache=new Map();

export function finish(id){
 if(!cache.has(id)){
  const t=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(maps[id]);
  t.name=id;t.colorSpace=T.SRGBColorSpace;
  if(id==='lighting')t.mapping=T.EquirectangularReflectionMapping;
  else{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}
  cache.set(id,t)
 }
 return cache.get(id)
}

function loadLinear(key,dataUrl){
 if(!pbrCache.has(key)){
  const t=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(dataUrl);
  t.name=key;t.colorSpace=T.NoColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
  pbrCache.set(key,t);
 }
 return pbrCache.get(key);
}

// Returns full PBR texture set imported from Unreal/SourceArt/Textures
// (DirectX normal maps converted to OpenGL for Three.js + ARM roughness/AO).
export function pbr(id){
 const entry=unrealPBR[id];
 const out={map:finish(id)};
 if(!entry)return out;
 if(entry.normal)out.normalMap=loadLinear(id+':normal',entry.normal);
 if(entry.roughness)out.roughnessMap=loadLinear(id+':roughness',entry.roughness);
 if(entry.ao)out.aoMap=loadLinear(id+':ao',entry.ao);
 return out;
}

// Convenience helper to apply Unreal PBR normal + roughness detail onto any MeshStandardMaterial
export function applyUnrealPBR(mat,id,normalScale=0.85,repeat=1){
 const set=pbr(id);
 if(set.normalMap){
  mat.normalMap=set.normalMap;
  mat.normalScale=new T.Vector2(normalScale,normalScale);
  if(repeat!==1)set.normalMap.repeat.set(repeat,repeat);
 }
 if(set.roughnessMap){
  mat.roughnessMap=set.roughnessMap;
  if(repeat!==1)set.roughnessMap.repeat.set(repeat,repeat);
 }
 mat.needsUpdate=true;
 return mat;
}
