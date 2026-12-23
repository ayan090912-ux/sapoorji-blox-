import {finish} from './finishes.js';
import streetViews from './portraitSet.json' with {type:'json'};
import * as T from 'three';

// A separate, lightweight portrait set keeps the street simulation out of
// the wardrobe and lets the key light stay fixed as the player turns.
export function studio(player,spawn,fauna){
 const scene=new T.Scene();
 // Three renders of the playable Spriha walk. Cache them so the wardrobe
 // can keep animating the character without redrawing the whole township.
 const views={};
 for(const [phase,uri] of Object.entries(streetViews)){
  const photo=views[phase]=new Image();photo.src=uri
 }
 const backdrop=document.createElement('canvas'),ctx=backdrop.getContext('2d',{willReadFrequently:true});
 let map=new T.CanvasTexture(backdrop);map.colorSpace=T.SRGBColorSpace;
 scene.background=map;
 scene.environment=finish('lighting');scene.environmentIntensity=.24;
 const sky=new T.HemisphereLight(0xfff7eb,0xb6bbc5,1.53);
 const light=(color,n,x,y,z)=>{
  const l=new T.DirectionalLight(color,n);l.position.set(x,y,z);scene.add(l);return l
 };
 const key=light(0xfff4eb,1.83,3,4,-4);
 light(0xbddcff,.83,-3,2,-2);
 const edge=light(0xffc681,3,-3,3,3);
 scene.add(sky,player.root);
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const pen=shade.getContext('2d',{willReadFrequently:true}),grad=pen.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#11141af0');grad.addColorStop(.45,'#10152577');grad.addColorStop(1,'#10152500');
 pen.fillStyle=grad;pen.fillRect(0,0,128,128);
 const foot=new T.Mesh(new T.PlaneGeometry(1.57,.86),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
 foot.rotation.x=-Math.PI/2;foot.position.set(spawn.x,.115,spawn.z);scene.add(foot);
 let stamp='';
 const companions=[null,fauna.dogs[0],fauna.cats[0]];
 let selected=null;
 function lightSet(mood,pet,zoom){
  const next=zoom?null:companions[pet];
  if(selected!==(next?.root||null)){
   if(selected)scene.remove(selected);
   selected=next?.root||null;
   if(selected){
    scene.add(selected);selected.visible=true;
    selected.position.set(spawn.x-.57,.142,spawn.z+.058);
    selected.rotation.y=Math.PI-.54;
   }
  }
  if(selected)next.tail.rotation.y=Math.sin(performance.now()*.005)*.49;
  const source=views[mood]||views.evening;
  const id=[innerWidth,innerHeight,mood,zoom,source.naturalWidth].join('.');
  if(stamp===id)return;
  stamp=id;
  map.dispose();map=new T.CanvasTexture(backdrop);map.colorSpace=T.SRGBColorSpace;scene.background=map;
  const night=mood==='night',day=mood==='day';
  sky.intensity=night?1.11:1.62;key.intensity=day?2.51:night?1.35:1.98;
  edge.color.set(night?'#7faaff':day?'#fff4dc':'#ffb162');
  const w=backdrop.width=Math.min(2304,innerWidth*1.5),h=backdrop.height=Math.min(2100,innerHeight*1.5);
  const small=innerWidth<=740&&innerHeight>innerWidth||innerWidth/innerHeight<=.8;
  const hView=small?h*.486:h;
  ctx.fillStyle=night?'#0e1623':day?'#5e8195':'#493741';ctx.fillRect(0,0,w,h);
  if(source.naturalWidth){
   const scale=Math.max(hView*1.09/820,w*(small?1.12:1.44)/1360);
   const dw=scale*1360,dh=scale*820;
   ctx.save();
   ctx.filter='blur('+Math.max(3,Math.round(hView*(zoom?.012:.006)))+'px)';
   ctx.drawImage(source,w*(small?.495:.648)-dw*.5,hView*.49-dh*.5,dw,dh);
   ctx.restore()
  }
  const g=ctx.createLinearGradient(0,0,0,hView);
  g.addColorStop(0,'#0d111c75');g.addColorStop(.47,'#16182729');
  g.addColorStop(.85,'#0c101b2b');g.addColorStop(1,small?'#121420':'#12142082');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const vignette=ctx.createLinearGradient(0,0,w,0);
  vignette.addColorStop(0,'#090f1da8');vignette.addColorStop(.66,'#11142600');vignette.addColorStop(1,'#090d202b');
  ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
  map.needsUpdate=true;
 }
 return {scene,lightSet,close(world){
  for(const a of companions.slice(1)){
   world.add(a.root);a.root.position.set(a.x,.122,a.z);a.root.rotation.y=a.angle;
  }
  world.add(player.root);map.dispose();foot.geometry.dispose();foot.material.map.dispose();foot.material.dispose();scene.clear();
 }};
}
