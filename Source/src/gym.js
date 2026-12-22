// Shared fictional gym accessed from a game lobby. Not tied to an actual address.
export function gymPlan(b){
 const parts=[],solids=[],targets=[],doors=[],w=11,d=8;
 function box(x,y,z,W,H,D,c,m='paint',solid=false,rotate=0){
  parts.push({x,y,z,w:W,h:H,d:D,c,m,rotate});if(solid)solids.push({x,z,w:W,d:D})
 }
 const steel='#929c99',ink='#283335',oak='#a36c45',blue='#305957';
 box(0,-.08,0,w,.16,d,'#49494a','tile');box(0,2.98,0,w,.2,d,'#ddd8cd');
 for(const k of [-1,1]){
  box(k*5.5,1.46,0,.15,2.92,d,'#b0b5a8','wall');box(0,1.46,k*4,w,2.92,.15,k>0?'#c7bba8':blue,'wall');
  for(let j=-1;j<=1;j++){
   box(5.4*k,1.64,j*2.46,.08,1.63,2.29,'#aac2c4','glass');
   box(5.32*k,.808,j*2.46,.19,.075,2.36,ink);
   box(j*3.6,2.847,k*1.82,2.5,.045,.18,'#fff4d7','light')
  }
 }
 box(0,1.14,3.868,1.4,2.28,.146,oak,'wood');
 doors.push({x:0,z:3.787,y:1.72,angle:Math.PI,label:'LOBBY'});
 targets.push({kind:'lobby',name:'Lobby',x:0,z:2.8,yaw:Math.PI});
 doors.push({x:0,z:-3.888,y:2.4,angle:0,label:'FITNESS'});
 for(const x of [-3.24,-1.32]){
  const z=-1.9;
  box(x,.132,z,1.17,.262,2.4,ink,'soft');box(x,.275,z,.96,.043,2.18,'#394443');
  for(const k of [-1,1]){
   box(x+.55*k,.908,z-.83,.082,1.46,.092,steel,'metal');
   box(x+.55*k,1.16,z-.456,.088,.082,.89,ink);
   box(x+.52*k,.266,z,.068,.045,2.31,'#b7b1a4')
  }
  box(x,1.45,z-.77,1.21,.499,.144,ink,'soft');box(x,1.481,z-.688,.791,.263,.029,'#172823');
  for(let j=0;j<5;j++)box(x-.3+.15*j,1.474,z-.666,.092,.052,.014,'#99e4ad','light');
  box(x,1.286,z-.673,.122,.076,.051,'#d55836');
  solids.push({x,z,w:1.16,d:2.37});
  targets.push({kind:'run',name:x<-2?'Treadmill 1':'Treadmill 2',x,z:-.31,yaw:0})
 }
 for(const x of [1.77,3.72]){
  box(x,.47,-1.756,.61,.164,1.93,'#6d3d32','soft');
  for(const k of [-1,1]){
   box(x,.238,-1.756+k*.736,.13,.476,.14,ink);
   box(x+k*.661,.898,-2.51,.079,1.796,.094,steel,'metal');
   for(let j=0;j<3;j++)box(x+k*(.736+j*.077),1.471,-2.45,.067,.47-j*.073,.47-j*.073,ink,'soft')
  }
  box(x,1.471,-2.45,1.97,.045,.05,steel);
  solids.push({x,z:-1.836,w:1.66,d:2.04})
 }
 targets.push({kind:'room',name:'Weights',x:2.68,z:.55,yaw:.04});
 for(const x of [-3.5,-2.23,2.12,3.42])box(x,.014,2.054,.961,.025,2.079,blue);
 for(let j=-2;j<=2;j++)box(j,2.29,-3.857,.061,.83,.06,oak);
 const clear=(x,z)=>Math.abs(x)<5.17&&Math.abs(z)<3.58&&!solids.some(a=>Math.abs(x-a.x)<a.w/2+.23&&Math.abs(z-a.z)<a.d/2+.22);
 return {b,w,d,gym:true,unit:0,floor:0,doors,targets,solids,parts,areas:[],clear,start:{x:0,z:1.6,yaw:0}}
}
