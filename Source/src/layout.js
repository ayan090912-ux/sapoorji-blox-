import {samples,south,north,station} from './pond.js';
// Generalized footprint runs read from the developer's 2019 master plan.
// Screen axes follow the published plan, not true north. Units are game units.
export const bounds={minX:20,maxX:1340,minZ:24,maxZ:1070},spawn={x:711,z:557.1};
export const outline=[[40,40],[195,40],[260,56],[370,178],[450,193],[526,192],[600,118],[656,121],[693,152],[747,146],[862,138],[890,183],[950,193],[1002,91],[1063,89],[1106,167],[1150,210],[1295,232],[1295,394],[1340,394],[1254,1070],[1019,1055],[936,902],[600,897],[557,821],[225,812],[91,754],[88,394],[159,353],[189,265],[136,163],[40,146]];
import {residences} from './residences.js';
export const buildings=residences(),paths=[],garden=[],trails=[];
export const kinds=['Spandan','Sparsh','Spriha','Recreation','Market'];
const seq=[0,0,0,0,0];
function row(t,x,z,X,Z=z,d=t?22:14){
 const n=Math.max(1,Math.round(Math.hypot(X-x,Z-z)/(t?42:32))),w=Math.hypot(X-x,Z-z)/n;
 for(let i=0;i<n;i++){const k=(i+.5)/n;buildings.push({x:x+(X-x)*k,z:z+(Z-z)*k,w:w-.45,d,a:Math.atan2(Z-z,X-x),t,name:kinds[t]+' '+String(++seq[t]).padStart(2,'0'),floors:[4,14,14,2,3][t]})}
}
row(3,683,322,737,322,19);row(4,1148,478,1195,527,38);row(4,1209,542,1266,596,38);
export const lake=[[576,596],[635,600],[685,599],[711,594],[741,599],[789,598],[822,595]];
export const boulevard=[[90,420],[1332,420]];
// Draw, route and drive on the same network. See ROAD-NOTES.md for sources.
import network from './streets.json' with {type:'json'};
export const roads=[boulevard,...network.arteries];
export const minor=network.lanes;
export const junctions=[103,169,182,241,280,389,709,1106,1142,1202,1280,1324];
export const crossings=[182,389,709,1106,1202,1324];
export const island={x:1126,z:602};
export const walk=[ [248,494],[688,494],[734,494],[1096,494] ];
export const loop=[[242,549],[467,548],[708,548],[931,548],[1111,548],[1128,592],[1015,656],[911,696],[783,716],[654,721],[526,706],[406,673],[300,629],[242,590],[242,549]];
export const footways=[loop,[[431,586],...samples(south),[915,598],[982,574]],[[711,548],[711,577],[711,624],[728,716]],[[705,301],[705,275]],[[397,342],[1140,342]],[[690,493],[731,493]],samples(north)];
export const landmarks=[['Garden walk',711,557],['Island bridge',711,594],['West garden',455,494],['East garden',925,494],['Football field',710,238],['Recreation',710,340],['Market',1197,544],['Amphitheatre',1000,819],['South park',1140,853],['School grounds',1194,312],['Spandan',327,253],['Sparsh',1048,495],['Spriha',489,344]].map(([name,x,z],i)=>({name,x,z,id:i,labelY:3}));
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
 {name:'Pondside Chai',x:794,z:630,front:-1,kind:'shop',paint:'#bd512b'},
 {name:'Garden Chai',x:725,z:537.75,front:1,kind:'shop',paint:'#a33c37'},
 {name:'Market snacks',x:1131,z:519,front:1,kind:'shop',paint:'#167c70'},
 {name:'West tea room',x:454,z:539,front:1,kind:'shop',paint:'#39617d'},
 {name:'East juice bar',x:934,z:539,front:1,kind:'shop',paint:'#cf832c'},
 {name:'Cake counter',x:768,z:735,front:-1,kind:'shop',paint:'#9d3852'},
 {name:'Smoking area',x:1152,z:576,front:1,kind:'smoking'}
];
export const rides=[
 {name:'Garden bicycle',x:696,z:542,ride:'cycle'},
 {name:'Garden scooter',x:706.2,z:541,ride:'scooter'},
 {name:'Boulevard car',x:727,z:438,ride:'car'},
 {name:'East bicycle',x:927,z:554,ride:'cycle'},
 {name:'Market car',x:1157,z:438,ride:'car'},
 {name:'Boulevard SUV',x:756,z:431,ride:'suv'},
 {name:'Market pickup',x:1128,z:431,ride:'pickup'},
 {name:'Boulevard truck',x:682,z:408,ride:'truck'},
 {name:'East hatchback',x:885,z:431,ride:'hatchback'},
 {name:'Main Rd van',x:680,z:730,ride:'van'},
 {name:'C-Gate auto',x:1133,z:578,ride:'auto'},
 {name:'Market sportbike',x:1111,z:526,ride:'sportbike'},
 {name:'Main Rd commuter',x:662,z:729,ride:'commuter_bike'},
 {name:'J-Gate scooter',x:224,z:525,ride:'scooter'},
 {name:'Pond MTB',x:748,z:548,ride:'mtb'},
 {name:'Market cargo cycle',x:1146,z:564,ride:'delivery_cycle'}
];
function pin(name,x,z,props={}){landmarks.push({name,x,z,id:landmarks.length,labelY:3,...props})}
pin('C-Gate Market',1156,584,{yaw:-Math.PI/2});
pin('J-Gate Shops',214,485,{yaw:Math.PI/2});
pin('Battle Arena',1245,367,{yaw:0});
pin('UNO Club',1190,266,{yaw:0});
pin('Ludo Club',1175,856,{yaw:0});
pin('Hide & Seek Club',1248,276,{yaw:0});
pin('Pond garden',752,station(752).z,{yaw:-Math.PI/2+.16});
pin('Island walk',696,station(696,north).z,{yaw:Math.PI/2});
for(const s of stops)pin(s.name,s.x,s.z+s.front*(s.kind==='shop'?4.65:1.5),{labelY:3.65,kind:s.kind,signZ:s.z,front:s.front,yaw:s.front===1?0:Math.PI});
for(const v of rides)pin(v.name,v.x,v.z+2.6,{kind:'ride',yaw:0});
pin('Play garden',635,541);
for(const [name,x,z,angle=0] of [
 ['Street Number 931',550,408],['Access Lane Number 4',512,494],['Access Lane Number 3',805,494],
 ['Access Lane Number 2',547,548],['Access Lane Number 1',1022,548],
 ['SP Sukhobrishti Main Rd',546,716,.18],['SP Sukhobrishti Ln',1018,659,-.45],
 ['A Block Ln',1070,711,-.43],['B Block Ln',1100,909,.19],['M 86–87',647,498]
])pin(name,x,z,{kind:'street',angle,yaw:name.startsWith('M ')?Math.PI:Math.PI/2-angle});
export const venues=[
 {name:'Petal Pairs',garden:'Rose Court',x:422,z:258,slug:'pairs',paint:'#a53c58',icon:'🌺'},
 {name:'Lily Echo',garden:'Lotus Grove',x:955,z:274,slug:'echo',paint:'#14665e',icon:'🪷'},
 {name:'Firefly Dash',garden:'Lantern Garden',x:1140,z:892,slug:'dash',paint:'#65458c',icon:'✨'},
 {name:'Sun Tiles',garden:'Marigold Square',x:341,z:798,slug:'sun',paint:'#a9511c',icon:'☀️'}
];
for(const v of venues)pin(v.name,v.x,v.z,{...v,kind:'game',yaw:0});
export const demoResidents=[['Maya',704,540,'#ff8658'],['Kai',719,533,'#40abed'],['Noor',705.4,573,'#bd6bea']].map(([name,x,z,color],i)=>({name:name+' · demo',x,z,color,angle:i-1,dialog:'Turn on Garden trail in the menu to find six gold stars along the island bridge.'}));
export const outfitColors=["#3b7fca","#ed8269","#7a9b68","#bc8ced","#d4b15e","#3b434c"];
