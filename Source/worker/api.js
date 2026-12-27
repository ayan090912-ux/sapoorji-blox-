const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const validId=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const colors=['#3b7fca','#ed8269','#7a9b68','#bc8ced','#d4b15e','#3b434c'];
// Keep the legacy colour text column compatible with old clients. Only a validated
// hairstyle and palette index are stored, not the local gender selection.
function packLook({color,style,tone,item,sitting,ride}){
 const data=[colors.includes(color)?color:colors[0],[0,1,2].includes(style)?style:0,[0,1,2,3,4].includes(tone)?tone:1];
 if(item||sitting||ride)data.push(['chai','lime','singara','cake'].includes(item)?item:'',sitting===true?1:0,['car','bike','cycle'].includes(ride)?ride:'');
 return data.join(':');
}
function unpackLook(p){
 const [color,style='0',tone='1',item='',sitting='0',ride='']=p.color.split(':');
 return {...p,color,style:Number(style),tone:Number(tone),item,sitting:sitting==='1',ride};
}
const clamp=(v,min,max,def=0)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
export async function worldAPI(request,env){
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(!env.DB)return json({error:'Shared world not available'},503);
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Origin denied'},403);
 let b;try{const raw=await request.text();if(raw.length>(new URL(request.url).pathname==='/api/social'?30000:4000))return json({error:'Too large'},413);b=JSON.parse(raw)}catch{return json({error:'Invalid request'},400)}
 if(!b||!validId(b.id)||!validId(b.key))return json({error:'Invalid session'},400);
 const db=env.DB,now=Date.now(),path=new URL(request.url).pathname;
 const existing=await db.prepare('SELECT "key", last_message FROM players WHERE id=?').bind(b.id).first();
 if(existing&&existing.key!==b.key)return json({error:'Session denied'},403);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.key))),i=>i.toString(16).padStart(2,'0')).join('');
 const secret=await db.prepare('SELECT secret FROM profiles WHERE id=?').bind(b.id).first();
 if(secret&&secret.secret!==hash)return json({error:'Profile denied'},403);
 if(!secret&&path!=='/api/leave')await db.prepare('INSERT INTO profiles VALUES(?,?,?)').bind(b.id,hash,'Guest').run();
 if(path==='/api/social'){
 const q=(sql,...args)=>db.prepare(sql).bind(...args),op=b.op,me=b.id,to=b.to;
 if(op==='read'){
 const [links,events]=await db.batch([q('SELECT p.id,p.name,t.sender,t.accepted FROM ties t JOIN profiles p ON p.id=CASE WHEN t.a=? THEN t.b ELSE t.a END WHERE t.a=? OR t.b=?',me,me,me),q('SELECT id,src,kind,payload FROM signals WHERE dst=? AND stamp>? AND id>? ORDER BY id LIMIT 24',me,now-55000,Number(b.after)||0),q('DELETE FROM signals WHERE stamp<?',now-60000)]);
 return json({links:links.results,events:events.results})
 }
 if(!validId(to)||to===me)return json({},400)
 const [a,c]=[me,to].sort(),tie=await q('SELECT * FROM ties WHERE a=? AND b=?',a,c).first();
 if(op==='remove'){await db.batch([q('DELETE FROM ties WHERE a=? AND b=?',a,c),q('DELETE FROM signals WHERE (src=? AND dst=?) OR (src=? AND dst=?)',a,c,c,a)]);return json({ok:true})}
 if(op==='accept'&&tie?.sender===to){await q('UPDATE ties SET accepted=1 WHERE a=? AND b=?',a,c).run();return json({ok:true})}
 if(!await q('SELECT id FROM players WHERE id=? AND seen_at>?',to,now-18000).first())return json({error:'Player offline'},409)
 if(op==='request'){await q('INSERT OR IGNORE INTO ties(a,b,sender) VALUES(?,?,?)',a,c,me).run();return json({ok:true})}
 if(!tie?.accepted||!['ring','yes','bye','offer','answer','meet'].includes(op))return json({error:'Friends only'},403);
 if(!validId(b.call)||typeof b.data!=='string'||b.data.length>24000)return json({},400);
 if((await q('SELECT COUNT(*) n FROM signals WHERE src=? AND stamp>?',me,now-10000).first()).n>=15)return json({},429)
 await q('INSERT INTO signals(src,dst,kind,payload,stamp) VALUES(?,?,?,?,?)',me,to,op,JSON.stringify([b.call,b.data]),now).run();return json({ok:true})
 }
 if(path==='/api/leave'){await db.prepare('DELETE FROM players WHERE id=? AND "key"=?').bind(b.id,b.key).run();return json({ok:true})}
 const name=(typeof b.name==='string'?b.name.replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim().slice(0,18):'')||'Guest';
 if(!existing){const count=await db.prepare('SELECT count(*) AS n FROM players WHERE seen_at>?').bind(now-18000).first();if(count.n>=30)return json({error:'Prototype room is full'},429);}
 // Match the complete game bounds, not just the original residential district.
 const px=clamp(b.x,-8600,2200,710),pz=clamp(b.z,-6200,3400,552);
 await db.prepare('INSERT INTO players(id,"key",name,x,z,angle,color,walking,jump,wave,seen_at) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,x=excluded.x,z=excluded.z,angle=excluded.angle,color=excluded.color,walking=excluded.walking,jump=excluded.jump,wave=excluded.wave,seen_at=excluded.seen_at WHERE players."key"=excluded."key"').bind(b.id,b.key,name,px,pz,clamp(b.angle,-100,100,0),packLook(b),b.walking===true?1:0,clamp(b.jump,0,2.5),b.wave===true?1:0,now).run();
 await db.prepare("UPDATE profiles SET name=? WHERE id=? AND name<>?").bind(name,b.id,name).run();
 let messageAccepted=true;
 // Mark positional messages outside the allowed chat character set. These
 // are public at the marked location for 1 hour, never private messages.

 const tag=b.scope==='near'?'\u001e'+Math.round(px)+','+Math.round(pz)+'|':'';
 if(typeof b.message==='string'&&b.message.trim()){const msg=b.message.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,160);if(!msg||(existing?.last_message||0)>now-3500)messageAccepted=false;else await db.batch([db.prepare('INSERT INTO messages(player,name,body,created_at) VALUES(?,?,?,?)').bind(b.id,name,tag+msg,now),db.prepare('UPDATE players SET last_message=? WHERE id=? AND "key"=?').bind(now,b.id,b.key)]);}
 const results=await db.batch([
  db.prepare('DELETE FROM players WHERE seen_at<?').bind(now-18000),
  db.prepare('DELETE FROM messages WHERE created_at<?').bind(now-3600000),
  db.prepare('SELECT id,name,x,z,angle,color,walking,jump,wave FROM players WHERE seen_at>? ORDER BY seen_at DESC LIMIT 30').bind(now-18000),
  db.prepare('SELECT id,player,name,body FROM messages WHERE created_at>? ORDER BY id DESC LIMIT 50').bind(now-3600000)
 ]);
 const messages=[];
 for(const m of results[3].results.reverse()){
  if(!m.body.startsWith('\u001e')){messages.push(m);continue}
  const at=m.body.indexOf('|'),[x,z]=m.body.slice(1,at).split(',').map(Number);
  if((px-x)**2+(pz-z)**2<=30**2)messages.push({...m,scope:'near',body:m.body.slice(at+1)})
 }
 return json({players:results[2].results.map(unpackLook),messages,messageAccepted});
}
