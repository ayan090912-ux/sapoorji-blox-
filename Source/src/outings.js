import {venues,landmarks} from './layout.js';

// Toggle orthogonal neighbours. Scrambling from a solved grid guarantees a solution.
export function sunlight(bits,i){
 for(let j=0;j<9;j++){
  if(Math.abs(j%3-i%3)+Math.abs(Math.floor(j/3)-Math.floor(i/3))<=1)bits^=1<<j
 }
 return bits
}
const instructions={
 sun:'Light up all nine tiles. Tap a tile to switch it and its neighbours above, below and to each side. Diagonals stay the same.',
 pairs:'Turn over two tiles at a time. Find all six flower pairs in as few turns as you can.',
 echo:'Watch the lily pads light up, then tap them in the same order. Complete five rounds to earn a stamp.',
 dash:'Catch the glowing firefly as it moves between leaves. Get 10 in 20 seconds to earn a stamp.'
};
const key='shukhobrishti.gardens.v1';
const $=id=>document.getElementById(id);
function button(text,click){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=click;return b
}
export function outings({route,sfx}){
 const modal=$('gardenGame'),grid=$('gardenGrid'),status=$('gardenStatus'),actions=$('gardenActions');
 const best={};
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  for(const v of venues)if(Number.isFinite(data[v.slug]))best[v.slug]=data[v.slug]
 }catch{}
 const count=()=>Object.keys(best).length;
 const score=(slug,n)=>n+(slug==='pairs'||slug==='sun'?' turns':slug==='echo'?' rounds':' caught');
 function directions(v){
  $('gameList').close();modal.close();stop();route(v)
 }
 function menu(){
  const cards=$('gardenRoutes');
  cards.replaceChildren();
  $('trailCount').textContent=count()+' / '+venues.length+' stamps';
  for(const v of venues){
   const done=best[v.slug]!=null,b=button('',()=>directions(v));
   b.style.setProperty('--garden',v.paint);b.dataset.garden=v.slug;
   const icon=document.createElement('i'),name=document.createElement('b'),info=document.createElement('span'),arrow=document.createElement('strong');
   icon.textContent=done?'✓':v.icon;name.textContent=v.name;
   info.textContent=v.garden+(done?' · '+score(v.slug,best[v.slug]):'');
   arrow.textContent='Route →';b.append(icon,name,info,arrow);cards.append(b)
  }
  const clubs=$('clubRoutes');clubs.replaceChildren();
  for(const name of ['Ludo Club','Hide & Seek Club','Battle Arena']){
   const v=landmarks.find(p=>p.name===name);
   clubs.append(button(name+' ↗',()=>directions(v)))
  }
 }
 const timers=new Set();
 function after(ms,fn){
  const id=setTimeout(()=>{timers.delete(id);if(modal.open)fn()},ms);timers.add(id)
 }
 function stop(){
  timers.forEach(t=>clearTimeout(t));timers.clear()
 }
 modal.addEventListener('close',stop);
 function play(v){
  const {slug}=v;
  stop();grid.replaceChildren();actions.replaceChildren();status.textContent='';
  grid.className=slug;
  $('gardenTitle').textContent=v.name;
  $('gardenLabel').textContent=v.garden.toUpperCase();
  $('gardenRules').textContent=instructions[slug];
  const start=()=>{
   stop();grid.replaceChildren();actions.replaceChildren();status.textContent='';
   if(slug==='sun')sun();else if(slug==='pairs')pairs();else if(slug==='echo')echo();else dash();
   actions.append(button('Restart',start))
  };
  function finish(n,won){
   stop();grid.replaceChildren();actions.replaceChildren();
   if(won){
    best[slug]=(slug==='pairs'||slug==='sun'?Math.min:Math.max)(best[slug]??n,n);
    try{localStorage.setItem(key,JSON.stringify(best))}catch{}
    menu();sfx.play('star')
   }
   const next=venues.find(k=>!(k.slug in best)&&k.slug!==slug);
   const stamp=document.createElement('span');stamp.textContent=won?'✓':v.icon;
   grid.append(stamp);
   $('gardenRules').textContent=won?(count()===venues.length?'All garden stamps collected!':v.garden+' stamp earned · '+count()+' of '+venues.length):'Try again for the '+v.garden+' stamp.';
   status.textContent=score(slug,n)+(best[slug]?' · Best '+score(slug,best[slug]):'');
   actions.append(button('Play again',()=>{$('gardenRules').textContent=instructions[slug];start()}));
   if(won&&next)actions.append(button('Route to '+next.garden,()=>directions(next)));
   actions.firstChild.focus()
  }
  function sun(){
   const tiles=[],history=[],available=Array.from({length:9},(_,i)=>i);
   let board=511;
   for(let i=0;i<4;i++){
    const index=Math.floor(Math.random()*available.length);
    board=sunlight(board,available.splice(index,1)[0])
   }
   const undo=button('Undo',()=>{if(history.length&&board!==511){board=history.pop();draw()}});
   actions.append(undo);
   function draw(){
    undo.disabled=history.length===0;
    let n=0;
    tiles.forEach((b,i)=>{
     const lit=Boolean(board&(1<<i));if(lit)n++;
     b.textContent=lit?'☀':'☾';b.className=lit?'lit':'';
     b.setAttribute('aria-pressed',String(lit));
    });
    status.textContent=n+' / 9 lit · '+history.length+' turns';
    if(board===511)after(450,()=>finish(history.length,true))
   }
   for(let i=0;i<9;i++){
    const b=button('',()=>{
     if(board===511)return;
     history.push(board);board=sunlight(board,i);sfx.play('click');draw()
    });
    b.setAttribute('aria-label','Light '+(i+1));grid.append(b);tiles.push(b)
   }
   draw()
  }
  function pairs(){
   const flowers=['🌻','🌷','🌼','🌺','🌸','🌹'],deck=[...flowers,...flowers];
   for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]
   }
   let first=null,locked=false,turns=0,found=0;
   const report=()=>status.textContent=found+' / 6 pairs · '+turns+' turns';
   report();
   deck.forEach((item,i)=>{
    const hide=b=>{b.className='';b.textContent='✿';b.setAttribute('aria-label','Hidden tile '+(b.dataset.index))};
    const b=button('',()=>{
     if(locked||b.className)return;
     b.textContent=item;b.className='lit';b.removeAttribute('aria-label');sfx.play('click');
     if(!first){first=b;return}
     const prev=first;first=null;turns++;
     if(prev.textContent===item){
      found++;b.className=prev.className='matched';sfx.play('equip');
      if(found===6)after(480,()=>finish(turns,true))
     }else{
      locked=true;after(750,()=>{hide(prev);hide(b);locked=false})
     }
     report()
    });
    b.dataset.index=i+1;hide(b);grid.append(b)
   })
  }
  function echo(){
   const seq=[],pads=[];let listening=false,index=0;
   function glow(i){
    const p=pads[i];p.classList.add('lit');sfx.play('lily'+i);
    after(350,()=>p.classList.remove('lit'))
   }
   function show(){
    listening=false;index=0;status.textContent='Watch · Round '+(seq.length-1)+' / 5';
    seq.forEach((n,j)=>after(550+j*610,()=>glow(n)));
    after(550+seq.length*610,()=>{listening=true;status.textContent='Your turn · 0 / '+seq.length})
   }
   for(let i=0;i<4;i++){
    const b=button(String(i+1),()=>{
     if(!listening)return;
     if(seq[index]!==i){finish(seq.length-2,false);return}
     glow(i);index++;status.textContent='Your turn · '+index+' / '+seq.length;
     if(index===seq.length){
      listening=false;
      if(seq.length===6)after(400,()=>finish(5,true));
      else{seq.push(Math.floor(Math.random()*4));after(500,show)}
     }
    });
    pads.push(b);grid.append(b)
   }
   seq.push(Math.floor(Math.random()*4),Math.floor(Math.random()*4));show()
  }
  function dash(){
   const leaves=[];let hits=0,active=-1,end=performance.now()+20000,next=0;
   function move(){
    if(active>=0){leaves[active].className='';leaves[active].textContent='🍃'}
    active=(active+1+Math.floor(Math.random()*(active<0?9:8)))%9;
    leaves[active].textContent='✨';leaves[active].className='lit';
    next=performance.now()+Math.max(680,1540-hits*43)
   }
   for(let i=0;i<9;i++){
    const b=button('🍃',()=>{
     if(i!==active||performance.now()>=end)return;
     hits++;sfx.play('equip');move()
    });
    leaves.push(b);grid.append(b)
   }
   function pulse(){
    const now=performance.now();
    if(now>=end){finish(hits,hits>=10);return}
    if(now>=next)move();
    status.textContent=hits+' caught · '+Math.ceil((end-now)/1000)+'s left';
    after(80,pulse)
   }
   pulse()
  }
  actions.append(button('Start game',start));modal.showModal();actions.firstChild.focus()
 }
 menu();return play
}
