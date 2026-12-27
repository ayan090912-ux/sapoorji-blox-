// Local-only discovery game. No GPS, real identity or history sent to the server.
const storageKey='nt.passport.2';
let visited;
try {
  const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
  visited=new Set(Array.isArray(saved)?saved:[]);
} catch { visited=new Set(); }
export const stamped=p=>visited.has(p.key);

export function passport(places, position, toast) {
  const stops=places.filter(p=>p.isCity), schools=stops.filter(p=>p.group==='campus');
  const count=list=>list.filter(stamped).length+' / '+list.length;
  function closest(list,radius=Infinity){
    const {x,z}=position;
    let choice=null;
    for(const p of list){
      if(stamped(p)||Math.abs(x-p.x)>radius||Math.abs(z-p.z)>radius)continue;
      const d=Math.hypot(x-p.x,z-p.z);
      if(d<radius){choice=p;radius=d}
    }
    return choice;
  }
  return {
    nearby:()=>closest(stops,4.6),
    collect(p){
      if(stamped(p)||Math.hypot(p.x-position.x,p.z-position.z)>4.6)return;
      visited.add(p.key);
      try {localStorage.setItem(storageKey,JSON.stringify([...visited]))}
      catch {toast('Stamp saved for this session only');return}
      toast(p.name+' · '+(p.group==='campus'?'Campus '+count(schools):'City '+count(stops)));
    },
    show(guideTo){
      document.getElementById('cityScore').textContent=count(stops);
      document.getElementById('schoolScore').textContent='Campuses: '+count(schools);
      const next=closest(schools)||closest(stops);
      const button=document.getElementById('cityNext');
      button.disabled=!next;
      button.textContent=next?'Route to '+next.name:'All stops collected';
      button.onclick=()=>{document.getElementById('gameList').close();guideTo(next)};
    }
  };
}
