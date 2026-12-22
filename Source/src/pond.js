import * as T from 'three';
// Resident-marked banks. Cuts are narrower between the north parking aprons and the pond.
// x,z,half width. Keep the timber crossing and its two approaches independent.
export const south=[[538,596,2],[544,606,2.2],[555,610.5],[571,614.5],[584,614.4],[600,612.6],[617,616.5],[633,618.8],[646,617.9],[659,615.5],[674,617.6],[688,618.2],[699,617.6],[711,618.9],[725,618.2],[739,618],[752,616.9],[764,614.9],[777,616.65],[789,617.15],[804,615.8],[819,613.8],[834,613],[847,610.9],[855,606],[858,596,2]];
export const north=[[538,596,2],[544,588,2],[558,584,1.8],[568,582.7,1.35],[576,582.45,1.31],[586,582.9,1.55],[602,584.2,2],[619,584.6,2],[635,584,2],[652,584.4,2],[669,584.1,2],[684,583.9,2],[691,583,1.76],[696,581.35,1.79],[705,579.75,2],[711,579.2,2],[717,579.75,2],[726,581.35,1.79],[731,583,1.76],[741,584,2],[758,584.7,2],[776,584.4,2],[790,583,1.8],[802,582.85,1.73],[811,582.48,1.39],[817,581.91,1.03],[822,581.25,1.37],[831,582.02,1.12],[837,583.15,1.36],[849,587,2],[858,596,2]];
export const courts=[{x:659,z:615.5,r:5.75},{x:764,z:614.9,r:6.25}];
export function station(x,path=south,offset=0){
 let i=0;while(i<path.length-2&&x>path[i+1][0])i++;
 const [x0,a,w=2.42]=path[i],[x1,b,h=2.42]=path[i+1],d=x1-x0;
 const [xl,l]=path[i-1]||path[i],[xr,r]=path[i+2]||path[i+1];
 const t=Math.max(0,Math.min(1,(x-x0)/d)),m=d*(b-l)/(x1-xl),n=d*(r-a)/(xr-x0);
 const z=a+(b-a)*t*t*(3-2*t)+t*(1-t)*((1-t)*m-t*n);
 const angle=Math.atan((6*t*(1-t)*(b-a)+(1-t)*(1-3*t)*m+t*(3*t-2)*n)/d);
 return {x:x-Math.sin(angle)*offset,z:z+Math.cos(angle)*offset,w:w+(h-w)*t,a:angle};
}
export const samples=path=>Array.from({length:161},(_,i)=>{let p=station(538+2*i,path);return [p.x,p.z]});
export function pavement(x,z){
 if(z<575||z>624||x<535||x>861)return 0;
 if(courts.some(p=>(x-p.x)**2+(z-p.z)**2<p.r*p.r))return .19;
 if((x-538)**2+(z-596)**2<7||(x-858)**2+(z-596)**2<7)return .19;
 for(const path of [north,south]){let p=station(x,path);if(Math.abs(z-p.z)*Math.cos(p.a)<p.w+.06)return .16}
 return 0;
}
// One indexed mesh per short section. Use identical vertices for the canvas fallback.
export function bricks(scene,software){
 const chunks=new Map(),color=new T.Color();
 const shades=['#bf6647','#b8573f','#d78058','#bb624a','#d57652','#cf8460','#bd5d3c'];
 const sand='#edc487',cream='#ffe0ab',edge='#863d30';
 function patch(v,y,paint,fine=false){
  const x=Math.floor(v[0][0]/22)*22+11,z=Math.floor(v[0][1]/22)*22+11,id=x+':'+z;
  if(!chunks.has(id))chunks.set(id,{x,z,verts:[],rgb:[],idx:[],tiles:[]});
  const c=chunks.get(id);
  if(software){c.tiles.push({vs:v.map(([x,z])=>({x,y,z})),y,paint,fine});return}
  let k=c.verts.length/3;color.set(paint);
  for(let [x,z] of v){c.verts.push(x,y,z);c.rgb.push(color.r,color.g,color.b)}
  for(let i=1;i<v.length-1;i++){
   const [[a,b]]=v,[d,e]=v[i],[f,g]=v[i+1];
   if((d-a)*(g-b)>(f-a)*(e-b))c.idx.push(k,k+i+1,k+i);else c.idx.push(k,k+i,k+i+1)
  }
 }
 // Warm sandstone and brick coursing at the Spriha entries.
 const flag=(x,z,w,d,y,paint,fine)=>patch([[x,z],[x+w,z],[x+w,z+d],[x,z+d]],y,paint,fine);
 const stone=['#b78065','#ad745b','#b97e61','#bb8567','#c38968','#bb7759'];
 for(let x=397;x<1140;x++){
   flag(x,339,1,6,.117,'#855948');
   const strip=x%10===0;
   for(let j of [339.018,344.714]){
    flag(x+.012,j,.976,.268,.136,strip?'#795546':'#dfbc90');
   }
   for(let i=0;i<8;i++){
    const zz=339.3+i*.675;
    const tint=j=>stone[Math.abs((x*1237+i*5189+j*383)^(x*i))%6];
    const paint=strip?'#e4c398':i===0||i===7?'#975b49':tint(0);
    if(!strip&&i%2===0)for(let k of [0,1])flag(x+.012+k*.5,zz+.011,.477,.653,.132,i===0?paint:tint(k+1),true);
    else flag(x+.012,zz+.011,.976,.653,.132,paint,true);
   }
 }
 for(const path of [north,south]){
  const n=448;
  function corner(i,v){const u=538+320*i/n;const p=station(u,path);const offset=Math.abs(v)<=1?(p.w-.28)*v:Math.sign(v)*(p.w-.28+(Math.abs(v)-1));return [u-Math.sin(p.a)*offset,p.z+Math.cos(p.a)*offset]}
  function tile(i,j,a,b,y,col,fine){patch([corner(i,a),corner(j,a),corner(j,b),corner(i,b)],y,col,fine)}
  for(let i=0;i<n;i++){
   tile(i,i+1,-1.28,1.28,.135,'#a45640');
   for(const s of [-1,1]){
    tile(i,i+1,s,s*1.28,.142,edge);
    tile(i+.012,i+.988,1.07*s,s*1.265,.163,i%4?sand:cream);
   }
   const cells=path===north?5:6;
   for(let j=0;j<cells;j++){
    const a=-1+j*2/cells+.005,b=a+2/cells-.01;
    const accent=(i%16===0||i%16===2)&&(j===1||j===cells-2)||i%16===1&&(j===0||j===cells-1);
    for(let k=0;k<2;k++){
     const col=accent?(k?sand:cream):shades[(Math.imul(31*i+j*17+19*k,2654435761)>>>12)%shades.length];
     if((i+j)%2)tile(i+.012,i+.988,a+k/cells,a+(k+1)/cells-.01,.16,col,true);
     else tile(i+k*.5+.012,i+(k+1)*.5-.012,a,b,.16,col,true);
    }
   }
  }
 }
 for(const {x,z,r} of [...courts,{x:538,z:596,r:2.72},{x:858,z:596,r:2.72}]){
  const pt=(t,l)=>[x+Math.cos(t)*l,z+Math.sin(t)*l];
  function ring(a,b,n,col,y,stagger=0,gap=0,fine=false){
   for(let j=0;j<n;j++){
    const t=(j+stagger)*Math.PI*2/n,u=t+Math.PI*2/n;
    patch([pt(t+gap,a),pt(u-gap,a),pt(u-gap,b),pt(t+gap,b)],y,typeof col==='function'?col(j):col,fine)
   }
  }
  ring(0,r,72,edge,.17);ring(r-.215,r,72,cream,.185,0,.001);
  const rows=Math.max(0,Math.round((r-2.76)/.37));
  for(let i=0;i<rows;i++){
    const w=(r-2.76)/rows,a=2.43+i*w;
    ring(a+.011,a+w-.011,Math.round(a*9),j=>shades[(j*11+i*3)%7],.182,i%2*.5,.002,true);
  }
  ring(2.12,2.43,48,j=>j%2?sand:cream,.184,0,.004);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    patch([pt(a,.39),pt(a+.28,1.19),pt(a,2),pt(a-.28,1.19)],.188,cream);
    patch([pt(a,.68),pt(a+.12,1.17),pt(a,1.61),pt(a-.12,1.17)],.195,'#c8683a');
    const b=a+Math.PI/8;
    patch([pt(b,1.2),pt(b+.12,1.57),pt(b,1.81),pt(b-.12,1.57)],.189,sand)
  }
  ring(0,.45,20,sand,.19);ring(0,.25,16,cream,.197);
 }
 if(software){scene.userData.pavers=[...chunks.values()];return}
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97});
 for(const c of chunks.values()){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(c.verts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c.rgb,3));
  g.setIndex(c.idx);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,mat);m.receiveShadow=true;m.name='Brick walk';scene.add(m);
 }
}
