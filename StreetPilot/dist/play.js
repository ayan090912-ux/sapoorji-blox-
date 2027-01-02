(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const root = el('game');
  const boot = el('boot'), status = el('loadText'), bar = el('loadingBar');
  const creator = new URL(location.href).searchParams.get('create') === '1';
  const prefs = {
    get(k){try{return localStorage.getItem('nt-play:'+k)}catch{return null}},
    set(k,v){try{localStorage.setItem('nt-play:'+k,v)}catch{}}
  };
  el('retry').onclick=()=>location.reload();
  async function launch() {
    const res = await fetch('./newtown.bin');
    if(!res.ok) throw Error('Map download failed ('+res.status+').');
    const total = Number(res.headers.get('Content-Length')) || 12300000;
    let size=0;
    const stream = res.body.pipeThrough(new TransformStream({
      transform(bytes,out){size+=bytes.length;bar.value=Math.min(90,90*size/total);out.enqueue(bytes)}
    })).pipeThrough(new DecompressionStream('gzip'));
    const payload = await new Response(stream).text();
    status.textContent = 'Preparing New Town…';
    bar.value=95;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    // Portable build with the software renderer hooks from prepare.py.
    const script=document.createElement('script');
    script.textContent=payload;
    document.body.append(script);script.remove();
    if (!el('welcome').onsubmit || !el('start').options.length) throw Error('Unable to start the 3D player.');
    configure();
    bar.value=100;
    if (!creator) {
      const name=el('nickname');
      if(!name.value.trim())name.value='Explorer';
      name.dispatchEvent(new Event('input',{bubbles:true}));
      el('welcome').requestSubmit();window.Street.start();
    }
    if(!creator && root.classList.contains('playing')){
      status.textContent='Entering New Town…';
    }
    requestAnimationFrame(()=>requestAnimationFrame(()=>boot.remove()));
  }
  function configure(){
    const selector=el('start');
    const stored=prefs.get('spawn');
    const start=Array.from(selector.options).find(o=>o.textContent===stored) ||
      Array.from(selector.options).find(o=>o.textContent==='Biswa Bangla Gate');
    if(start){selector.value=start.value;selector.dispatchEvent(new Event('change'))}
    el('welcome').addEventListener('submit',()=>{
      if(root.classList.contains('playing')) {
        prefs.set('spawn',selector.selectedOptions[0].textContent);
        if(creator)history.replaceState(null,'',location.pathname);
      }
    });
    el('editStart').onclick=()=>{const u=new URL(location.href);u.searchParams.set('create','1');location.assign(u)};
    const toast=el('toast');
    new MutationObserver(()=>{
      const text=toast.textContent;
      if(/swept litter into the dustbin/i.test(text))toast.style.opacity='0';
      if(text.startsWith('map3d 3D Explorer'))toast.textContent='Drag to orbit. Select Land Here to return to the street.';
    }).observe(toast,{childList:true});
    const drawer=el('drawer');
    const closeMenu=()=>{if(!drawer.hidden)el('closeNav').click()};
    const inputMode=matchMedia('(pointer:coarse), (max-width:780px)');
    const touch=el('useStick');
    function setTouch(){
      touch.checked=inputMode.matches||prefs.get('touch')==='on';
      el('stickChoice').hidden=inputMode.matches;
      root.classList.toggle('virtual',touch.checked);
    }
    touch.onchange=()=>{prefs.set('touch',touch.checked?'on':'off');setTouch()};
    inputMode.addEventListener('change',setTouch);
    setTouch();
    const help=el('playHelp');
    const guide=el('keyGuide');
    function showHelp(){
      closeMenu();
      window.dispatchEvent(new Event('blur'));
      help.showModal();
      help.querySelector('.helpContent').scrollTop=0;
    }
    el('drawerHelp').onclick=el('helpKeys').onclick=guide.onclick=showHelp;
    el('dismissHelp').onclick=el('returnToGame').onclick=()=>help.close();
    help.addEventListener('close',()=>document.activeElement?.blur());
    help.addEventListener('click',e=>{if(e.target===help){
      const b=help.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)help.close();
    }});
    window.addEventListener('keydown',e=>{
      if(help.open){
        e.stopImmediatePropagation();
        if(e.key==='Escape'||e.key==='?'){e.preventDefault();help.close()}
        return;
      }
      if(!root.classList.contains('playing')||e.metaKey||e.ctrlKey||e.altKey||e.repeat||
          e.target.closest('input,textarea,select,[contenteditable]'))return;
      if(e.code==='KeyM'&&!el('atlas').hidden){
        e.preventDefault();e.stopImmediatePropagation();el('mapX').click();return;
      }
      if(!el('helpKeys').getClientRects().length||document.querySelector('dialog[open]'))return;
      if(e.key==='?'){e.preventDefault();e.stopImmediatePropagation();showHelp()}
      if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].includes(e.code))guide.hidden=true;
    },true);
    // Keep the original buttons and handlers. Only relocate infrequent actions.
    const extras=el('extras');
    for (const [id,label] of [['rbxArena','Arena'],['rbxShiftLock','Camera lock'],['rbxAudit','Map sources'],['rbxRespawn','Respawn']]){
      const b=el(id);
      b.textContent=label;b.title=label;
      b.addEventListener('click',closeMenu,true);extras.append(b);
    }
    const locationBox=document.querySelector('.rbx-loc-pill');
    locationBox.id='placeInfo';
    locationBox.prepend(el('rbxTimeCycle'));
    el('overlay').append(locationBox);
    el('rbxTimeCycle').setAttribute('aria-label','Change time of day');
    const data=el('rbxLoc');data.textContent=selector.selectedOptions[0].textContent;
    el('rbxMap3d').title='Aerial map. Select Land Here to return to ground level.';
    el('rbxMap').setAttribute('aria-keyshortcuts','M');
    el('rbxMap3d').setAttribute('aria-keyshortcuts','V');
    el('networkStatus').title='Single player in this browser';
    el('atlas').addEventListener('keydown',e=>{
      if(e.key==='Enter'&&e.target===el('lookup')){
        const first=el('places').querySelector('button');
        if(first){e.preventDefault();first.click();el('lookup').blur();}
      }
    });
  }
  launch().catch(e=>{
    console.error(e);
    status.textContent=typeof DecompressionStream==='undefined'?'Open this game in a current Chrome or Safari browser.':'The city could not load. Check your connection and try again.';
    bar.hidden=true;el('retry').hidden=false;
  });
})();
