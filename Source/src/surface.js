import {finish as photo, pbr as unrealSet} from './finishes.js';
// Local, seamless noise tile in world coordinates: no network texture dependencies.
import * as T from 'three';
import textures from './tiles.json' with {type:'json'};
const swatches={};
function sample(key){
 if(typeof document==='undefined')return noise();
 if(!swatches[key]){
  const t=new T.TextureLoader().load(textures[key]);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  // Sample values represent relative surface variation, not display colour.
  t.colorSpace=T.NoColorSpace;swatches[key]=t
 }
 return swatches[key]
}
let grain;
function noise(){
 if(!grain){
  const bytes=new Uint8Array(128*128);let seed=9173;
  for(let i=0;i<bytes.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;bytes[i]=seed>>>24}
  grain=new T.DataTexture(bytes,128,128,T.RedFormat);grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;grain.needsUpdate=true;
 }
 return grain;
}
let blades;
function cutGrass(){
 if(typeof document==='undefined')return noise();
 if(blades)return blades;
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const g=cv.getContext('2d');g.fillStyle='#828282';g.fillRect(0,0,512,512);
 let seed=1139;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<33000;i++){
  const x=r()*512,y=r()*512,theta=r()*6.283+.71*Math.sin(.09*x),s=4+r()*10;
  const a=Math.cos(theta),b=Math.sin(theta),t=.4+r()*.92;
  const lum=24+r()*51;
  g.fillStyle='hsl(0,0%,'+lum+'%)';g.beginPath();g.moveTo(x-b*t,y+a*t);g.lineTo(x+b*t,y-a*t);g.lineTo(x+a*s,y+b*s);g.fill()
 }
 blades=new T.CanvasTexture(cv);blades.anisotropy=4;blades.wrapS=blades.wrapT=T.RepeatWrapping;return blades
}
export function stoneFinish(mat){
 mat.customProgramCacheKey=()=> 'kerb';
 mat.onBeforeCompile=s=>{
  s.uniforms.surfTile={value:sample('concrete_floor_worn_001')};
  s.vertexShader='varying vec3 surfaceP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceP=(instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform sampler2D surfTile; varying vec3 surfaceP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 st=surfaceP.xz+surfaceP.y;
   float pores=texture2D(surfTile,st*.72).r-.34;
   diffuseColor.rgb*=clamp(.92+5.5*pores,.34,1.31);
  `)
 }
}
export function surface(material,color,foliage,scene){
 material.userData.configured=true;
 const water=color==='#2f5a54',lawn=color==='#86ac60',ground=lawn||color==='#637485'||color==='#919a97';
 const concrete=color==='#aba596'||color==='#bdbeb9'||color==='#d6bc93'||color==='#d3bf9c'||color==='#c7b393'||color==='#c9c2b5';
 const glass=material.userData.glazing;
 const shade=color==='#537845',garage=color==='#747e7e',road=color==='#637485';
 const wet=scene.userData.wet??={value:0};
 const dusk=scene.userData.dusk??={value:0};
 if(shade){
  material.customProgramCacheKey=()=> 'shade';
  material.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 lawnUV;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lawnUV=position.xz;');
   s.fragmentShader='varying vec2 lawnUV;\n'+s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a*=.83*(1.-smoothstep(.045,.5,length(lawnUV)));');
  };return;
 }
 if(glass){material.roughness=.27;material.metalness=.17}
 const finish=!ground&&!water&&!foliage;
 const clock=scene.userData.wind??={value:0};
 if(water){material.roughness=.29;material.metalness=.18}
 material.customProgramCacheKey=()=>[water,ground,lawn,foliage,glass,garage,road,concrete].join(':');
 material.onBeforeCompile=s=>{
  s.uniforms.wet=wet;s.uniforms.dusk=dusk;
  if(glass){
   s.vertexShader='uniform float dusk; varying vec3 paneRay; varying vec3 windowUV;varying float flatSeed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 uvW=vec2(abs(normal.x)>.5?position.z+.5:position.x+.5,position.y+.5);
    float panels=length(instanceMatrix[0].xyz)>4.1?4.:2.;
    windowUV=vec3(uvW.x*panels,uvW.y,panels);
    vec3 towardEye=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;
    vec3 horizontal=normalize(abs(normal.x)>.5?instanceMatrix[2].xyz:instanceMatrix[0].xyz);
    paneRay=vec3(dot(towardEye,horizontal),towardEye.y,abs(dot(towardEye,cross(horizontal,vec3(0.,1.,0.)))));
    flatSeed=fract(dot(instanceMatrix[3].xyz,vec3(.083,.377,.137)));
   `);
   s.fragmentShader='uniform float dusk; varying vec3 paneRay; varying vec3 windowUV;varying float flatSeed;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float heightW=windowUV.y;
    float curtain=step(.64,flatSeed)*smoothstep(.14,.18,abs(fract(windowUV.x/windowUV.z)-.5));
    float mullion=1.-smoothstep(.016,.034,min(fract(windowUV.x),1.-fract(windowUV.x)));
    float border=max(mullion,1.-smoothstep(.018,.045,min(heightW,1.-heightW)));
    vec3 cool=diffuseColor.rgb*(.63+heightW*.67+flatSeed*.34);
    // View-dependent interior recess, side walls and blind slats behind the glass.
    vec2 front=vec2(windowUV.x/windowUV.z,heightW);
    vec2 rear=front-paneRay.xy/max(paneRay.z,.65)*vec2(.23,.42);
    vec2 edge=min(rear,1.-rear);
    float backWall=smoothstep(0.,.025,min(edge.x,edge.y));
    float slats=step(.41,flatSeed)*step(flatSeed,.63)*step(.56,front.y)*smoothstep(.68,.84,fract(front.y*16.));
    float cornice=1.-smoothstep(.012,.035,abs(rear.y-.84));
    float silk=.54+.18*cos(windowUV.x*32.+flatSeed*10.);
    float reflectance=pow(1.-clamp(paneRay.z/length(paneRay),0.,1.),3.);
    float skyBand=smoothstep(-.12,.06,normalize(paneRay).y+.1*sin(flatSeed*60.));
    cool=mix(cool*.64,cool*1.22,backWall)*(.72+.28*smoothstep(0.,.3,rear.y));
    cool=mix(cool,vec3(.45,.59,.69),(.11+reflectance*.46)*skyBand*(1.-dusk*.89));
    float grille=step(.79,flatSeed)*step(front.y,.77)*max(step(.935,fract(front.y*6.)),step(.935,fract(front.x*7.)));
    cool+=vec3(.09,.076,.054)*(slats+cornice*backWall);
    cool*=1.-.53*grille;
    totalEmissiveRadiance*=(.31+.69*backWall)*(.82+flatSeed*.28)*(1.-slats*.6);
    vec3 glassCol=mix(cool,vec3(.44,.36,.28)*silk,curtain*.63);
    diffuseColor.rgb=mix(glassCol,vec3(.052,.067,.07),border)*(.66+.34*smoothstep(.0,.18,1.-heightW));
    totalEmissiveRadiance*=mix(vec3(.89,.72,.61),vec3(.81,.94,1.),flatSeed)*(.41+.58*heightW)*(1.-border)*mix(1.,silk,curtain);
   `);
   return;
  }
  if(road||finish||lawn)s.uniforms.surfTile={value:lawn?cutGrass():sample(road?'asphalt_02':'concrete_floor_worn_001')};
  if(road||lawn||finish){
   const key=road?'asphalt_02':lawn?'grass_ground':'grey_plaster';
   const set=unrealSet(key);
   s.uniforms.surfacePhoto={value:set.map};
   s.uniforms.unrealNorm={value:set.normalMap||set.map};
   s.uniforms.unrealRough={value:set.roughnessMap||set.map};
  }
  s.uniforms.clock=clock;s.uniforms.grain={value:noise()};
  s.vertexShader='varying vec3 localPos;varying vec2 extent; uniform float clock; varying vec3 parkPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   // Polygon batches are ordinary Mesh objects. Only InstancedMesh defines
   // instanceMatrix; compiling the latter path for both made whole blocks vanish.
   #ifdef USE_INSTANCING
    mat4 placement = modelMatrix * instanceMatrix;
   #else
    mat4 placement = modelMatrix;
   #endif
   vec3 obj=(placement * vec4(transformed,1.)).xyz;
   parkPos=obj;localPos=position;extent=vec2(length(placement[0].xyz),length(placement[2].xyz));
   ${foliage?'transformed.x += 0.022 * smoothstep(2.5,5.,obj.y)*sin(1.6*clock+obj.x*.52+obj.z*.38);':''}
  `);
  s.fragmentShader='varying vec3 localPos;varying vec2 extent;uniform float wet;uniform float dusk;uniform float clock;uniform sampler2D surfacePhoto;uniform sampler2D unrealNorm;uniform sampler2D unrealRough;uniform sampler2D surfTile;uniform sampler2D grain;varying vec3 parkPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvPark=parkPos.xz + parkPos.y*vec2(.5,.68);
    ${finish?`
      vec2 facade=vec2(parkPos.x+parkPos.z,parkPos.y);
      vec2 finishUV=abs(localPos.y)>.49999?parkPos.xz:facade;
      float plaster=texture2D(surfacePhoto,finishUV*.28).g;
      diffuseColor.rgb*=clamp(.78+.96*plaster,.73,1.32);
      float streak=texture2D(grain,facade*vec2(.021,.0016)).r-.5;
      float grime=texture2D(grain,uvPark*.16).r-.5;
      float damp=1.-smoothstep(0.,1.14,parkPos.y);
      float runoff=texture2D(grain,facade*vec2(.082,.0026)).r;
      float concreteGrain=texture2D(surfTile,uvPark*.27).r-.335;
      float pits=texture2D(surfTile,uvPark*.87).r-.34;
      float apron=smoothstep(.025,.055,parkPos.y)*(1.-smoothstep(.23,.36,parkPos.y));
      concreteGrain+=pits*.67;
      diffuseColor.rgb*=1.-damp*.13*(1.-apron);
      float seam=fract((parkPos.y-3.85)/2.75);
      float weathering=(1.-smoothstep(0.,.38,1.-seam))*smoothstep(.47,.89,runoff);
      diffuseColor.rgb*=.955+.115*streak+.087*grime-.26*damp-.172*weathering;
      diffuseColor.rgb*=clamp(1.+concreteGrain*${concrete||garage?'3.55':'1.07'},.46,1.32);
      ${concrete?`
        vec2 panels=fract(parkPos.xz*vec2(.32,.38));
        vec2 joint=min(panels,1.-panels);
        float line=1.-smoothstep(.0,.005,min(joint.x,joint.y));
        float ao=1.-smoothstep(.0,.036,min(.5-abs(localPos.x),.5-abs(localPos.z)));
        diffuseColor.rgb*=(1.-.25*line)*(1.-ao*.31);
        diffuseColor.rgb*=.91+.23*grime+.36*pits;
       `:''}
      ${garage?`
       vec2 distToEdge=.5-abs(localPos.xz);
       float occlusion=smoothstep(0.,.36,min(distToEdge.x*2.,distToEdge.y));
       diffuseColor.rgb*=.89-.52*occlusion;
       diffuseColor.rgb+=vec3(.44,.26,.11)*dusk*max(0.,1.-length((abs(localPos.xz)-vec2(.24,.24))*6.));
      `:''}
    `:''}
    float specks=texture2D(grain,uvPark*.19).r-.5;
    float patches=texture2D(grain,uvPark*.002).r-.5;
    ${road?`
     vec2 asphalt=parkPos.xz;
     float puddles=smoothstep(.44,.66,texture2D(grain,asphalt*.0017).r*.71+texture2D(grain,asphalt*.013).r*.29)*wet;
     float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),2.);
     vec2 nt=asphalt*.00146;
     vec2 drift=vec2(texture2D(grain,nt).r,texture2D(grain,nt+vec2(.292,.173)).r);
     float leach=texture2D(grain,asphalt*.0073).r;
     float grit=texture2D(surfTile,asphalt*.118+drift*.117).r;
     float aggregate=texture2D(surfTile,mat2(.73,.68,-.68,.73)*asphalt*.321).r;
     float grainFine=texture2D(surfTile,asphalt*.81).r;
     float distress=smoothstep(.15,.64,drift.x+.11*leach);
     float variation=clamp(1.+(grit-.347)*(1.8*distress+.47)+(aggregate-.347)*1.15+(grainFine-.345)*.74,.34,1.65);
     float width=extent.y;
     float verge=(.5-abs(localPos.z))*width;
     float stripe=(abs(localPos.z)-.205)*min(width,9.)+.12*(drift.x-.5);
     float path=1.-smoothstep(.03,.53,abs(stripe));
     float dirt=1.-smoothstep(.0,.78,verge+.16*(leach-.5)+.092*specks);
     float gutter=1.-smoothstep(.0,.18,verge);
     float polish=clamp(path*.41+.7*leach,0.,1.);
     vec3 warm=vec3(.19,.185,.175);
     vec3 cool=vec3(.165,.168,.172);
     diffuseColor.rgb=mix(cool,warm,drift.y)*variation;
     // Subtle asphalt repair patches & hairline tar cracks for lived-in Kolkata road realism
     float patchMask=smoothstep(.66,.72,texture2D(grain,asphalt*.011+vec2(.31,.17)).r);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.132,.135)*variation,patchMask*.34);
     float crackNoise=abs(texture2D(grain,asphalt*.082+drift*.05).r-.5);
     float crackLine=(1.-smoothstep(.0,.012,crackNoise))*smoothstep(.54,.68,distress);
     diffuseColor.rgb*=1.-crackLine*.35;
     diffuseColor.rgb*=.97+.18*specks+.25*patches+.18*(leach-.5)-.24*puddles-.045*path;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.17)*variation,dirt*(.06+leach*.12));
     diffuseColor.rgb*=1.-.22*gutter;
     float aggregatePhoto=texture2D(surfacePhoto,asphalt*.217+drift*.063).g;
     float relief=.0048*grit+.0028*aggregate+.0015*grainFine+.004*aggregatePhoto;
     diffuseColor.rgb*=clamp(.72+3.6*aggregatePhoto,.68,1.35);
     diffuseColor.rgb+=mix(vec3(.27,.36,.46),vec3(.06,.10,.18),dusk)*puddles*(.28+.72*grazing);
    `:''}
    ${lawn?`
      float herb=texture2D(grain,parkPos.xz*vec2(.4,.21)).r;
      float soil=texture2D(grain,parkPos.xz*.009).r;
      float grass=texture2D(surfTile,parkPos.xz*.38).r;
      float fine=texture2D(surfTile,parkPos.zx*.65).r;
      diffuseColor.rgb*=.99+.62*(fine-.5);
      float groundDetail=texture2D(surfacePhoto,parkPos.xz*.216).g;
      diffuseColor.rgb*=clamp(.66+3.1*groundDetail,.68,1.38);
      float faded=smoothstep(.42,.9,soil+.36*patches);
      diffuseColor.rgb*=mix(vec3(.44,.56,.34),vec3(.58,.58,.40),faded)*(.82+herb*.24+.28*patches+.85*(grass-.5));
    `:''}
    ${water?`
      // Tranquil natural Bengal pond water with subtle wind ripples and soft sky reflection
      float rA=texture2D(grain,uvPark*vec2(.046,.19)+vec2(clock*.014,clock*.026)).r;
      float rB=texture2D(grain,uvPark*vec2(.13,-.07)+vec2(-clock*.019,clock*.012)).r;
      float ripple=(rA*.58+rB*.42);
      float glint=smoothstep(.72,.92,ripple)*(.35+.55*sin(parkPos.x*.7+parkPos.z*1.1+clock*1.4));
      float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),3.0);
      vec3 deepCol=mix(vec3(.14,.25,.22),vec3(.22,.35,.30),ripple);
      vec3 skyRefl=mix(vec3(.54,.68,.78),vec3(.10,.15,.24),dusk);
      vec3 waterCol=mix(deepCol*(.78+patches*.28),skyRefl,clamp(fresnel*.55+.08,0.,1.));
      diffuseColor.rgb=mix(waterCol,mix(vec3(.92,.95,.90),vec3(.45,.56,.72),dusk),glint*.22);
    ` :finish?'':`diffuseColor.rgb*=1.+specks*${foliage?'.37':'.29'}+patches*${lawn?'.32':'.13'};`}
  `);
  if(road||concrete||garage)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // Blend Unreal Engine 5.9 real PBR normal map micro-detail in world coordinates
    vec2 ueUV=${road?'parkPos.xz*.22':'(abs(localPos.y)>.49999?parkPos.xz:vec2(parkPos.x+parkPos.z,parkPos.y))*.28'};
    vec3 ueN=texture2D(unrealNorm,ueUV).xyz*2.-1.;
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 r1=cross(dy,normal),r2=cross(normal,dx);
    float det=dot(dx,r1);
    vec2 gradient=vec2(dFdx(${road?'relief':'concreteGrain*.0043'}),dFdy(${road?'relief':'concreteGrain*.0043'}))+ueN.xy*${road?'.012':'.008'};
    normal=normalize(normal-(gradient.x*r1+gradient.y*r2)*sign(det)/max(.000001,abs(det)));
  `);
  if(road||concrete||garage)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 ueRUV=${road?'parkPos.xz*.22':'(abs(localPos.y)>.49999?parkPos.xz:vec2(parkPos.x+parkPos.z,parkPos.y))*.28'};
   float ueR=texture2D(unrealRough,ueRUV).r;
   roughnessFactor=clamp(mix(.82+${road?'(grit-.34)*.86-puddles*.52-.21*polish':'concreteGrain*.88-wet*.14'},ueR,.45),.22,1.);
  `);
 }
}
