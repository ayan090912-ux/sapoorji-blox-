import * as T from 'three';
// Seeded for stable growth across streaming boundaries. Tree locations stay
// registered to the same ground as the street furniture and walkable paths.
const tau=Math.PI*2;
function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export function spray(hedge){
 const r=random(hedge?971:7721),cv=document.createElement('canvas');
 cv.width=cv.height=hedge?256:512;
 const g=cv.getContext('2d');g.scale(cv.width/512,cv.height/512);
 function twig(x,y,X,Y,size){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)*.5+8,(y+Y)*.5-11,X,Y);
  g.lineWidth=size;g.strokeStyle='#594937';g.stroke()
 }
 // Bent midribs, pairs of pointed leaves, lit upper surfaces and darker undersides.
 for(let i=0;i<(hedge?64:57);i++){
  const a=i*2.4,rad=Math.sqrt(r()),X=253+Math.cos(a)*rad*(hedge?199:181),Y=239+Math.sin(a)*rad*(hedge?203:186);
  const x=255+(X-255)*.55,y=Y+(467-Y)*.37;
  twig(251,492,x,y,2.1);twig(x,y,X,Y,1.7);
  const br=22+r()*17+(250-Y)*.036,hu=66+r()*22;
  for(let j=0;j<(hedge?29:35);j++){
   const t=r(),v=j*2.397+Math.sin(i),m=61*Math.sqrt(t);
   const xx=X+Math.cos(v)*m,yy=Y+Math.sin(v)*m*.81;
   const W=(hedge?4.1:2.55)*(1+r()),H=W*(1.42+r()*1.08);
   if(j%4===1)twig(X,Y,xx,yy,.75);
   g.save();g.translate(xx,yy);g.rotate(.62*Math.sin(i)+v*.65);
   const lum=br+(r()-.48)*21;
   for(const side of [-1,1]){
    g.fillStyle='hsl('+hu+', '+(30+18*r())+'%, '+(lum+side*4)+'%)';
    g.beginPath();g.moveTo(0,H);g.quadraticCurveTo(W*side*1.68,0,0,-H);g.closePath();g.fill()
   }
   g.restore()
  }
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 return map
}
function leaves(scene,low){
 const m=new T.MeshLambertMaterial({map:spray(low),alphaTest:low?.37:.32,side:T.DoubleSide});
 m.map.anisotropy=2;
 m.customProgramCacheKey=()=>low?'hedge':'twig';
 m.onBeforeCompile=s=>{
  s.uniforms.breeze=scene.userData.wind??={value:0};s.uniforms.rain=scene.userData.wet??={value:0};
  s.vertexShader='uniform float breeze,rain;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float phase=dot(base.xz,vec2(.21,.14))+.57*base.y;
   float sway=(sin(phase+1.34*breeze)+.28*sin(phase*5.2+breeze*3.4+position.x))*(.015+rain*.019);
   transformed.x+=sway*(position.y+.52);
   transformed.z+=sway*.48;
  `);
  // Orient the shading normals towards the sky to approximate light
  // passing through a cluster instead of lighting it as an opaque sheet.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal=normalize(normal*.47+mat3(viewMatrix)*vec3(0.,.76,0.));
  `).replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb*=.65+.58*vMapUv.y;
  `)
 };
 return m
}
export function canopy(scene,trees,mobile,borders,extraTrees=null,extraBorders=null){
 if(typeof document==='undefined')return ()=>{};
 function pool(name,g,m,n){
  const o=new T.InstancedMesh(g,m,n);o.name=name;o.count=0;o.castShadow=true;o.receiveShadow=true;
  o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o
 }
 // Close hedge crowns carry individual leaves across the clipped upper surface.
 const pos=[],rgb=[],idx=[],rng=random(489);
 for(let i=0;i<112;i++){
  const a=i*2.4,x=rng()-.5,z=rng()-.5,h=.97+.17*rng()-.14*Math.pow(Math.abs(z*2),3);
  const d=.035+rng()*.037,u=d*Math.sin(a),v=d*Math.cos(a),l=.61+rng()*.55;
  const n=pos.length/3;
  pos.push(x-u,h-.043,z-v,x+v*.46,h+.04,z-u*.46,x+u,h+.11,z+v,x-v*.46,h+.01,z+u*.46);
  idx.push(n,n+1,n+2,n,n+2,n+3);
  for(const f of [.49,1.05,1.28,.86])rgb.push(f*l,f*l,f*l)
 }
 const tips=new T.BufferGeometry();tips.setAttribute('position',new T.Float32BufferAttribute(pos,3));tips.setAttribute('color',new T.Float32BufferAttribute(rgb,3));tips.setIndex(idx);tips.computeVertexNormals();
 const shoots=pool('Hedge leaves',tips,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),mobile?60:155);
 shoots.castShadow=false;
 const mat=new T.MeshStandardMaterial({color:'#715840',roughness:.93});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 barkUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkUV=uv;');
  s.fragmentShader='varying vec2 barkUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float ridge=barkUV.x*103.+.85*sin(barkUV.y*16.)+1.05*cos(27.*barkUV.x+barkUV.y*5.);
   float fleck=sin(233.*barkUV.x+sin(barkUV.y*97.))*cos(87.*barkUV.y+ridge);
   diffuseColor.rgb*=mix(vec3(.65,.63,.54),vec3(1.1,1.02,.91),smoothstep(.0,.67,barkUV.y))+.09*fleck;
   diffuseColor.rgb*=.83+.14*sin(ridge)+.087*sin(3.44*ridge+.58*cos(barkUV.y*27.));
  `)
 };
 const branch=pool('Bark',new T.CylinderGeometry(.58,1,1,10,1,true),mat,mobile?1100:2350);
 const sheet=new T.PlaneGeometry(1,1,2,1);
 for(let i=0;i<6;i++)sheet.attributes.position.setZ(i,i%3===1?.093:-.045);
 sheet.computeVertexNormals();
 const canopy=pool('Leaf clusters',sheet,leaves(scene,false),mobile?2570:5640);
 const hedge=pool('Clipped borders',sheet,leaves(scene,true),mobile?2450:5340);
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3(),color=new T.Color();
 function place(m,tint){
  if(m.count>=m.instanceMatrix.count)return;
  dummy.updateMatrix();m.setMatrixAt(m.count,dummy.matrix);if(tint)m.setColorAt(m.count,tint);m.count++
 }
 function limb(a,b,w){
  v.subVectors(b,a);const L=v.length();dummy.position.lerpVectors(a,b,.5);dummy.scale.set(w,L+.037,w);
  dummy.quaternion.setFromUnitVectors(up,v.normalize());place(branch)
 }
 function foliage(x,z,eBorders){
  const sorted=[],maxR=(mobile?44:73)**2;
  for(const b of borders){b.r=(b.x-x)**2+(b.z-z)**2;if(b.r<maxR)sorted.push(b)}
  if(eBorders)for(const b of eBorders){b.r=(b.x-x)**2+(b.z-z)**2;if(b.r<maxR)sorted.push(b)}
  sorted.sort((a,b)=>a.r-b.r);
  for(const b of sorted){
   if(hedge.count>=hedge.instanceMatrix.count)break;
   const r=random(Math.floor(b.x*1561+b.z*127)),small=b.russet,n=b.r<(mobile?15:25)**2?(small?10:14):b.r<42**2?7:4;
   const h=b.y*(.97+.11*Math.sin(b.x*1.61+b.z)),d=small?.255:.39;
   if(b.r<(mobile?13:22)**2){
    dummy.position.set(b.x,0,b.z);dummy.rotation.set(0,.061*Math.cos(b.x),0);dummy.scale.set(b.w*.92,h,d*2.34);
    place(shoots,color.set(small?'#61342c':'#436830'))
   }
   for(let j=0;j<n;j++){
    const side=j%2?1:-1,top=j%4===3&&n>4;
    dummy.position.set(b.x+((j%4)*.24-.37+.1*r())*b.w,h*(top?1.05:.55+.11*r()),b.z+(top?.24*(r()-.5):side*(d-.042+r()*.095)));
    dummy.scale.set(b.w*(n<5?.96:.56+r()*.2),top?d*3.1:h*(1.31+.17*r()),.37);
    dummy.rotation.set(top?1.49:.08+r()*.14,r()*.76-.38+(side===1?0:Math.PI),.28*r()-.14,'YXZ');
    const l=(.62+.38*r())*(top?1.08:1)*(b.tone||1);
    place(hedge,small?color.setRGB(.64*l,.28*l,.24*l):color.setRGB(.56*l,.82*l,.44*l))
   }
  }
 }
 function tree(p){
  const {x,z,tone,kind}=p,r=random(Math.floor(x*137.134+z*112.17+tone*9851));
  const S=p.s,theta=r()*tau,s=S*(.82+.31*r());
  const close=p.r<(mobile?24:40)**2,mid=p.r<(mobile?51:78)**2;
  // Kind 3: Iconic Shukhobrishti Royal Palm along boulevards, Pond & Roundabout
  if(kind===3){
   const h=s*(6.2+1.2*r()),girth=S*(.14+.04*r());
   const lean=s*(.24+.25*r()),top=new T.Vector3(x+Math.cos(theta)*lean,h,z+Math.sin(theta)*lean);
   const midP=new T.Vector3(x+Math.cos(theta)*lean*.35,h*.55,z+Math.sin(theta)*lean*.35);
   limb(new T.Vector3(x,0,z),midP,girth*1.25);
   limb(midP,top,girth*.82);
   const fronds=close?10:6;
   for(let k=0;k<fronds;k++){
    const a=theta+k*(tau/fronds)+r()*.22,len=s*(2.2+0.7*r());
    for(let seg=0;seg<(close?2:1);seg++){
     const rad=len*(0.45+seg*0.52),drop=(seg?-.28:.32)*s;
     dummy.position.set(top.x+Math.cos(a)*rad,top.y+drop,top.z+Math.sin(a)*rad);
     dummy.rotation.set(seg?.58:.14,-a+.25,0,'YXZ');
     dummy.scale.set(s*(seg?1.15:1.55),s*.55,s*1.85);
     const shade=.72+0.25*r();
     place(canopy,color.setRGB((k%2?.28:.38)*shade,(k%2?.76:.88)*shade,.26*shade));
    }
   }
   return;
  }
  const wide=kind===0?.78:kind===1?1.28:kind===4?1.35:1;
  const radius=S*wide*(1.91+.79*r()),height=s*(kind===1?4.55:kind===0?6.6:kind===4?4.7:5.24),tilt=s*(.17+.47*r());
  const base=new T.Vector3(x,0,z),collar=new T.Vector3(x+.06*Math.sin(theta),.36*s,z+.05*Math.cos(theta));
  const fork=new T.Vector3(x+Math.sin(theta)*tilt,Math.min(height*.49,(1.44+.89*r())*s),z+Math.cos(theta)*tilt);
  const girth=S*(.122+.057*r());
  if(close){
   limb(base,collar,girth*1.61);
   for(let k=0;k<5;k++){
    const a=theta+k*1.257;
    limb(new T.Vector3(x+.32*S*Math.sin(a),-.05,z+.32*S*Math.cos(a)),collar,girth*.54)
   }
  }
  limb(close?collar:base,fork,girth);
  const n=kind===0?7:9;
  const flame=kind===4,golden=tone>=0.52;
  for(let k=0;k<n;k++){
   const a=theta+k*2.4+.69*r(),f=k/(n-1),L=(1.01-f*.67)*(.64+r()*.42)*radius;
   const tip=new T.Vector3(fork.x+Math.cos(a)*L,fork.y+(height-fork.y)*(.35+.65*f)+.61*s*r(),fork.z+Math.sin(a)*L);
   const bend=fork.clone().lerp(tip,.51);bend.y-=s*.32;bend.x+=Math.cos(a+.7)*.20;
   if(close){limb(fork,bend,girth*(.45+.14*f));limb(bend,tip,girth*.31);
    if(k%2===0&&p.r<18**2){
     const spur=tip.clone().lerp(bend,.56);
     spur.y+=s*.39;spur.x+=Math.cos(a+1.2)*s*.49;spur.z+=Math.sin(a+1.2)*s*.49;
     limb(bend,spur,girth*.18)
    }}
   else if(mid)limb(fork,tip,girth*.39);
   const N=close?(mobile?5:8):mid?4:2;
   for(let j=0;j<8;j++){
    const dir=j*2.39+a,rise=r(),R=radius*r()*.47,sz=.74+r()*.5,az=r()*tau,br=r();
    if(j>=N)continue;
    const m=radius*(close?.88:mid?1.12:1.32)*sz;
    dummy.position.set(tip.x+R*Math.cos(dir),tip.y+(rise-.46)*s*1.47,tip.z+R*Math.sin(dir));
    dummy.rotation.set(.46*Math.sin(dir)+.22,az,.76*Math.cos(dir),'YXZ');dummy.scale.set(m,m*(kind===0?1.18:.95),m);
    if(flame&&(j%3!==2||rise>0.35)){
     const v=.75+.38*br;
     // Kind 4: Krishnachura flame scarlet-orange & Radhachura golden-yellow canopy blossoms
     place(canopy,golden?color.setRGB(1.18*v,.82*v,.16*v):color.setRGB(1.22*v,.34*v,.14*v));
    }else{
     const tint=(.46+.62*f+.34*br)*(.73+tone*.49);
     place(canopy,color.setRGB((.62+tone*.36+(kind===1?.26:0))*tint,tint,(.55+.52*rise+(kind===0?.33:0))*tint));
    }
   }
  }
 }
 let X=Infinity,Z=Infinity;
 return ({x,z})=>{
  if((x-X)**2+(z-Z)**2<9)return;
  X=x;Z=z;canopy.count=branch.count=hedge.count=shoots.count=0;
  const near=[],maxR=(mobile?73:106)**2,rad=mobile?73:106;
  for(const p of trees){p.r=(x-p.x)**2+(z-p.z)**2;if(p.r<maxR)near.push(p)}
  const ntT=extraTrees?extraTrees(x,z,rad):null;
  if(ntT)for(const p of ntT){p.r=(x-p.x)**2+(z-p.z)**2;if(p.r<maxR)near.push(p)}
  near.sort((a,b)=>a.r-b.r);
  for(const p of near)tree(p);
  foliage(x,z,extraBorders?extraBorders(x,z,mobile?44:73):null);
  for(const m of [canopy,branch,hedge,shoots]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
