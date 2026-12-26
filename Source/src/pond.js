import * as T from 'three';
// Calibrated real banks along Shukhobrishti Central Pond (Z ≈ 576..596).
// x,z,half width. Keeps the timber crossing at X=711 and its approaches independent.
export const south=[[538,586,1.8],[544,592.2,1.8],[555,594.2,1.6],[571,595.5,1.65],[584,595.6,1.65],[600,595.0,1.7],[617,596.0,1.7],[633,596.5,1.7],[646,596.2,1.7],[659,595.4,1.75],[674,596.0,1.7],[688,596.2,1.7],[699,595.8,1.7],[711,596.0,1.75],[725,595.8,1.7],[739,595.6,1.7],[752,595.4,1.7],[764,595.0,1.75],[777,595.2,1.7],[789,595.3,1.65],[804,594.8,1.65],[819,594.2,1.6],[834,593.6,1.6],[847,592.6,1.6],[855,590.6,1.8],[858,586,1.8]];
export const north=[[538,586,1.8],[544,581,1.5],[558,578.2,1.25],[568,577.4,1.15],[576,577.2,1.15],[586,577.6,1.2],[602,578.5,1.35],[619,578.6,1.35],[635,578.4,1.3],[652,578.5,1.3],[669,578.2,1.3],[684,577.8,1.3],[691,577.4,1.3],[696,577.0,1.35],[705,576.7,1.4],[711,576.6,1.45],[717,576.7,1.4],[726,577.0,1.35],[731,577.4,1.3],[741,577.6,1.3],[758,578.0,1.35],[776,578.2,1.35],[790,577.8,1.3],[802,577.7,1.25],[811,577.5,1.2],[817,577.3,1.1],[822,577.1,1.15],[831,577.5,1.15],[837,578.0,1.25],[849,580.5,1.5],[858,586,1.8]];
export const courts=[{x:659,z:595.4,r:3.8},{x:764,z:595.0,r:3.8}];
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
 if(z<574||z>601||x<535||x>861)return 0;
 if(courts.some(p=>(x-p.x)**2+(z-p.z)**2<p.r*p.r))return .19;
 if((x-538)**2+(z-586)**2<5.3||(x-858)**2+(z-586)**2<5.3)return .19;
 for(const path of [north,south]){let p=station(x,path);if(Math.abs(z-p.z)*Math.cos(p.a)<p.w+.06)return .16}
 return 0;
}
// One indexed mesh per short section. Use identical vertices for the canvas fallback.
export function bricks(scene,software){
 const chunks=new Map(),color=new T.Color();
 const shades=['#938b80','#898177','#9d9488','#81796f','#978f83','#8e867b','#7d756b'];
 const sand='#cbc4b6',cream='#ded9cd',edge='#615c54';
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
 // Warm sandstone and brick coursing at the Spriha entries (centered on Z=338).
 const flag=(x,z,w,d,y,paint,fine)=>patch([[x,z],[x+w,z],[x+w,z+d],[x,z+d]],y,paint,fine);
 const stone=['#999084','#90877c','#a1978b','#898076','#a69c90','#867d73'];
 for(let x=403;x<1136;x++){
   flag(x,335,1,6,.117,'#716a61');
   const strip=x%10===0;
   for(let j of [335.018,340.714]){
    flag(x+.012,j,.976,.268,.136,strip?'#696259':'#c7bfb0');
   }
   for(let i=0;i<8;i++){
    const zz=335.3+i*.675;
    const tint=j=>stone[Math.abs((x*1237+i*5189+j*383)^(x*i))%6];
    const paint=strip?'#d2cab9':i===0||i===7?'#7e756b':tint(0);
    if(!strip&&i%2===0)for(let k of [0,1])flag(x+.012+k*.5,zz+.011,.477,.653,.132,i===0?paint:tint(k+1),true);
    else flag(x+.012,zz+.011,.976,.653,.132,paint,true);
   }
 }
 for(const path of [north,south]){
  const n=448;
  function corner(i,v){const u=538+320*i/n;const p=station(u,path);const offset=Math.abs(v)<=1?(p.w-.28)*v:Math.sign(v)*(p.w-.28+(Math.abs(v)-1));return [u-Math.sin(p.a)*offset,p.z+Math.cos(p.a)*offset]}
  function tile(i,j,a,b,y,col,fine){patch([corner(i,a),corner(j,a),corner(j,b),corner(i,b)],y,col,fine)}
  for(let i=0;i<n;i++){
   tile(i,i+1,-1.28,1.28,.135,'#746b60');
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
 for(const {x,z,r} of [...courts,{x:538,z:586,r:2.3},{x:858,z:586,r:2.3}]){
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
    patch([pt(a,.68),pt(a+.12,1.17),pt(a,1.61),pt(a-.12,1.17)],.195,'#8f7a68');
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
