import * as T from 'three';

// A separate, lightweight portrait set keeps the street simulation out of
// the wardrobe and lets the key light stay fixed as the player turns.
export function studio(player,spawn,fauna){
 const scene=new T.Scene();
 const backdrop=document.createElement('canvas'),ctx=backdrop.getContext('2d',{willReadFrequently:true});
 let map=new T.CanvasTexture(backdrop);map.colorSpace=T.SRGBColorSpace;
 scene.background=map;
 const sky=new T.HemisphereLight(0xfff7eb,0xb6bbc5,1.53);
 const light=(color,n,x,y,z)=>{
  const l=new T.DirectionalLight(color,n);l.position.set(x,y,z);scene.add(l);return l
 };
 const key=light(0xffe4cb,2.12,3,4,-4);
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
  const id=[innerWidth,innerHeight,mood].join('.');
  if(stamp===id)return;
  stamp=id;
  map.dispose();map=new T.CanvasTexture(backdrop);map.colorSpace=T.SRGBColorSpace;scene.background=map;
  const night=mood==='night',day=mood==='day';
  sky.intensity=night?1.11:1.62;key.intensity=day?2.51:night?1.35:1.98;
  edge.color.set(night?'#7faaff':day?'#fff4dc':'#ffb162');
  const w=backdrop.width=Math.min(2304,innerWidth*1.5),h=backdrop.height=Math.min(2100,innerHeight*1.5);
  const small=innerWidth<=740&&innerHeight>innerWidth||innerWidth/innerHeight<=.8;
  const floor=small?.35:.756;
  const g=ctx.createLinearGradient(0,0,0,h);
  const colors=night?['#0d1527','#344670','#707b9b','#263451','#0e151e']:day?
   ['#305e77','#9cd0df','#ffefc8','#84959d','#152737']:['#292b45','#b96f6b','#ffcc8a','#976b64','#191b27'];
  [0,floor*.52,floor,floor+.01,1].forEach((v,i)=>g.addColorStop(v,colors[i]));
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const x=w*(small?.79:.827),y=h*floor*.589,r=h*floor*(night?.066:.125);
  const bloom=ctx.createRadialGradient(x,y,0,x,y,r*3.7);
  bloom.addColorStop(0,night?'#adc8ffaa':'#ffda8cdd');bloom.addColorStop(1,'#ffffdd00');
  ctx.fillStyle=bloom;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=night?'#e2f1ff':'#fff0bd';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  let seed=14;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<3;i++){
   const scale=h*floor/680;
   ctx.save();ctx.scale(scale,scale);
   for(let a=-10;a<w/scale+80;){
    const width=24+random()*81,top=664-(random()**2*260+56)*(1-i*.21);
    ctx.fillStyle=['#30314c38','#232a4159','#161e30a6'][i];
    ctx.fillRect(a,top,width,680-top);ctx.fillRect(a+width*.3,top-12,width*.28,12);
    for(let b=top+6;b<672;b+=13)for(let u=a+5;u<a+width-7;u+=10){
     ctx.fillStyle=random()<(night?.37:.13)?'#ffd79aab':'#12203244';ctx.fillRect(u,b,5,7);
    }
    a+=width+random()*20;
   }
   ctx.restore();
  }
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
