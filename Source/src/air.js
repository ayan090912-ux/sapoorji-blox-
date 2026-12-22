import * as T from 'three';
export function atmosphere(scene,coarse,software){
 let engine,engineGain,ctx,volume,nextBird=0,raining=false;
 const rain=document.createElement('canvas');
 rain.style.cssText='position:absolute;inset:0;pointer-events:none;width:100%;height:100%';
 document.getElementById('world').after(rain);
 const g=rain.getContext('2d');
 const streaks=Array.from({length:coarse?95:260},()=>[Math.random(),Math.random(),.68+Math.random()*.41]);
 function change(weather,sound){
  const now=new Date(Date.now()+19800000),m=now.getUTCMonth()+1;
  raining=weather==='rain'||(weather==='season'&&m>=6&&m<=9&&(now.getUTCDate()+now.getUTCHours())%4===1);
  rain.hidden=!raining;
  if(scene.userData.wet)scene.userData.wet.value=raining?1:0;
  for(const o of scene.children)if(o.isInstancedMesh&&o.material.color.getHexString()==='637485'){
   o.material.roughness=raining?.29:1;o.material.metalness=raining?.21:0;
   o.material.color.set(raining?'#404f5e':'#637485');o.userData.road=true
  }else if(o.userData?.road&&!raining){
   o.material.color.set('#637485');o.material.roughness=1;o.material.metalness=0
  }
  if(sound==='on'&&!ctx&&window.AudioContext){
   ctx=new AudioContext();
   engine=ctx.createOscillator();engine.type='triangle';
   engineGain=ctx.createGain();engineGain.gain.value=0;
   engine.connect(engineGain).connect(ctx.destination);engine.start();volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination);
   const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),raw=buf.getChannelData(0);
   for(let i=0;i<raw.length;i++)raw[i]=2*Math.random()-1;
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();src.buffer=buf;src.loop=true;filter.type='lowpass';filter.frequency.value=390;
   src.connect(filter).connect(volume);src.start();
  }
  if(ctx){
   if(sound==='on')ctx.resume();else ctx.suspend()
  }
 }
 function motor(speed,on){
  if(!ctx)return;
  const gear=Math.min(4,Math.floor(speed/7.4)),rpm=speed-gear*5.5;
  engine.frequency.setTargetAtTime(46+rpm*6.25,ctx.currentTime,.12);
  engineGain.gain.setTargetAtTime(on?.043+speed*.0016:0,ctx.currentTime,.075);
 }
 function tick(p,t,phase){
  if(scene.userData.wind)scene.userData.wind.value=t;
  if(raining){
   if(rain.width!==innerWidth||rain.height!==innerHeight){rain.width=innerWidth;rain.height=innerHeight}
   g.clearRect(0,0,innerWidth,innerHeight);g.strokeStyle='rgba(210,229,240,.39)';g.beginPath();
   for(let [x,y,k] of streaks){
    const a=((x+t*.046*k)%1)*innerWidth,b=((y+t*1.06*k)%1)*innerHeight;
    g.moveTo(a,b);g.lineTo(a+1.9,b+17*k)
   }
   g.stroke()
  }
  if(!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime;
  volume.gain.setTargetAtTime((raining?.19:.034)+Math.max(0,1-Math.abs(p.z-420)/95)*.12,now,.16);
  if(now>nextBird&&phase!=='night'){
   nextBird=now+3+Math.random()*6;
   for(let i=0;i<3;i++){
    const start=now+i*.155,osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.frequency.setValueAtTime(1780+Math.random()*620,start);osc.frequency.exponentialRampToValueAtTime(2820,start+.104);
    gain.gain.setValueAtTime(.00001,start);gain.gain.linearRampToValueAtTime(.013,start+.022);gain.gain.exponentialRampToValueAtTime(.00001,start+.114);
    osc.connect(gain).connect(ctx.destination);osc.start(start);osc.stop(start+.13)
   }
  }
 }
 return {motor,change,tick}
}
