import {landmarks} from './layout.js'
export function social(id,key,remotes,online,go,toast){
 const $=i=>document.getElementById(i),roster=$('roster'),meeting=$('meeting'),call=$('call'),audio=$('voice');
 for(const l of landmarks)meeting.add(new Option(l.name,l.id));
 let links=[],last='',after=0,session=null,busy=false;
 const name=uid=>(remotes.get(uid)?.name||links.find(l=>l.id===uid)?.name||'Player')+' #'+uid.slice(0,5)
 async function api(op,to,call,data=''){
 const res=await fetch('/api/social',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,key,op,to,call,data,after})});
 if(!res.ok)throw Error('Unavailable');return res.json()}
 function button(el,text,fn){let b=document.createElement('button');b.textContent=text;b.onclick=async()=>{b.disabled=true;try{await fn()}catch{toast('Could not connect. Check permissions or retry.')}finally{b.disabled=false}};el.append(b)}
 function status(s,...actions){call.hidden=false;$('caller').textContent=s;let row=$('callActions');row.replaceChildren();for(let [t,f] of actions)button(row,t,f)}
 function end(notify=true,msg='Call ended'){
 const s=session;session=null;call.hidden=true;audio.srcObject=null;if(!s)return;
 if(notify)api('bye',s.peer,s.cid).catch(()=>{});s.stream?.getTracks().forEach(t=>t.stop());s.pc?.close();clearTimeout(s.timer);toast(msg)
 }
 function start(peer,cid,incoming){
 const s=session={peer,cid,incoming,stage:'ring',timer:setTimeout(()=>end(true,'No connection'),45000)};
 if(incoming)status(name(peer)+' wants a voice call',['Accept',()=>setup(s,false)],['Decline',()=>end()]);
 else{status('Calling '+name(peer),['Cancel',()=>end()]);api('ring',peer,cid).catch(()=>end(false,'Friend unavailable'))}
 }
 async function sendSDP(s,offer){
 const pc=s.pc;await pc.setLocalDescription(offer?await pc.createOffer():await pc.createAnswer());
 if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')resolve()};setTimeout(resolve,4500)});
 if(s===session)await api(offer?'offer':'answer',s.peer,s.cid,pc.localDescription.sdp)
 }
 async function setup(s,caller){
 try{s.stage='setup';status('Connecting to '+name(s.peer),['End',()=>end()]);
 let media=await navigator.mediaDevices.getUserMedia({audio:true,video:false});if(session!==s){media.getTracks().forEach(t=>t.stop());return}
 s.stream=media;const pc=s.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 media.getTracks().forEach(t=>pc.addTrack(t,media));
 pc.ontrack=e=>{if(session!==s)return;audio.srcObject=e.streams[0];audio.play().catch(()=>{})};
 pc.onconnectionstatechange=()=>{if(s!==session)return;if(pc.connectionState==='failed')end(true,'Could not connect over this network');if(pc.connectionState==='connected'){
 clearTimeout(s.timer);s.stage='active';
 function controls(){const track=media.getAudioTracks()[0];status('Voice · '+name(s.peer),[track.enabled?'Mute':'Unmute',()=>{track.enabled=!track.enabled;controls()}],['Play audio',()=>audio.play()],['End',()=>end()])}controls()}};
 if(caller)await sendSDP(s,true);else await api('yes',s.peer,s.cid)
 }catch{if(s===session)end(true,'Voice unavailable. Check microphone permission.')}}
 async function event(e){
 const [cid,data]=JSON.parse(e.payload),p=e.src;if(!links.some(l=>l.id===p&&l.accepted))return;
 if(e.kind==='meet'&&!session){const l=landmarks[Number(data)];if(!l)return;status(name(p)+' invited you to '+l.name,['Join',()=>{go(l);call.hidden=true;$('people').hidden=true}],['Decline',()=>call.hidden=true]);return}
 if(e.kind==='ring'){if(!remotes.has(p))return;if(!session)start(p,cid,true);else await api('bye',p,cid);return}
 const s=session;if(!s||s.peer!==p||s.cid!==cid)return;
 if(e.kind==='bye')return end(false);
 if(e.kind==='yes'&&!s.incoming&&s.stage==='ring')return setup(s,true);
 if(!s.pc||s.stage!=='setup')return;
 if(e.kind==='offer'&&s.incoming){await s.pc.setRemoteDescription({type:'offer',sdp:data});await sendSDP(s,false)}
 if(e.kind==='answer'&&!s.incoming)await s.pc.setRemoteDescription({type:'answer',sdp:data})
 }
 function render(){
 const ids=[...new Set([...remotes.keys(),...links.map(t=>t.id)])].filter(p=>remotes.has(p)||links.find(t=>t.id===p)?.accepted||!online()||links.some(t=>t.id===p));
 let marker=JSON.stringify([ids.map(p=>[name(p),remotes.has(p)]),links,online()]);if(last===marker)return;last=marker;roster.replaceChildren();
 $('friendsBtn').textContent='Friends'+(links.some(t=>!t.accepted&&t.sender!==id)?' •':'');
 if(!ids.length)roster.textContent=online()?'No other online players right now.':'';
 for(const uid of ids){let row=document.createElement('div');row.className='person';let b=document.createElement('b');row.append(b);roster.append(row);let link=links.find(t=>t.id===uid),active=remotes.has(uid);
 b.textContent=name(uid)+(active?' · Online':' · Offline');
 const action=(label,op)=>button(row,label,async()=>{await api(op,uid);if(op==='remove'&&session?.peer===uid)end();await poll()});
 if(!link)action('Add friend','request');
 else if(!link.accepted){if(link.sender===id)action('Cancel request','remove');else{action('Accept','accept');action('Decline','remove')}}
 else{if(active){button(row,'Voice call',()=>{if(session)return toast('Finish your call first');start(uid,crypto.randomUUID(),false)});button(row,'Meet up',async()=>{const l=landmarks[Number(meeting.value)];await api('meet',uid,crypto.randomUUID(),meeting.value);go(l);$('people').hidden=true;toast('Invitation sent · '+l.name)})}action('Remove','remove')}
 }}
 async function poll(){render();if(!online()||busy||(document.hidden&&!session))return;busy=true;try{let res=await api('read');links=res.links;if(session&&!links.some(t=>t.accepted&&t.id===session.peer))end(false);render();for(let e of res.events){after=e.id;try{sessionStorage.setItem('seen:'+id,after)}catch{}await event(e)}}catch{if(!$('people').hidden)$('profile').textContent='Friends service unavailable · retrying'}finally{busy=false}}
 try{after=Number(sessionStorage.getItem('seen:'+id))||0}catch{}
 $('friendsBtn').onclick=()=>{$('people').hidden=false;$('profile').textContent='Your game ID · #'+id.slice(0,5);poll()};$('peopleX').onclick=()=>$('people').hidden=true;
 setInterval(poll,1450);window.addEventListener('pagehide',()=>end());poll()
}
