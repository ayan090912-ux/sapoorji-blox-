import {places06} from './boulevard.js';
import {campuses} from './campusWalk.js';
import {studies} from './architecture.js';
import {presets,skinTones,styles,bodyStyles,outfitStyles,bagStyles,hairColors,pantColors,shoeColors,eyewearStyles,moods} from './avatar.js';
import {outfitColors} from './layout.js';
const $=id=>document.getElementById(id);
export const clean=value=>value.replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim().slice(0,18);
const names=['Cobalt','Coral','Sage','Lilac','Amber','Slate'];
const tones=['Light','Warm','Medium','Deep','Dark'];
const hairNames=['Espresso','Black','Chestnut','Auburn','Blonde','Silver'];
const pantNames=['Navy','Charcoal','Olive','Khaki','Denim'];
const shoeNames=['White','Obsidian','Crimson','Gold','Mint'];
const sampleNames=['Aarav','Maya','Kabir','Diya','Rohan','Tara','Neel','Ananya','Zara','Vihaan','Riya','Ishaan','Meera','Arjun','Sana'];
const quickSpawns=[
 ...places06.filter(m=>['mishti','mallB','tower1','ohio','karigari','rosedale'].includes(m.key)).map(({name,label,sub})=>({match:name,label,sub})),
 ...campuses.map(({name,label,sub})=>({match:name,label,sub})),
 ...Object.values(studies).map(({title,label,sub})=>({match:title,label,sub})),
 {label:'Spriha walk',sub:'Shukhobrishti',match:'Spriha walk'},
 {label:'Pond garden',sub:'Shukhobrishti',match:'Pond garden'},
 {label:'Biswa Bangla Gate',sub:'Kolkata Gate',match:'Biswa Bangla Gate'},
 {label:'New Town Bus Stand',sub:'Narkelbagan Hub',match:'New Town Bus Stand (Narkelbagan)'},
 {label:'Eco Park',sub:'New Town Lake',match:'Eco Park'},
 {label:"St. Xavier’s",sub:'Academic block',match:"St. Xavier's University"},
 {label:'Amity University',sub:'New Town' ,match:'Amity University Kolkata'},
 {label:'Axis Mall',sub:'Action Area I',match:'Axis Mall'},
 {label:'New Town School',sub:'Campus trail',match:'The New Town School'},
 {label:'DPS New Town',sub:'Campus trail',match:'Delhi Public School, New Town'},
 {label:'Uniworld City',sub:'Residential',match:'Uniworld City'},
 {label:'Webel IT Park',sub:'Offices',match:'Webel IT Park'},
 {label:'City Centre 2',sub:'Action Area II',match:'City Centre 2'}
];

export function readProfile(){
 let p={gender:'',pet:0,style:0,tone:1,name:'',color:outfitColors[0],hairColor:0,pantColor:0,shoeColor:0,eyewear:0,mood:0,body:0,outfit:0,bag:0};
 try{
  const saved=JSON.parse(localStorage.getItem('nhood.look')||'{}');
  p.name=clean(localStorage.getItem('nhood.nickname')||'');
  if(p.name==='Guest'&&!saved.gender)p.name='';
  const col=localStorage.getItem('nhood.outfit');
  if(outfitColors.includes(col))p.color=col;
  if(Object.hasOwn(presets,saved.gender))p.gender=saved.gender;
  if([0,1,2].includes(saved.pet))p.pet=saved.pet;
  if(styles[saved.style]!==undefined)p.style=saved.style;
  if(skinTones[saved.tone])p.tone=saved.tone;
  if(hairColors[saved.hairColor])p.hairColor=saved.hairColor;
  if(pantColors[saved.pantColor])p.pantColor=saved.pantColor;
  if(shoeColors[saved.shoeColor])p.shoeColor=saved.shoeColor;
  if(eyewearStyles[saved.eyewear]!==undefined)p.eyewear=saved.eyewear;
  if(moods[saved.mood]!==undefined)p.mood=saved.mood;
  if(bodyStyles[saved.body]!==undefined)p.body=saved.body;
  if(outfitStyles[saved.outfit]!==undefined)p.outfit=saved.outfit;
  if(bagStyles[saved.bag]!==undefined)p.bag=saved.bag;
 }catch{}
 return p;
}
function save(p){
 try{
  localStorage.setItem('nhood.nickname',p.name);
  localStorage.setItem('nhood.outfit',p.color);
  localStorage.setItem('nhood.look',JSON.stringify({
   gender:p.gender,pet:p.pet,style:p.style,tone:p.tone,
   hairColor:p.hairColor,pantColor:p.pantColor,shoeColor:p.shoeColor,
   eyewear:p.eyewear,mood:p.mood,body:p.body,outfit:p.outfit,bag:p.bag
  }));
 }catch{}
}
function palette(id,label,colors,labels,onPick){
 const el=$(id);
 if(!el)return ()=>{};
 el.replaceChildren();
 const buttons=colors.map((c,i)=>{
  const button=document.createElement('button');button.type='button';button.title=labels[i];
  button.style.setProperty('--paint',c);button.setAttribute('aria-label',label+' · '+labels[i]);
  button.onclick=()=>onPick(i);el.append(button);return button;
 });
 return index=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index?'true':'false'));
}
export function profileExtras(p){
 return {gender:p.gender,
  hairColor:hairColors[p.hairColor??0],
  pantColor:pantColors[p.pantColor??0],
  shoeColor:shoeColors[p.shoeColor??0],
  eyewear:p.eyewear??0,
  mood:p.mood??0,
  body:p.body??0,
  outfit:p.outfit??0,
  bag:p.bag??1
 };
}
export function profileForm(p,avatar,enter,apply,onChange){
 const form=$('welcome');
 $('nickname').value=p.name;
 if(!p.gender)p.gender='male';
 form.elements.gender.value=p.gender;
 let edit={...p};
 // Save complete choices, including shuffled looks, as a single undo step.
 const undo=$('undoLook'),history=[];
 let previous={...p};
 const ping=()=>{
  if(JSON.stringify(previous)!==JSON.stringify(p)){
   history.push(previous);if(history.length>32)history.shift();
   previous={...p};undo.disabled=false;
  }
  onChange?.(p);
 };
 undo.onclick=()=>{
  if(!history.length)return;
  Object.assign(p,history.pop());previous={...p};undo.disabled=!history.length;
  form.elements.gender.value=p.gender;show();onChange?.(p);
 };
 const looks=[
  ['Harbour',0,0,0,0,0,0,1],['Monsoon',1,2,3,0,2,3,0],
  ['Courier',2,1,4,2,1,0,2],['After hours',7,5,2,0,4,1,1],
  ['Courtside',5,4,4,0,1,2,2],['Orchid',3,3,0,3,4,0,0]
 ];
 const starters=looks.map(([label,style,c,outfit,bag,pantColor,shoeColor,body])=>{
  const btn=document.createElement('button');btn.type='button';
  const look={style,color:outfitColors[c],outfit,bag,pantColor,shoeColor,body,eyewear:0};
  const icon=document.createElement('i');
  for(const shade of [look.color,pantColors[pantColor],shoeColors[shoeColor]]){
   const dot=document.createElement('i');dot.style.background=shade;icon.append(dot);
  }
  btn.append(icon,label);btn.onclick=()=>{Object.assign(p,look);show();ping()};
  $('starterLooks').append(btn);
  return ()=>btn.setAttribute('aria-pressed',String(Object.keys(look).every(k=>look[k]===p[k])));
 });
 const pets=[...form.querySelectorAll('[data-pet]')];
 pets.forEach(b=>b.onclick=()=>{p.pet=Number(b.dataset.pet);show();ping()});

 const skin=palette('skin','Skin tone',skinTones,tones,i=>{p.tone=i;show();ping()});
 const colors=palette('shirts','Top colour',outfitColors,names,i=>{p.color=outfitColors[i];show();ping()});
 const hairs=palette('hairPalette','Hair color',hairColors,hairNames,i=>{p.hairColor=i;show();ping()});
 const pants=palette('pantsPalette','Trousers',pantColors,pantNames,i=>{p.pantColor=i;show();ping()});
 const shoes=palette('shoesPalette','Sneakers',shoeColors,shoeNames,i=>{p.shoeColor=i;show();ping()});
 const editSkin=palette('editSkin','Skin tone',skinTones,tones,i=>{edit.tone=i;editSkin(i)});
 const editColors=palette('outfits','Outfit',outfitColors,names,i=>{edit.color=outfitColors[i];editColors(i)});

 const hairCards=[...document.querySelectorAll('#hairCards [data-style]')];
 const eyeCards=[...document.querySelectorAll('#eyewearCards [data-eye]')];
 const moodCards=[...document.querySelectorAll('#moodCards [data-mood]')];
 const bodyCards=[...document.querySelectorAll('#bodyCards [data-body]')];
 const outfitCards=[...document.querySelectorAll('#outfitCards [data-outfit]')];
 const bagCards=[...document.querySelectorAll('#bagCards [data-bag]')];

 const syncName=()=>{
  const v=clean($('nickname').value);
  if($('nameCount'))$('nameCount').textContent=$('nickname').value.length+'/18';
  if($('stageNameText'))$('stageNameText').textContent=v||'Explorer';
 };

 function show(){
  starters.forEach(sync=>sync());
  pets.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===p.pet)));
  $('petName').textContent=['Solo','Bruno','Milo'][p.pet];
  const outfitIndex=Math.max(0,outfitColors.indexOf(p.color));
  avatar.dress(p.color,p.style,skinTones[p.tone],profileExtras(p));
  $('hair').value=p.style;
  skin(p.tone);colors(outfitIndex);hairs(p.hairColor);pants(p.pantColor);shoes(p.shoeColor);
  hairCards.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.style)===p.style)));
  eyeCards.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.eye)===p.eyewear)));
  moodCards.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.mood)===p.mood)));
  bodyCards.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.body)===p.body)));
  outfitCards.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.outfit)===p.outfit)));
  bagCards.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.bag)===p.bag)));
  if($('bodyVal'))$('bodyVal').textContent=bodyStyles[p.body]||'Classic';
  if($('outfitStyleVal'))$('outfitStyleVal').textContent=outfitStyles[p.outfit]||'Field jacket';
  if($('bagVal'))$('bagVal').textContent=bagStyles[p.bag]||'School Bag';
  if($('hairVal'))$('hairVal').textContent=styles[p.style]||'Short';
  if($('hairColorVal'))$('hairColorVal').textContent=hairNames[p.hairColor]||'Espresso';
  if($('toneVal'))$('toneVal').textContent=tones[p.tone]||'Warm';
  if($('eyewearVal'))$('eyewearVal').textContent=eyewearStyles[p.eyewear]||'None';
  if($('moodVal'))$('moodVal').textContent=moods[p.mood]||'Smile';
  if($('outfitVal'))$('outfitVal').textContent=names[outfitIndex]||'Cobalt';
  if($('pantVal'))$('pantVal').textContent=pantNames[p.pantColor]||'Navy';
  if($('shoeVal'))$('shoeVal').textContent=shoeNames[p.shoeColor]||'White';
  syncName();
 }
 show();

 hairCards.forEach(btn=>{btn.onclick=()=>{p.style=Number(btn.dataset.style);show();ping()}});
 eyeCards.forEach(btn=>{btn.onclick=()=>{p.eyewear=Number(btn.dataset.eye);show();ping()}});
 moodCards.forEach(btn=>{btn.onclick=()=>{p.mood=Number(btn.dataset.mood);show();ping()}});
 bodyCards.forEach(btn=>{btn.onclick=()=>{p.body=Number(btn.dataset.body);show();ping()}});
 outfitCards.forEach(btn=>{btn.onclick=()=>{p.outfit=Number(btn.dataset.outfit);show();ping()}});
 bagCards.forEach(btn=>{btn.onclick=()=>{p.bag=Number(btn.dataset.bag);show();ping()}});

 // Segmented Tabs
 const tabs=[...form.querySelectorAll('.c-tab')];
 const panes=[...form.querySelectorAll('.creator-pane')];
 tabs.forEach(tab=>{
  tab.onclick=()=>{
   const target=tab.dataset.ctab;form.scrollTop=0;
   tabs.forEach(t=>{const on=t===tab;t.classList.toggle('active',on);t.setAttribute('aria-selected',String(on))});
   panes.forEach(pane=>{pane.hidden=pane.dataset.cpane!==target});
  };
 });

 // Spawn quick-pick cards synced with #start select
 const spawnBox=$('spawnCards');
 const startSel=$('start');
 function syncSpawnCards(){
  if(!spawnBox||!startSel)return;
  const current=startSel.selectedOptions[0]?.textContent||'';
  spawnBox.querySelectorAll('.spawn-card').forEach(btn=>{
   btn.setAttribute('aria-pressed',String(btn.dataset.match===current));
  });
 }
 if(spawnBox&&startSel){
  queueMicrotask(()=>{
   spawnBox.replaceChildren();
   const opts=[...startSel.options];
   for(const item of quickSpawns){
    const opt=opts.find(o=>o.textContent===item.match);
    if(!opt)continue;
    const btn=document.createElement('button');
    btn.type='button';btn.className='spawn-card';btn.dataset.match=item.match;
    btn.innerHTML='<b>'+item.label+'</b><small>'+item.sub+'</small>';
    btn.onclick=()=>{startSel.value=opt.value;syncSpawnCards()};
    spawnBox.append(btn);
   }
   syncSpawnCards();
  });
  startSel.addEventListener('change',syncSpawnCards);
 }

 const pickName=()=>{
  const cur=clean($('nickname').value).toLowerCase();
  const pool=sampleNames.filter(n=>n.toLowerCase()!==cur);
  return pool[Math.floor(Math.random()*pool.length)]||'Aarav';
 };
 if($('randomName'))$('randomName').onclick=()=>{
  $('nickname').value=pickName();$('nickname').setCustomValidity('');syncName();ping();
 };
 if($('randomizeLook'))$('randomizeLook').onclick=()=>{
  p.body=Math.floor(Math.random()*bodyStyles.length);p.outfit=Math.floor(Math.random()*outfitStyles.length);p.bag=Math.floor(Math.random()*bagStyles.length);
  const gKeys=Object.keys(presets);
  p.gender=gKeys[Math.floor(Math.random()*gKeys.length)];
  form.elements.gender.value=p.gender;
  p.style=Math.floor(Math.random()*styles.length);
  p.hairColor=Math.floor(Math.random()*hairColors.length);
  p.tone=Math.floor(Math.random()*skinTones.length);
  p.eyewear=Math.floor(Math.random()*eyewearStyles.length);
  p.mood=Math.floor(Math.random()*moods.length);
  p.color=outfitColors[Math.floor(Math.random()*outfitColors.length)];
  p.pantColor=Math.floor(Math.random()*pantColors.length);
  p.shoeColor=Math.floor(Math.random()*shoeColors.length);
  if(!clean($('nickname').value))$('nickname').value=pickName();
  show();ping();
 };

 form.onchange=e=>{
  if(e.target.name==='gender'){p.gender=e.target.value;show();ping()}
 };
 $('hair').onchange=()=>{p.style=Number($('hair').value);show();ping()};
 function validate(input){
  const n=clean(input.value);input.setCustomValidity(n&&/[\p{L}\p{N}]/u.test(n)?'':'Enter a display name with at least one letter or number.');
  if(!input.reportValidity())return '';
  input.value=n;return n;
 }
 $('nickname').oninput=e=>{e.target.setCustomValidity('');syncName()};
 $('editName').oninput=e=>e.target.setCustomValidity('');
 $('nickname').addEventListener('invalid',()=>tabs[0].click());
 form.onsubmit=e=>{
  e.preventDefault();const name=validate($('nickname'));
  if(!name)return;
  if(!form.elements.gender.value)return;
  p.name=name;p.gender=form.elements.gender.value;save(p);document.activeElement?.blur();enter();
 };
 $('settings').onclick=()=>{
   $('settingsPanel').classList.toggle('hidden');edit={...p};$('editName').value=edit.name;
   $('editGender').value=edit.gender;$('editHair').value=edit.style;
   editSkin(edit.tone);editColors(outfitColors.indexOf(edit.color));
 };
 $('settingsClose').onclick=()=>$('settingsPanel').classList.add('hidden');
 $('editGender').onchange=e=>{$('editHair').value=presets[e.target.value]};
 $('saveSettings').onclick=()=>{
   const name=validate($('editName'));if(!name)return;
   Object.assign(p,edit,{name,style:Number($('editHair').value),gender:$('editGender').value});
   show();save(p);apply();
 };
}
