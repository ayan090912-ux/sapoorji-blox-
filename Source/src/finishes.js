import * as T from 'three';
import maps from './materialMaps.json' with {type:'json'};

const cache=new Map();
export function finish(id){
 if(!cache.has(id)){
  const t=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(maps[id]);
  t.name=id;t.colorSpace=T.SRGBColorSpace;
  if(id==='lighting')t.mapping=T.EquirectangularReflectionMapping;
  else{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
  cache.set(id,t)
 }
 return cache.get(id)
}
