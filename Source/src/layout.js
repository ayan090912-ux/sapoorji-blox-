import {samples,south,north,station} from './pond.js';
import {NEWTOWN_BOUNDS,NEWTOWN_HEROES,CITY_STOPS,STREET_VIEWS,CAMPUS_VIEWS,CITY_VIEWS} from './newtown.js';
// Ground-truth OSM & ESRI Z18 master layout of Shapoorji Pallonji Shukhobrishti inside full New Town Kolkata.
export const bounds=NEWTOWN_BOUNDS,spawn={x:711,z:559.0};
export const outline=[[32,38],[218,38],[278,60],[344,120],[420,178],[520,176],[600,112],[656,115],[705,136],[865,120],[965,165],[1002,95],[1072,95],[1120,118],[1240,182],[1348,170],[1352,394],[1348,595],[1346,900],[1305,1035],[1018,1030],[945,868],[600,868],[555,848],[195,845],[88,745],[88,394],[148,355],[176,260],[132,185],[55,182],[32,152]];
import {residences} from './residences.js';
export const buildings=residences(),paths=[],garden=[],trails=[];
export const kinds=['Spandan','Sparsh','Spriha','Recreation','Market'];
const seq=[0,0,0,0,0];
function row(t,x,z,X,Z=z,d=t?19.4:13){
 const n=Math.max(1,Math.round(Math.hypot(X-x,Z-z)/(t?42:34))),w=Math.hypot(X-x,Z-z)/n;
 for(let i=0;i<n;i++){const k=(i+.5)/n;buildings.push({x:x+(X-x)*k,z:z+(Z-z)*k,w:w-.45,d,a:Math.atan2(Z-z,X-x),t,name:kinds[t]+' '+String(++seq[t]).padStart(2,'0'),floors:[4,14,14,2,3][t]})}
}
// Real Club/Pool (north of Artery 10), C-Gate Bazaar Pavilion, and East Commercial Annex
row(3,722,258,756,258,18);row(4,1175,554,1209,554,20);row(4,1244,492,1268,492,14);
export const lake=[[576,586.2],[635,586.8],[685,586.4],[711,585.8],[741,586.2],[789,586.4],[822,585.5]];
export const boulevard=[[90,420],[1332,420]];
// Draw, route and drive on the exact OSM road network.
import network from './streets.json' with {type:'json'};
export const roads=[boulevard,...network.arteries];
export const minor=network.lanes;
export function roadHalfWidth(i){
 if(i===0)return 19.5;
 if(i===7||i===12)return 3.05;
 if(i===8||i===14)return 4.0;
 if(i===3||i===10||i===13)return 4.6;
 return 5.8;
}
export const roadWidth=i=>roadHalfWidth(i)*2;
function segClearance(path){
 let min=999;
 for(const b of buildings){
  const c=Math.cos(b.a||0),s=Math.sin(b.a||0);
  for(let k=1;k<path.length;k++){
   const [x,z]=path[k-1],[X,Z]=path[k],dx=X-x,dz=Z-z;
   for(let f=0;f<=1;f+=0.1){
    const px=x+dx*f,pz=z+dz*f,ux=(px-b.x)*c+(pz-b.z)*s,uz=-(px-b.x)*s+(pz-b.z)*c;
    const d=Math.hypot(Math.max(0,Math.abs(ux)-b.w/2),Math.max(0,Math.abs(uz)-b.d/2));
    if(d<min)min=d;
   }
  }
 }
 return min;
}
const laneHalfWidths=minor.map((path,j)=>{
 if(j===2)return 2.35; // Red Sculpture Roundabout Ring
 const clr=segClearance(path);
 if(j<=1)return Math.min(clr-0.35,2.75);
 if(clr>=5.6)return 3.2;
 if(clr>=3.9)return 2.65;
 return 2.225;
});
export const laneHalfWidth=j=>laneHalfWidths[j]??2.225;
export const laneWidth=j=>laneHalfWidth(j)*2;
export const junctions=[156,212,290,401,708,1118,1138,1235,1292,1318];
export const crossings=[156,212,290,401,708,1118,1235,1312];
export const island={x:1154,z:582};
export const walk=[ [248,489],[688,485],[734,484],[1096,480] ];
export const loop=[[230,535],[450,533],[708,530],[915,526],[1122,520],[1142,575],[1035,620],[918,660],[785,698],[650,715],[520,712],[400,685],[295,642],[225,585],[230,535]];
export const footways=[loop,[[435,568],...samples(south),[910,582],[955,568]],[[711,536],[711,576],[711,603],[715,705]],[[705,295],[705,235]],[[403,338],[1136,338]],[[690,485],[731,485]],samples(north)];
export const landmarks=[['Garden walk',711,559.0],['Island bridge',711,585.8],['West garden',455,487],['East garden',925,482],['Football field',708,195],['Recreation',714,258],['Market',1192,580],['B-Block T-Junction',976,814],['A-Block Stores & Plaza',1156,845],['School grounds',1194,312],['Spandan',290,260],['Sparsh',865,482],['Spriha',489,338],['Bus Stand (Main Gate)',1291,860]].map(([name,x,z],i)=>({name,x,z,id:i,labelY:3}));
// The old sequence IDs described different positions. Scope aliases to this plan.
export const directory={};
try{Object.assign(directory,JSON.parse(localStorage.getItem('block-names.2019.v2')||'{}'))}catch{}
for(const b of buildings){b.gameName=b.name;if(/^[A-Z]{1,3}-[0-9]{1,3}$/.test(directory[b.name]))b.name=directory[b.name]}
export function nameBlock(b,name){
 if(name&&buildings.some(k=>k!==b&&(k.name.toUpperCase()===name||k.gameName.toUpperCase()===name)))return false;
 if(name)directory[b.gameName]=name;else delete directory[b.gameName];
 b.name=name||b.gameName;
 try{localStorage.setItem('block-names.2019.v2',JSON.stringify(directory))}catch{}
 return true;
}
export const stops=[
 {name:'Pondside Chai',x:794,z:612,front:-1,kind:'shop',paint:'#bd512b'},
 {name:'Garden Chai',x:726,z:540,front:1,kind:'shop',paint:'#a33c37'},
 {name:'Market snacks',x:1145,z:520,front:1,kind:'shop',paint:'#167c70'},
 {name:'West tea room',x:454,z:542,front:1,kind:'shop',paint:'#39617d'},
 {name:'East juice bar',x:934,z:542,front:1,kind:'shop',paint:'#cf832c'},
 {name:'Cake counter',x:762,z:729.5,front:-1,kind:'shop',paint:'#9d3852'},
 {name:'Smoking area',x:1158,z:548,front:1,kind:'smoking'}
];
export const rides=[
 {name:'Garden bicycle',x:704,z:556,ride:'cycle'},
 {name:'Garden scooter',x:708,z:529,ride:'scooter'},
 {name:'Mahindra Thar',x:727,z:438,ride:'thar'},
 {name:'East bicycle',x:927,z:554,ride:'cycle'},
 {name:"Thar Roxx (Spencer's)",x:1232,z:434,ride:'roxx'},
 {name:'Boulevard Thar Roxx',x:756,z:431,ride:'roxx'},
 {name:'Market Mahindra Thar',x:1157,z:438,ride:'thar'},
 {name:'Market pickup',x:1128,z:431,ride:'pickup'},
 {name:'Boulevard truck',x:682,z:408,ride:'truck'},
 {name:'East hatchback',x:885,z:431,ride:'hatchback'},
 {name:'Main Rd van',x:672,z:715,ride:'van'},
 {name:'C-Gate auto',x:1132,z:536,ride:'auto'},
 {name:'Market sportbike',x:1124,z:488,ride:'sportbike'},
 {name:'Main Rd commuter',x:654,z:715,ride:'commuter_bike'},
 {name:'J-Gate scooter',x:213.3,z:482,ride:'scooter'},
 {name:'Pond MTB',x:748,z:556,ride:'mtb'},
 {name:'Market cargo cycle',x:1150,z:564,ride:'delivery_cycle'},
 {name:'WBTC AC-12 Bus (Main Gate)',x:1281.6,z:868.0,ride:'bus',angle:0.096,color:'#f2f5f8'},
 {name:'KB-22 Kolkata Bus (Main Gate)',x:1283.4,z:850.0,ride:'bus',angle:0.096,color:'#2476b5'}
];
function pin(name,x,z,props={}){landmarks.push({name,x,z,id:landmarks.length,labelY:3,...props})}
pin("Spencer's Retail",1256,452,{yaw:0});
pin('Main Entry Gate',1254,898,{yaw:Math.PI/2});
pin('Red Sculpture Plaza',1143,582,{yaw:Math.PI/2});
pin('Amphitheatre (A Block)',1006,793,{yaw:0});
pin('C-Gate Market',1166,574,{yaw:-Math.PI/2});
pin('J-Gate Shops',210,485,{yaw:Math.PI/2});
pin('Battle Arena',1245,367,{yaw:0});
pin('UNO Club',1190,266,{yaw:0});
pin('Ludo Club',1224,843,{yaw:0});
pin('Hide & Seek Club',1248,276,{yaw:0});
pin('Pond garden',752,station(752).z,{yaw:-Math.PI/2+.16});
pin('Island walk',696,station(696,north).z,{yaw:Math.PI/2});
for(const s of stops)pin(s.name,s.x,s.z+s.front*(s.kind==='shop'?4.65:1.5),{labelY:3.65,kind:s.kind,signZ:s.z,front:s.front,yaw:s.front===1?0:Math.PI});
for(const v of rides)pin(v.name,v.x,v.z+2.6,{kind:'ride',yaw:0});
for(const [name,x,z,angle=0] of [
 ['Street Number 931',550,408],['Service Ln',550,394],['Access Lane Number 4',512,486],['Access Lane Number 3',805,529],
 ['Access Lane Number 2',547,568],['Access Lane Number 1',805,606],['V. Shantaram Rd',1312,615,Math.PI/2],
 ['SP Sukhobrishti Main Rd',552,715,.16],['SP Sukhobrishti Ln',1020,628,-.32],
 ['A Block Ln',1120,730,-.43],['B Block Ln',1100,910,.19],['M 86–87',646,509],
 ['AntaSpriha Pujo Prangon',711,612],["Children's Park (A Block)",1156,845]
])pin(name,x,z,{kind:'street',angle,yaw:name.startsWith('M ')?Math.PI:Math.PI/2-angle});
export const venues=[
 {name:'Petal Pairs',garden:'Rose Court',x:409,z:199,slug:'pairs',paint:'#a53c58',icon:'🌺'},
 {name:'Lily Echo',garden:'Lotus Grove',x:970,z:272,slug:'echo',paint:'#14665e',icon:'🪷'},
 {name:'Firefly Dash',garden:'Lantern Garden',x:1114,z:835,slug:'dash',paint:'#65458c',icon:'✨'},
 {name:'Sun Tiles',garden:'Marigold Square',x:300,z:732,slug:'sun',paint:'#a9511c',icon:'☀️'}
];
for(const v of venues)pin(v.name,v.x,v.z,{...v,kind:'game',yaw:0});
for(const h of NEWTOWN_HEROES)pin(h.name,h.x,h.z,{isHero:true,heroKind:h.heroKind,kind:h.kind,description:h.description,yaw:h.yaw??0,showcase:h.showcase,outline:h.outline});
for(const place of CITY_STOPS)pin(place.name,place.x,place.z,place);
for(const view of STREET_VIEWS)pin(view.name,view.x,view.z,view);
for(const view of CAMPUS_VIEWS)pin(view.name,view.x,view.z,view);
for(const view of CITY_VIEWS)pin(view.name,view.x,view.z,view);
export const demoResidents=[['Maya',704,556,'#ff8658'],['Kai',719,553,'#40abed'],['Noor',705.4,572,'#bd6bea']].map(([name,x,z,color],i)=>({name:name+' · demo',x,z,color,angle:i-1,dialog:'Turn on Garden trail in the menu to find six gold stars along the island bridge.'}));
export const outfitColors=["#3b7fca","#ed8269","#7a9b68","#bc8ced","#d4b15e","#3b434c"];
