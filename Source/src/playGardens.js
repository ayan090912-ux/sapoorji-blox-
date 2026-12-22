import * as T from 'three';
import {venues} from './layout.js';

// Each garden has an open north–south aisle. The pin is in front of the sign.
export function playGardens(scene,{box,cyl,part,ball,block,bench,tree,install,points,software}){
 for(const v of venues){
  const {x,z,slug,paint}=v,rose=slug==='pairs',lotus=slug==='echo',sun=slug==='sun';
  const cream='#f6dcab',gold='#d59d54',post='#4d3631',green='#40774d';
  const palette=sun?['#ff9b23','#ffd448','#f17632']:rose?['#e94f64','#ff879b','#ffd7b7']:lotus?['#f0a8d9','#fff5f2','#f9b66d']:['#b497ed','#ffce53','#fff0ac'];
  const B=(u,y,t,w,h,d,c,a)=>box(x+u,y,z+t,w,h,d,c,a);
  const C=(u,y,t,w,h,d,c)=>cyl(x+u,y,z+t,w,h,d,c);
  const F=(u,y,t,w,h,d,c)=>ball(x+u,y,z+t,w,h,d,c);
  points.push({...v,type:'game'});
  C(0,.011,-4,23,.06,22,'#80a35c');
  C(0,.047,-4,18.7,.046,18.7,'#cfa06f');
  C(0,.074,-4,17.9,.03,17.9,'#eed3a7');
  C(0,.093,-4,13.8,.02,13.8,'#92b267');
  B(0,.087,-3,4.7,.05,15.6,'#ddbb91');
  for(let i=-9;i<5;i++){
   B(0,.116,i,4.61,.012,.952,i%2?'#f5ddb7':'#ead0a8');
   B(i%2?1:-1,.124,i,.04,.012,.96,'#c19c74')
  }
  // Timber arch, painted enamel nameplate and hanging bulbs.
  for(const s of [-1,1]){
   for(const t of [-5,-2.4]){
    B(2.65*s,2.05,t,.25,4,.25,post);
    B(2.65*s,.45,t,.52,.78,.52,cream);
    B(2.65*s,.89,t,.37,.14,.37,gold);
    block(x+s*2.65,z+t,.51,.51)
   }
   B(2.65*s,4,-3.7,.32,.29,4.65,post);
   for(let i=0;i<9;i++){
    F(s*(2.65+.16*Math.sin(i)),1+i*.38,-2.38,.68,.7,.64,i%2?green:'#67914e');
    F(s*(2.71+.17*Math.cos(i)),1.25+i*.38,-2.04,.34,.29,.32,palette[i%3]);
   }
  }
  for(let i=-3;i<=3;i++){
   B(0,4.18,-3.65+i*.59,6.9,.17,.24,post);
   if(i%2===0)B(0,4.28,-3.65+i*.59,7.12,.08,.25,gold)
  }
  B(0,3.46,-2.17,4.95,1.17,.2,paint);
  for(const k of [-1,1])B(0,3.46+k*.57,-2.17,5.07,.05,.22,gold);
  if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=768;cv.height=176;
   const ctx=cv.getContext('2d');ctx.fillStyle=paint;ctx.fillRect(0,0,768,176);
   ctx.textAlign='center';ctx.fillStyle=cream;ctx.font='700 31px system-ui';
   ctx.fillText(v.garden.toUpperCase().split('').join(' '),384,50);
   ctx.fillStyle='white';ctx.font='900 84px system-ui';ctx.fillText(v.name,384,140);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   const mat=new T.MeshBasicMaterial({map,toneMapped:false});
   const geo=new T.PlaneGeometry(4.93,1.11);
   for(const k of [-1,1]){
    const sign=new T.Mesh(geo,mat);
    sign.position.set(x,3.46,z+(k===1?-2.06:-2.28));sign.rotation.y=k===1?0:Math.PI;
    scene.add(sign)
   }
  }
  for(const side of [-1,1]){
   const u=side*4.79;
   tree(x+side*9.4,z-8,1.48,rose);tree(x+side*9.3,z+.88,1.37,true);
   tree(x+side*5.2,z-12.7,1.76,lotus);
   install(x+side*3.9,z+2);install(x+side*4.3,z-10);
   bench(x+side*6.2,z+1.55,-side*2.3);
   points.push({x:x+side*6.2,z:z+1.55,angle:-side*2.3,type:'bench',name:v.garden+' bench',description:'Rest by the flowers.'});
   // Two sunken lily pools, radial rose beds or lantern planters.
   C(u,.24,-4.5,4.38,.34,4.38,'#b7724f');
   C(u,.435,-4.5,4.56,.14,4.56,cream);
   C(u,.511,-4.5,4.12,.04,4.12,lotus?'#359f9f':'#554533');
   block(x+u,z-4.5,3.32,3.32);
   if(sun){
    C(u,1.67,-4.5,.22,2.96,.22,post);
    part('cyl',x+u,2.95,z-4.5,1.42,.22,1.42,gold,0,Math.PI/2);
    for(let j=0;j<16;j++){
     const a=j*Math.PI/8;
     part('box',x+u+Math.sin(a)*.97,2.95+Math.cos(a)*.97,z-4.5,.18,.67,.12,palette[j%3],0,0,-a)
    }
    for(const k of [-1,1])part('cyl',x+u,2.95,z-4.5+k*.14,1.19,.08,1.19,'#ffe5a2',0,Math.PI/2);
   }
   if(lotus){
    for(let i=0;i<3;i++){
     const r=1.3-i*.4;
     C(u,.77+i*.46,-4.5,.29,.49,.29,'#85644b');
     C(u,1+i*.46,-4.5,r,.16,r,cream);
     C(u,1.1+i*.46,-4.5,r*.91,.06,r*.91,'#7acbd3');
    }
    for(let j=0;j<6;j++)for(let i=0;i<10;i++){
     const r=.24+.092*i,a=j*Math.PI/3;
     F(u+Math.cos(a)*r,2.05+.16*i-.034*i*i,-4.5+Math.sin(a)*r,.08,.15,.08,'#bcf1ee')
    }
   }
   for(let i=0;i<30;i++){
    const a=2.4*i,r=.33*Math.sqrt(i+1),X=u+r*Math.cos(a),Z=-4.5+r*Math.sin(a);
    if(lotus&&i<10)continue;
    const y=lotus?.56:.77+(rose?.74:.27)*(1-r/2);
    F(X,y,Z,lotus?.56:.97,lotus?.053:.82,lotus?.53:.94,i%2?'#4d8146':'#346c49');
    if(lotus&&i%3)continue;
    const t=y+(lotus?.065:.38);
    for(let j=0;j<5;j++)F(X+.114*Math.sin(j*1.257),t,Z+.114*Math.cos(j*1.257),.21,.18,.21,palette[i%3]);
    F(X,t+.05,Z,.14,.16,.14,'#ffc94d');
   }
   for(let i=0;i<22;i++){
    const a=(i-10.5)*.117,X=side*10.21*Math.cos(a),Z=-4+10.21*Math.sin(a);
    F(X,.56,Z,1.68,1.15,1.61,i%2?green:'#618748');
    F(X,.99,Z,.59,.43,.56,palette[i%3])
   }
   for(let i=0;i<11;i++){
    const t=i/10,X=side*(2.66+6.72*t),Z=-2.4+3.25*t,Y=3.96-3.4*t*(1-t);
    B(X,Y,Z,.088,.56,.088,post);
    F(X,Y-.31,Z,.3,.38,.3,'#ffe5a2');
    if(i<10)part('box',x+X+side*.336,Y+.24,z+Z+.16,.84,.043,.043,post,-side*.45,0,side*(t-.45)*.93);
    if(slug==='dash'&&i%2){
     C(X,Y-1,Z,.06,1.14,.06,gold);
     C(X,Y-1.53,Z,.57,.81,.57,i%3?'#ffe5a2':'#ff9265');
     for(const k of [-1,1])C(X,Y-1.53+k*.42,Z,.58,.09,.58,paint)
    }
   }
  }
 }
}
