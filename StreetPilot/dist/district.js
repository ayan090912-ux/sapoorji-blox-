// Reference study, not ground truth. Local coordinates remain relative to the archived cores.
window.District=function(E,blocks){
 const {T,scene,camera,software,player,sun,sky}=E,root=new T.Group();scene.add(root);
 root.name='Spandan approach';root.userData={source:'Developer gallery EXT_1,2,7,14 + archived game',source_date:null,confidence:'photo-estimated'};
 let seed=2849,filler=false;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)],pi=Math.PI;
 const c3=new T.Color(),temp=new T.Object(),up=new T.Vector(0,1,0),dir=new T.Vector();
 const geos={box:new T.Box(),rod:new T.Cylinder(.76,1,1,8),leaf:new T.Plane(),puff:new T.Ico(1,0)};
 const batches=new Map(),ranges=[],mats={};
 function sheet(n,paint){
  const c=document.createElement('canvas');c.width=c.height=n;paint(c.getContext('2d'),n);return c
 }
 function map(canvas,color=true){let t=new T.Texture(canvas);if(color)t.colorSpace=T.SRGB;t.anisotropy=4;return t}
 // Shared weathered albedo, tangent normal and packed occlusion/roughness.
 for(const [kind,key] of ['wall','road','pave'].entries()){
  const n=kind===1?512:256,h=new Float32Array(n*n),p=new Uint8Array(n*n);
  const albedo=sheet(n,ctx=>{
   const data=ctx.createImageData(n,n),a=data.data;
   for(let i=0;i<n*n;i++){
    let x=i%n,y=i/n|0;
    let drift=2*Math.sin(.19*x+.1*y)+2*Math.cos(.1*x-.21*y)+4*Math.sin(.03*y+.9*Math.cos(.04*x));
    const joint=kind===2&&(x%64<=1||y%64<=1);
    const dust=kind===0?Math.exp(-y/26)*(16+16*Math.sin(.14*x))+10*Math.exp(-(n-y)/12):0;
    const grit=(rand()+rand()-1)*(kind===1?36:kind===2?19:11);
    h[i]=grit*.34+drift-(joint?55:0);p[i]=joint?165:Math.round(250-dust);
    const u=[244,204,219][kind]+drift+grit-dust-(joint?64:0)+(kind===2?Math.sin((x>>6)*27+(y>>6)*34)*8:0);
    a[i*4]=u;a[i*4+1]=u-1;a[i*4+2]=u-3;a[i*4+3]=255
   }
   ctx.putImageData(data,0,0);
   if(kind===1)for(let j=0;j<50;j++){
    ctx.fillStyle='rgba(45,44,38,.045)';ctx.beginPath();ctx.ellipse(rand()*n,rand()*n,24+rand()*60,2+rand()*21,rand(),0,pi*2);ctx.fill()
   }
   if(!kind)for(let j=0;j<85;j++){ctx.fillStyle='rgba(79,64,49,.035)';ctx.fillRect(n*rand(),0,rand()*2,rand()*55)}
  });
  const opts={map:map(albedo),roughness:.94,metalness:0};
  if(!software){
   const raster=fn=>map(sheet(n,ctx=>{
    let im=ctx.createImageData(n,n),a=im.data;
    for(let i=0;i<n*n;i++){const j=i*4;fn(i,j,a);a[j+3]=255}ctx.putImageData(im,0,0)
   }),false);
   opts.normalMap=raster((i,j,a)=>{a[j]=128+h[i]-h[(i+1)%h.length];a[j+1]=128+h[(i+n)%h.length]-h[i];a[j+2]=254});
   opts.aoMap=opts.roughnessMap=raster((i,j,a)=>{a[j]=p[i];a[j+1]=232+h[i]*1.1;a[j+2]=0})
  }
  mats[key]=new T.Material(opts)
 }
 mats.paint=new T.Material({roughness:.83});
 mats.steel=new T.Material({metalness:.32,roughness:.46});
 mats.glass=new T.Material({roughness:.21,metalness:.25,envMapIntensity:1.35});
 mats.interior=new T.Material({roughness:.39,emissive:'#ffbf70',emissiveIntensity:0});
 mats.lamp=new T.Material({emissive:'#ffcd80',emissiveIntensity:0});
 function put(g,m,color,x,y,z,w,h,d,ry=0,rx=0,rz=0,tier=0,align=null){
  const cell=Math.floor((x-180)/42),id=[g,m,tier,cell,filler].join('/');
  let batch=batches.get(id);
  if(!batch)batches.set(id,batch={g,m,cell,tier,filler,data:[]});
  temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');
  if(align)temp.quaternion.setFromUnitVectors(up,align);
  temp.updateMatrix();batch.data.push([temp.matrix.clone(),color])
 }
 function box(x,y,z,w,h,d,c,m='paint',tier=0,a=0){put('box',m,c,x,y,z,w,h,d,a,0,0,tier)}
 function rod(x,y,z,X,Y,Z,r,c,tier=0,m='paint'){
  dir.set(X-x,Y-y,Z-z);const l=dir.length();
  put('rod',m,c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,r,l,r,0,0,0,tier,dir.normalize())
 }
 mats.shade=new T.Basic({map:map(sheet(128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.81)');g.addColorStop(.64,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)
 })),transparent:true,depthWrite:false,opacity:.73});
 mats.shade.userData.contact=true;
 const stamp=(x,z,w,d,y=.18)=>put('leaf','shade','#201e1a',x,y,z,w,d,1,0,-pi/2);
 const metal='#393d3b',warm='#f6f2e6';
 const palettes=[['#dae5d4','#99b599','#b5cab1'],['#fbefd8','#d4b17c','#e5cba0'],['#f1f0e6','#c4c5a5','#d5d2b8']];
 const pattern=[0,0,2,1,1,2,0,2,1];
 for(const b of blocks){
  const n=b.number-495,[ivory,accent,side]=palettes[pattern[n]],flip=n%3===1;
  const C=Math.cos(b.a),S=Math.sin(b.a),D=b.d/2,half=b.w/2,roof=3.85+2.75*b.floors;
  const pos=(u,v)=>[b.x+C*u-S*(D+v),b.z+S*u+C*(D+v)];
  const B=(u,y,v,w,h,d,c,m='paint',l=0)=>{
   const [x,z]=pos(u,v);box(x,y,z,w,h,d,c,m,l,-b.a)
  };
  B(0,9.35,.024,b.w-.06,10.99,.041,accent,'wall');
  B(0,3.72,.48,b.w-.03,.27,1.24,side,'wall');
  B(0,3.53,-2.6,b.w-.1,.08,7.38,'#767168');
  B(0,roof+.45,.01,b.w-.03,.84,.22,ivory,'wall');
  B(0,roof+.926,.015,b.w+.02,.115,.36,warm);
  const band=flip?1.12:1.31;
  B(0,9.48,.09,band*2,11.45,.14,'#8a8776','wall');
  B(0,9.37,.185,band*1.67,10.9,.085,'#424848');
  B(0,3.26,.77,4.1,.21,2.7,'#cec9ad','wall');
  B(0,3.385,.77,4.2,.095,2.78,ivory);
  B(0,3.125,.78,3.92,.058,2.53,'#786d60');
  B(0,1.42,-3.87,2.56,2.66,.2,'#363330');
  for(let j=-2;j<=2;j++){
   let u=j*(half-1)*.5;
   B(u,1.86,-.5,.716,3.38,.726,'#c2bfb0','wall');
   B(u,.375,-.5,.736,.43,.747,'#75736b','wall');
   B(u,3.315,-.5,.738,.47,.74,'#9e9888','wall');
   let [x,z]=pos(u,-.49);stamp(x,z,2.12,2,.19)
  }
  B(0,.177,-6.64,b.w-.09,.01,12.91,'#60605b','pave');
  for(let k=-2;k<=2;k++)B(k*b.w*.18,.185,-2.05,.078,.009,4,'#b6b29e','paint',1);
  B(0,1.64,-3.91,4.02,2.96,.03,'#565550','wall');
  for(let k=0;k<4;k++){
   const h=3.85+k*2.75;
   B(0,h+.37,.47,band*2,.78,.88,ivory,'wall');
   B(0,h+2.69,.49,band*2,.12,.94,ivory);
   for(let j=0;j<8;j++)B(0,h+.93+.207*j,.43,band*1.64,.077,.15,'#828784','steel',1);
   for(const sign of [-1,1]){
    const balcony=sign*(band+1.08),bayW=half-band-2.2,bayZ=flip&&sign===1?.87:1.14;
    const narrow=(n===0||n===1||n===6)&&sign===-1;
    B(sign*band,h+1.38,.49,.17,2.76,.97,ivory,'wall');
    B(balcony,h+1.34,.084,2,2.64,.066,'#776e5d','wall');
    B(balcony,h+1.17,.131,1.56,2.08,.04,pick(['#353933','#41423d','#30444b']),'glass');
    B(balcony+sign*.14,h+1.17,.17,.052,2.11,.056,'#b2ada0','steel',1);
    B(balcony,h+.08,.76,2.22,.166,1.48,warm,'wall');
    B(balcony,h+2.62,.54,2.14,.16,1.05,'#aca28b','wall');
    B(balcony,h+1.15,1.423,2.05,.053,.059,metal,'steel');
    B(balcony,h+.28,1.423,2.05,.038,.04,metal,'steel',1);
    for(let j=-5;j<=5;j++)B(balcony+j*.2,h+.66,1.423,.029,1,.033,metal,'steel',Math.abs(j)===5?0:1);
    for(let j of [-1,1]){
     B(balcony+j,h+1.15,.81,.047,.05,1.29,metal,'steel');
     B(balcony+j,h+.66,1.06,.029,1,.033,metal,'steel',2)
    }
    if(rand()<.32){
     B(balcony+sign*.54,h+.33,1.17,.46,.32,.39,'#97563a','wall',1);
     for(let j=-1;j<=1;j++){
      let [x,z]=pos(balcony+sign*.54+j*.13,1.15);
      put('puff','paint',pick(['#445b28','#759138','#94a84f']),x,h+.53+rand()*.12,z,.18,.23,.19,0,.34,j*.45,1)
     }
    }
    if(rand()<.13)B(balcony,h+.855,1.47,.63,.67,.035,pick(['#627585','#986855','#bcb1a5']),'paint',2);
    const bx=sign*(half-bayW*.5-.03),wc=bx-sign*(narrow?.04:.44),ww=narrow?.43:1.43;
    const paint=narrow||flip&&sign<0?side:ivory;
    // A genuine opening between side cheeks, a lintel and a sill.
    B(bx,h+.438,bayZ/2,bayW,.875,bayZ,paint,'wall');
    B(bx,h+2.51,bayZ/2,bayW,.429,bayZ,paint,'wall');
    B(bx,h+2.737,bayZ/2,bayW,.025,bayZ,'#b4ae9d');
    for(let t of [-1,1]){
     let left=t<0?bx-bayW/2:wc+ww/2,right=t<0?wc-ww/2:bx+bayW/2;
     B((left+right)/2,h+1.586,bayZ/2,right-left,1.44,bayZ,paint,'wall')
    }
    const pane=bayZ-.24;
    B(wc,h+1.59,pane,ww+.012,1.46,.055,pick(['#35434a','#475759','#4e5657','#27373b','#67615b']),rand()<.28?'interior':'glass');
    B(wc,h+2.331,bayZ+.1,ww+.23,.087,.42,'#e1dcc9','wall');
    B(wc,h+.89,bayZ-.04,ww+.08,.073,.33,'#c3c1b5');
    if(!narrow){
     B(wc,h+1.59,pane+.05,.055,1.42,.058,'#b4b3a6','steel');
     for(let j=0;j<5;j++){
      B(wc,h+1.02+j*.247,pane+.112,ww,.025,.03,'#454849','steel',2);
      B(wc,h+.168+j*.14,bayZ+.011,ww,.021,.022,'#b7b6a7','paint',2)
     }
     if(rand()<.18){
      let ax=wc+sign*1.29;
      B(ax,h+1.03,bayZ+.17,.75,.49,.37,'#d3d1c7','wall',1);
      for(let j=0;j<5;j++)B(ax,h+.87+j*.078,bayZ+.361,.61,.033,.024,'#575a59','steel',2)
     }
    }
   }
  }
  for(let sign of [-1,1]){
   B(sign*(half-.14),9.34,1.2,.068,11,.074,'#9c9b8e','steel',1);
   B(sign*(half-2.09),roof+.283,.54,4.11,.56,1.29,ivory,'wall');
   B(sign*(half-2.09),roof+.613,.57,4.16,.105,1.38,warm);
   B(sign*band,roof+.31,.48,.19,.75,.97,ivory)
  }
  B(0,roof+.71,.477,band*2+.215,.19,1.09,ivory,'wall');
  if(n===5||n===6||n===0){
   const sign=n===5?1:-1;
   for(let k=0;k<4;k++)for(let offset of [-3.55,3.55]){
    const y=5.26+k*2.75;
    B(sign*(half+.22),y,offset-D,.11,1.45,1.49,'#384548','glass');
    B(sign*(half+.31),y,offset-D,.12,1.45,.068,'#acac9e','steel');
    for(let l=-2;l<=2;l++)B(sign*(half+.35),y+l*.24,offset-D,.043,.036,1.49,metal,'steel',1)
   }
  }
  if(!b.provisional){
   const key='plate'+n;
   mats[key]=new T.Material({map:map(sheet(256,c=>{
    c.fillStyle='#204439';c.fillRect(0,0,256,256);c.fillStyle='#fffee8';c.textAlign='center';c.scale(.72,1);c.font='bold 145px sans-serif';c.fillText(b.name,177,182,290)
   }))});
   B(0,3.3,2.195,1.6,.42,.04,'#ffffff',key)
  }
 }
 function strip(a,b,z,width,top,color,mat,size=6){
  const n=Math.ceil((b-a)/size);
  for(let j=0;j<n;j++)box(a+(j+.5)*(b-a)/n,top-.063,z,(b-a)/n+.002,.126,width,color,mat)
 }
 strip(184,352,396,8,.083,'#757576','road',8);
 for(const [a,b] of [[184,283.6],[296.4,352]]){
  strip(a,b,390.94,2.13,.173,'#cdc4b0','pave',3.4);
  strip(a,b,401.48,2.96,.173,'#d2c8b5','pave',3.5);
  strip(a,b,403.68,1.45,.145,'#887c50','wall',4);
  for(let side of [-1,1]){
   const n=Math.ceil((b-a)/1.04),z=396+side*4.07;
   strip(a,b,z-side*.246,.36,.092,'#898786','road',3);
   for(let k=0;k<n;k++)box(a+(k+.5)*(b-a)/n,.125,z,(b-a)/n-.024,.166,.182,pick(['#c6c1b4','#dbd5c6','#b0aa9b','#a6a397']),'wall');
   for(let x=a+5.5;x<b;x+=12.3){
    box(x,.104,z-side*.28,.7,.016,.286,'#393c3b','steel',1);
    for(let k=-4;k<=4;k++)box(x+k*.071,.118,z-side*.28,.027,.018,.265,'#777973','steel',1)
   }
   strip(a,b,396+side*3.48,.072,.091,'#c5bdab','pave',12)
  }
  for(let x=a+2;x<b-1.4;x+=6.8)box(x,.09,396,2.77,.01,.1,'#ded9c6','pave')
 }
 strip(283.6,296.4,401.95,3.92,.089,'#797777','road',8);
 strip(284,296,391,1.98,.086,'#757576','road',8);
 for(let i=0;i<11;i++)box(285.37+.925*i,.1,401.54,.47,.013,2.25,'#e4ddce','pave');
 for(let x of [198,348]){
  box(x,.114,396,.56,.06,7,'#524e49','road');
  for(let j=-3;j<=3;j++)box(x,.15,396+j,.45,.02,.46,'#e1c16e','wall')
 }
 for(let x of [284.55,295.45]){
  box(x,.34,394,.62,.52,.62,'#575a58','wall');box(x,1.72,394,.42,1.1,.42,'#e3dfd2','wall');
  box(x,2.32,394,.58,.14,.58,'#828378','steel');box(x,2.51,394,.29,.29,.29,'#e6dfca','lamp')
 }
 // Transparent cluster cards, crossed over a three-dimensional branching scaffold.
 filler=true;
 function crown(flower,palm){
  return sheet(512,ctx=>{
   ctx.lineCap='round';
   const twig=(x,y,X,Y,w,col)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()
   };
   if(palm){
    for(let i=0;i<87;i++){
     let u=i/86,x=14+u*480,y=338-Math.sin(pi*u)*225+u*64;
     if(i>0)twig(x-6,338-Math.sin(pi*(i-1)/86)*225+(i-1)/86*64,x,y,8-6*u,'#7a894e');
     for(let j of [-1,1]){
      let len=Math.sin(pi*u)**.52*(100+rand()*85);
      ctx.strokeStyle=pick(['#405325','#536e32','#72883a','#89984a']);ctx.lineWidth=rand()*4+3;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+35,y+j*len*.2,Math.min(507,x+len*.37),y+len*(j===1?1:.22));ctx.stroke()
     }
    }
    return
   }
   for(let i=0;i<51;i++){
    let a=rand()*pi*2,R=163*Math.sqrt(rand()),x=256+Math.sin(a)*R,y=268+Math.cos(a)*R;
    twig(252,363,x,y,2,'#3b4124');
    for(let j=0;j<11;j++){
     const b=rand()*pi*2,d=20+rand()*59,X=x+d*Math.sin(b),Y=y+d*Math.cos(b);
     twig(x,y,X,Y,1.1,'#58613d');
     const s=Math.max(80,Math.floor(233-93*Y/512+rand()*49-24));
     ctx.fillStyle='rgb('+s+','+s+','+Math.round(s*.92)+')';
     for(let k=1;k<7;k++)for(let t of [-1,1]){
      ctx.beginPath();ctx.ellipse(x+(X-x)*k/6+t*6*Math.cos(b),y+(Y-y)*k/6-t*6*Math.sin(b),4+rand()*3,1.6+rand()*2,-b+pi*.48+t*.85,0,2*pi);ctx.fill()
     }
     if(flower&&j===1)for(let f=0;f<8;f++){
      ctx.fillStyle=pick(['#fa9463','#ffd16b','#e77a59']);ctx.beginPath();ctx.arc(X+rand()*22-11,Y+rand()*16-8,4+rand()*4,0,7);ctx.fill()
     }
    }
   }
  })
 }
 for(const key of ['leaves','blossom','palm']){
  const atlas=crown(key==='blossom',key==='palm');
  mats[key]=new T.Material({map:map(atlas),side:T.Double,alphaTest:.415,roughness:.89});
  if(key==='leaves'){
   const penumbra=sheet(256,c=>{c.filter='blur(3px)';c.drawImage(atlas,0,0,256,256)});
   mats.dapple=new T.Basic({map:map(penumbra),transparent:true,depthWrite:false,opacity:.45,side:T.Double});
   mats.dapple.userData.contact=2
  }
 }
 const greens=['#768e43','#63843f','#98a75b','#718a51','#6f923e'];
 function tree(x,z,h,width,kind){
  let base=z>400?.14:.17,d=pick(['#574430','#706146','#594b3d']),b=h*.49,S=h*.025;
  const X=x+rand()*.4-.2,Z=z+rand()*.45-.225;
  rod(x,base,z,X,b,Z,S,d);rod(X,b,Z,x-.12,h*.86,z,S*.63,d);stamp(x,z,1.74,1.14,base+.037);
  if(kind==='palm'){
   for(let j=0;j<14;j++){
    const a=2.4*j,len=width*(.79+rand()*.32),q=j/14;
    put('leaf','palm',pick(['#e7efcd','#c9dfba','#fffddd']),x+Math.cos(a)*len*.46,h*.86+len*(.14+q*.125),z-Math.sin(a)*len*.46,len,len*.82,1,a,0,.67*q-.31)
   }
  }else for(let j=0;j<11;j++){
   const a=j*2.4,r=width*(.45+rand()*.46)*(1-.62*j/11);
   const cx=x+Math.sin(a)*r,cy=h*(.61+.35*j/11)+rand()*.22,cz=z+Math.cos(a)*r;
   const mx=(X+cx)*.5,my=(b+cy)*.5+.23,mz=(Z+cz)*.5;
   rod(X,b-.3+j*.06,Z,mx,my,mz,S*.42,d);rod(mx,my,mz,cx,cy,cz,S*.26,d,1);
   for(let k=0;k<3;k++){
    const size=width*(1.03+rand()*.56);
    put('leaf',kind,kind==='blossom'?pick(['#a3ae78','#bcc97a','#b9c58b']):pick(greens),cx,cy,cz,size,size*.93,1,a+k*1.22,rand()*.72-.36,rand()*1.3-.65,k===2?1:0)
   }
  }
  for(let j=0;j<3;j++){
   let px=x+h*.59+rand()*1.9-1,pz=z-h*.224+rand()*1.7-.85;
   put('leaf','dapple','#393832',px,pz>400?.182:pz>=392?.098:.178,pz,4.3,3.6,1,rand()*pi,-pi/2,0,j>1?1:0)
  }
 }
 function hedge(a,b,z,h,color){
  box((a+b)/2,.224,z,b-a,.14,.75,'#6c5b49','wall');
  const n=Math.ceil((b-a)/.57);
  for(let k=0;k<n;k++){
   let x=a+(b-a)*(k+.5)/n,y=.24+h*.44+rand()*.055;
   put('puff','paint',color[0],x,y,z,.46,h*.47,.31,rand(),0,.08);
   for(let side of [1,-1])put('leaf','leaves',color[1],x,y+.08,z+side*.34,1.24,h*1.96,1,rand()*.36,side*.12,rand()*.6,1)
  }
 }
 const citron=['#818d37','#c2c758'],red=['#743e34','#af6149'],privet=['#445a31','#809352'];
 for(const [i,{x}] of blocks.entries()){
  for(let side of [-1,1])hedge(x+side*4.49-2.69,x+side*4.49+2.69,391.38,.44,side<0?privet:i%2?citron:red);
  tree(x+(i%2?-5.35:4.89),391.27,4.7+rand()*1.92,1.59+rand()*.55,i===2||i===6?'palm':i%3?'leaves':'blossom')
 }
 for(let i=0;i<16;i++){
  const x=188+10.22*i+rand()*2;
  if(Math.abs(x-290)<8)continue;
  tree(x,403.61,5.7+rand()*2.2,1.8+rand()*.67,i%5===1?'palm':'leaves');
  hedge(x-3.72,x+3.72,403.75,.56,[citron,red,privet][i%3])
 }
 for(let x of [193,214,244,274,306,336]){
  const z=403.12;
  rod(x,.13,z,x,7.12,z,.087,'#878983',0,'steel');rod(x,.13,z,x,.88,z,.17,'#595d5a',0,'steel');
  for(let t of [-1,1]){
   rod(x,6.73,z,x+t*1.95,7.24,z,.046,'#696d6b',0,'steel');
   box(x+t*2.04,7.22,z,.7,.18,.28,'#505859','steel');
   box(x+t*2.04,7.112,z,.58,.055,.247,'#e1e1c8','lamp')
  }
 }
 for(const {g,m,tier,cell,data,filler} of batches.values()){
  const mesh=new T.Instanced(geos[g],mats[m],data.length);
  data.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c3.set(color))});
  mesh.computeBoundingSphere();mesh.castShadow=g==='box'&&tier<2&&m!=='road'&&m!=='pave'||m==='leaves'||g==='rod';
  mesh.receiveShadow=!mats[m].transparent;
  mesh.userData={...root.userData,confidence:filler?'filler':'photo-estimated'};
  root.add(mesh);ranges.push({mesh,tier,x:201+42*cell,m,filler})
 }
 batches.clear();
 const agents=[],vehicles=[];
 for(let i=0;i<6;i++){
  const npc=E.person(['#bc6950','#3a645a','#e9c893','#514d71','#f0e8cd','#b16068'][i],i);
  npc.root.scale.set(.78,.88,.78);npc.root.userData.confidence='filler';
  agents.push({npc,x:[214,223,258,266,316,335][i],z:400.62+(i%2)*1.42,sign:i%2?-1:1})
 }
 for(const [model,color,x] of [['auto','#38684e',246],['hatchback','#e4e2da',335],['scooter','#983a2d',186]]){
  const node=E.car(model,color);node.rotation.y=-pi/2;node.userData.confidence='filler';vehicles.push({node,x,v:4.4})
 }
 let lastPhase,baseLight;
 return (time,dt,on,grade)=>{
  root.visible=on;
  const phase=E.phase(),extras=scene.userData.extras;
  if(on&&lastPhase!==phase){
   lastPhase=phase;mats.interior.emissiveIntensity=phase==='night'?.83:phase==='evening'?.4:0;
   mats.lamp.emissiveIntensity=phase==='night'?1.85:phase==='evening'?.78:0;
   if(!software&&phase==='day'){baseLight=[sky.intensity,sun.intensity];sky.intensity=1.8;sun.intensity=2.67}
  }
  if(!on&&lastPhase){
   if(!software&&lastPhase==='day'&&phase==='day'&&baseLight)[sky.intensity,sun.intensity]=baseLight;
   lastPhase=null
  }
  if(on)for(const b of ranges){
   const d=Math.abs(b.x-camera.position.x);
   b.mesh.visible=(!b.filler||extras)&&(b.tier===0||b.tier===1&&d<(grade==='low'?36:62)||b.tier===2&&grade!=='low'&&d<(grade==='high'?53:28))&&
    !(b.m==='dapple'&&(phase!=='day'||!software&&grade==='high'))
  }
  for(let a of agents){
   let p=a.npc.root;a.npc.shadow.visible=p.visible=on&&extras;if(!p.visible)continue;
   const stop=Math.hypot(player.root.position.x-a.x,player.root.position.z-a.z)<1.55;
   if(!stop)a.x+=a.sign*dt*1.16;
   if(a.x>347||a.x<186)a.sign*=-1;
   p.position.set(a.x,.015,a.z);p.rotation.y=a.sign*pi/2;a.npc.update(time+a.z,!stop,0,false)
  }
  for(let a of vehicles){
   const ahead=a.x-player.root.position.x;
   const target=ahead>0&&ahead<9&&Math.abs(player.root.position.z-397.55)<2.25?0:Math.abs(a.x-290)<14?3.1:5.2;
   a.v+=(target-a.v)*Math.min(1,dt*4);a.x-=a.v*dt;if(a.x<163)a.x+=227;
   a.node.position.set(a.x,.115,397.55);a.node.visible=on&&extras&&!scene.userData.photo&&a.x>169&&a.x<383
  }
 }
};
