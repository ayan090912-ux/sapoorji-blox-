// Pilot coordinates are game coordinates, not a survey.
(()=>{
 const q=new URLSearchParams(location.search),before=q.has('before'),photo=q.has('view'),bench=q.has('bench');
 const pick=b=>!before&&b.t===0&&b.floors===4&&b.number>=495&&b.number<=503&&b.z>380&&b.z<385&&b.x>199&&b.x<339;
 const strip=(x,z)=>x>184&&x<352&&z>391.8&&z<404.7;
 const replaced=(x,y,z,w,d)=>!before&&strip(x,z)&&y>.066&&y<.209&&w<45&&d<45;
 const floor=(x,z)=>!before&&strip(x,z)?(z>400&&(x<283.6||x>296.4)?.173:.091):null;
 const views=[[202,401.4,218,5.64,389],[247,401.4,251,6.35,389],[302,401.4,268,4.05,389.8]];
 const el=id=>document.getElementById(id),path={x:196,z:401.35,yaw:-.91};
 let start;
 function mount(E){
  const {renderer:r,camera:cam,player:p,scene:s,software:cpu}=E,here=p.root.position,d=s.userData;
  let grade,update,tour=false,origin,prior,report,last,view=+q.get('view')||1;
  const frames=[];d.photo=photo;d.extras=!q.has('nofiller');
  function button(id,text){let b=document.createElement('button');b.id=id;b.type='button';b.textContent=text;return b}
  const trigger=button('streetTour','▷  Walk · 30 s');trigger.hidden=true;el('overlay').append(trigger);
  const extras=button('extrasSwitch','Hide street extras');el('tourLink').after(extras);
  function label(){extras.textContent=(d.extras?'Hide':'Show')+' street extras'}
  label();extras.onclick=()=>{d.extras=!d.extras;label();r.shadowMap.needsUpdate=true};
  const panel=document.createElement('output');panel.id='streetStats';if(bench)document.body.append(panel);
  function quality(value){
   grade=['low','medium','high'].includes(value)?value:'medium';el('graphics').value=d.grade=grade;
   if(!photo&&!bench)try{localStorage.setItem('nt-quality',grade)}catch{}
   if(!cpu){
    r.setPixelRatio(Math.min(devicePixelRatio,grade==='low'?1:grade==='high'?1.8:1.25));
    r.setSize(innerWidth,innerHeight);r.shadowMap.enabled=grade!=='low';r.shadowMap.needsUpdate=true
   }
  }
  let pref;try{pref=localStorage.getItem('nt-quality')}catch{}
  quality(q.get('quality')||(photo?'high':pref)||(E.mobile?'low':cpu?'medium':'high'));
  const blocks=E.blocks.filter(pick);
  function select(){
   const [x,z,tx,ty,tz]=views[view-1]||views[0],yaw=Math.atan2(x-tx,z-tz);
   E.spawn({x,z,yaw});E.turn(yaw);r.shadowMap.needsUpdate=true
  }
  function finish(reason){
   if(!tour)return;
   E.stop();tour=false;trigger.textContent='▷  Walk · 30 s';
   if(bench){
    const a=frames.slice(4).sort((x,y)=>x-y);
    report=reason+' · '+(here.x-196).toFixed(1)+' m · '+((performance.now()-origin)/1000).toFixed(2)+' s · '+a.length+' intervals · '+(1000*a.length/a.reduce((x,y)=>x+y,0)).toFixed(2)+' FPS · p95 '+Math.round(a[Math.floor(.95*a.length)])+' ms'
   }
  }
  function walk(){
   if(tour)return finish('Paused');
   E.spawn(path);E.turn(path.yaw);tour=true;prior=0;origin=0;frames.length=0;report='';
   trigger.textContent='Ⅱ  Stop walk';el('keyGuide').hidden=true
  }
  trigger.onclick=()=>{trigger.blur();walk()};
  el('tourLink').onclick=()=>location.assign('./?walk=1');
  for(const ev of ['pointerdown','keydown','wheel'])addEventListener(ev,e=>{
   if(e.target!==trigger)finish('Manual control');
   if(photo&&ev==='keydown'&&/^[123]$/.test(e.key)){view=+e.key;select()}
  },true);
  start=()=>{
   if(photo||bench||q.has('walk')){
    E.spawn(path);E.turn(path.yaw);
    if(photo||bench)E.day();
    if(photo){document.documentElement.classList.add('survey');select()}
    else if(q.has('walk')||bench)walk()
   }
   if(bench){
    let blocked=0;for(let x=196;x<=325;x+=.25)if(!E.valid(x,path.z))blocked++;
    panel.dataset.check=blocks.length+' cores · '+blocked+'/517 blocked'
   }
  };
  function input(cancel,w,dt){
   if(!tour)return 0;
   if(cancel||here.x>324.998||Math.abs(here.z-path.z)>.25){finish(cancel?'Manual control':'End');return 0}
   if(!origin){origin=w;return 0}
   const t=Math.min(1,(w-origin)/30000);
   E.turn(-.94+.205*Math.sin(t*2*Math.PI-.48)-.055*Math.cos(t*4*Math.PI));
   return Math.min(15,Math.max(0,(196+129*t-here.x)/Math.max(dt,.001)))
  }
  function frame(time,dt){
   d.street=here.x>116&&here.x<419&&here.z>316&&here.z<474;
   d.district=d.street&&!before;
   if(d.district&&!update){update=window.District(E,blocks);r.shadowMap.needsUpdate=true}
   if(update)update(time,dt,d.street,grade);
   if(photo){
    const [x,z,tx,ty,tz]=views[view-1]||views[0];
    p.root.visible=p.shadow.visible=false;cam.position.set(x,1.8,z);cam.lookAt(tx,ty,tz);cam.fov=58;cam.updateProjectionMatrix()
   }else trigger.hidden=!tour&&!(Math.abs(here.x-196)<2&&Math.abs(here.z-path.z)<1.5);
   if(tour)d.rest=false
  }
  function measured(w){
   if(!bench||cpu&&r.last===last)return;last=r.last;
   if(tour&&prior)frames.push(w-prior);
   prior=w;
   panel.textContent=(cpu?'Canvas':'WebGL')+' · '+innerWidth+' × '+innerHeight+' · '+grade+' · '+panel.dataset.check+'\n'+(report||((here.x-196).toFixed(1)+' m · '+frames.length+' frames'))
  }
  return {quality,input,frame,measured}
 }
 window.Street={pick,replaced,mount,floor,start:()=>start?.()}
})();
