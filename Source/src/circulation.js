import * as T from 'three';
import {clamp,smooth} from './inhabit.js';
const PI=Math.PI,H=2.75,Z=1.28,R=.94,run=Z/4,rise=H/16;
export const levelName=(i,top)=>i===0?'G':i===top?'T':String(i).padStart(2,'0');
// Two opposing flights with a half landing. Progress is driven by footsteps.
// The foot support is stepped, while the pelvis interpolates over the nosings.
export function stairPoint(level,side=0){
 const n=Math.floor(level),f=level-n,r=R+side;
 let x,z,y=H*n,step=y,yaw;
 if(f<.1||f>=.9){
  const a=(f<.1?f:f-1)*PI*5;
  x=-Math.sin(a)*r;z=Z+Math.cos(a)*r;
  if(f>=.9)y+=H;
  step=y;yaw=PI/2-a
 }else if(f>.4&&f<.6){
  const a=(f-.4)*PI*5;
  x=-r*Math.cos(a);z=-Z-r*Math.sin(a);yaw=-a;
  y+=H*.5;step=y
 }else{
  const back=f>=.6,t=clamp((f-(back?.6:.1))/.3,0,1),i=t*8;
  x=back?r:-r;z=(back?1:-1)*Z*(2*t-1);yaw=back?PI:0;
  y+=back?H*.5:0;step=y+Math.ceil(i)*rise;y+=Math.min(8,i+.43)*rise
 }
 return {x,y,z,step,yaw}
}
function kit(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(74,1,.03,65),geo=new T.BoxGeometry(),groups=new Map(),resources=new Set([geo]);
 const light=new T.HemisphereLight('#fffbef','#c6b097',1.9);
 const sun=new T.DirectionalLight('#fff1d1',1.27);sun.position.set(-2,4,2);scene.add(light,sun);
 const fill=new T.PointLight('#ffe8c3',7.6,7);scene.add(fill);
 const tmp=new T.Object3D(),tone=new T.Color();
 const box=(x,y,z,w,h,d,c,k='wall',rx=0,ry=0)=>{
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push([x,y,z,w,h,d,c,rx,ry])
 };
 const panel=(x,y,z,w,h,angle=0,init='')=>{
  const cv=document.createElement('canvas');cv.width=384;cv.height=128;const ctx=cv.getContext('2d');
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);
  resources.add(map);resources.add(m.material);resources.add(m.geometry);
  let last;
  function label(txt){
   if(txt===last)return;last=txt;
   ctx.fillStyle='#142421';ctx.fillRect(0,0,384,128);ctx.fillStyle='#ffda93';ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold 74px system-ui';ctx.fillText(txt,192,63,352);map.needsUpdate=true
  }
  label(init);return label
 };
 function bake(){
  for(const [kind,items] of groups){
   const metal=kind==='metal',mat=kind==='lamp'?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial({metalness:metal?.56:.037,roughness:metal?.34:.72});
   const mesh=new T.InstancedMesh(geo,mat,items.length);scene.add(mesh);
   items.forEach(([x,y,z,w,h,d,c,rx,ry],i)=>{
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,0);tmp.scale.set(w,h,d);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,tone.set(c))
   });
   resources.add(mesh);resources.add(mat)
  }
  groups.clear()
 }
 function move(x,y,z,w,h,d,c,steel=false){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,metalness:steel?.57:.05,roughness:steel?.29:.82}));
  m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);resources.add(m.material);return m
 }
 function draw(renderer,eye,body,actor,time){
  actor.pose(scene,body,time);
  camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?88:72;
  camera.updateProjectionMatrix();camera.position.set(eye.x,eye.y,eye.z);camera.rotation.set(eye.pitch,eye.yaw,0,'YXZ');
  fill.position.set(body.x*.39,body.y+2.45,body.z*.41);renderer.render(scene,camera)
 }
 function dispose(){for(const m of resources)m.dispose();scene.clear()}
 return {box,move,panel,bake,draw,dispose}
}
export function stairwell(top){
 const k=kit(),{box,panel}=k,white='#e5e0d5',green='#738e83',rail='#414d4a';
 for(let n=0;n<=top;n++){
  const y=n*H,l=levelName(n,top);
  for(const side of [-1,1]){
   box(2.05*side,y+1.375,0,.16,H,6.45,white);
   box(1.96*side,y+.52,0,.029,1.04,6.36,green)
  }
  box(0,y+1.375,3.22,4.1,H,.16,'#d5cdbd');
  box(0,y+1.375,-3.22,4.1,H,.16,'#cac8ba');
  box(0,y-.086,2.2,4.1,.172,1.84,'#c9c0ac');
  box(0,y+1.15,3.09,1.43,2.3,.082,'#374c49');
  box(0,y+1.1,3.041,1.22,2.2,.037,'#718380');
  box(.43,y+1,2.99,.27,.046,.071,'#e1c987','metal');
  panel(0,y+1.67,2.998,.84,.285,PI,'FLOOR '+l);
  panel(-1.94,y+1.55,1.94,.94,.343,PI/2,'↑   '+l);
  panel(1.94,y+1.55,1.94,.94,.343,-PI/2,l+'   ↓');
  box(0,y+2.57,2.24,1.14,.051,.218,'#fff4cf','lamp');
  if(n===top){box(0,y+2.74,0,4.1,.14,6.45,white);continue}
  box(0,y+H*.5-.08,-2.2,4.1,.16,1.84,'#bdb6a7');
  box(0,y+H*.5+1.42,-3.116,2.83,1.65,.064,'#a9c4cc','lamp');
  for(let j=-3;j<=3;j++)box(j*.471,y+H*.5+1.42,-3.064,.036,1.69,.061,'#626b68');
  for(let j=0;j<3;j++)box(0,y+H*.5+.61+j*.81,-3.045,2.9,.051,.079,rail);
  for(const dir of [-1,1]){
   const mid=y+(dir>0?H*.5:0),x=dir*R;
   for(let j=0;j<8;j++){
    const height=mid+rise*(j+1),z=dir*(-Z+run*(j+.5));
    box(x,height-.111,z,1.76,.221,run,'#9d958a');
    box(x,height-.023,z,1.79,.046,run+.018,'#d0c8b9');
    box(x,height+.003,z-dir*.111,1.73,.007,.028,'#6c6963');
    if(j%2===0)box(dir*.124,height+.44,z,.04,.93,.041,rail,'metal')
   }
   for(const u of [.124,1.802])box(dir*u,mid+H*.25+.986,0,.069,.07,Math.hypot(2*Z,H*.5),rail,'metal',-dir*Math.atan2(H*.5,Z*2));
  }
 }
 k.bake();
 return {dispose:k.dispose,draw(renderer,trip,p,actor,time){
  const u=stairPoint(trip.level,trip.lane),yaw=u.yaw+(trip.down?PI:0)+trip.look;
  const back=1.29,x=clamp(u.x+Math.sin(yaw)*back,-1.83,1.83),z=clamp(u.z+Math.cos(yaw)*back,-2.95,2.95);
  const body={...u,first:p.first,moving:trip.moving,running:trip.running,facing:u.yaw+(trip.down?0:PI)};
  const eye=p.first?{x:u.x,y:u.y+1.59,z:u.z,yaw,pitch:trip.pitch-.16}:{x,y:u.y+(trip.down?2.04:1.91),z,yaw,pitch:trip.pitch-(trip.down?.51:.21)};
  k.draw(renderer,eye,body,actor,time)
 }}
}
export function cabin(top){
 const k=kit(),{box,panel,move}=k,steel='#abb4b4',frame='#394748',warm='#987759';
 box(0,-.077,.12,3.68,.154,4.12,'#988f82');
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)box(.51*i,.003,.12+.56*j,.501,.009,.551,(i+j)%2?'#c4b9a7':'#c8bfac');
 box(0,2.86,0,3.8,.13,4.3,'#c7c6c1');
 box(0,2.764,.18,1.96,.07,2.5,'#fff4df','lamp');
 const doors=[];
 for(const side of [-1,1]){
  const x=side*1.801;
  box(x,1.395,.12,.088,2.81,4.14,frame,'metal');
  for(let j=0;j<6;j++){
   box(x*.974,1.39,-1.52+j*.648,.066,2.66,.635,j%3?steel:'#8f9b9e','metal');
   box(x*.952,1.1,-1.52+j*.648,.022,.44,.637,warm)
  }
  box(x*.91,.978,.1,.084,.076,3.49,'#cecbc0','metal');
  box(x*.95,2.63,.08,.038,.048,3.91,'#fff3d1','lamp');
  box(1.36*side,1.397,-1.81,.92,2.804,.19,steel,'metal');
  box(.883*side,1.203,-1.741,.093,2.412,.171,frame);
  const leaf=move(side*.424,1.18,-1.88,.842,2.36,.098,'#aebabb',true);
  const stripe=move(side*.038,1.18,-1.824,.021,2.36,.02,'#414741');
  doors.push([leaf,stripe,side]);
  box(side*1.379,1.38,-1.688,.54,1.616,.071,frame,'metal');
  for(let i=0;i<5;i++)for(let j=-1;j<=1;j++)box(side*1.379+.138*j,.929+i*.217,-1.637,.092,.09,.031,'#c7c8bf','metal');
  box(1.87*side,1.35,-3.9,.18,2.72,4.12,'#e6dfd1');
 }
 box(0,1.379,2.19,3.62,2.77,.139,'#878f8b','metal');
 box(0,2.588,-1.81,1.84,.431,.188,frame,'metal');
 box(0,.018,-1.84,1.82,.034,.27,frame,'metal');
 box(0,-.071,-4,4.9,.14,4.16,'#b6b19f');box(0,1.404,-6,4.9,2.81,.2,'#d7cfbc');
 box(0,1.135,-5.839,1.31,2.27,.163,'#835639');
 box(0,2.74,-4,4.4,.12,4.4,'#d8d7cc');
 const display=panel(0,2.565,-1.694,1.34,.364),dest=panel(0,2.441,-5.726,1.14,.33);
 const sideDisplays=[-1,1].map(s=>panel(s*1.378,1.912,-1.623,.466,.231));
 const bars=Array.from({length:6},(_,i)=>move(1.379,1.49,-1.611,.33,.075,.01,'#faac50'));
 k.bake();
 return {dispose:k.dispose,draw(renderer,trip,p,actor,time){
  const {elapsed:t,duration:D,from,to}=trip;
  const enter=smooth(t/1.21),leave=smooth((t-D+1.21)/1.21);
  const offset=smooth((t-1.18)/.72)-smooth((t-D+1.94)/.72);
  const motion=smooth((t-1.98)/(D-3.96));
  const level=Math.round(from+(to-from)*motion),code=levelName(level,top),label=motion>0&&motion<1?(to>from?'↑  ':'↓  '):'';
  for(const [m,s,side] of doors){m.position.x=side*(.424+.92*(1-offset));s.position.x=side*(.038+.92*(1-offset))}
  display(label+code);dest('LEVEL '+code);sideDisplays.forEach(fn=>fn(code));
  bars.forEach((m,i)=>{m.visible=label!==''&&i===Math.floor((to>from?motion:1-motion)*24)%6});
  const z=-2.91+3.04*enter-3.57*leave,heading=PI*smooth((t-.88)/.47);
  const bob=.028*Math.sin(motion*PI*2);
  const body={x:-.38,y:0,z,first:p.first,facing:heading,moving:enter<1||leave>0};
  const yaw=trip.look+(p.first?heading-PI:0);
  const eye=p.first?{x:-.38,y:1.615+bob,z,yaw,pitch:trip.pitch}:{x:.13+Math.sin(yaw)*1.43,y:1.655+bob,z:Math.min(1.98,.49+Math.cos(yaw)*1.37),yaw,pitch:trip.pitch-.103};
  k.draw(renderer,eye,body,actor,time)
 }}
}
