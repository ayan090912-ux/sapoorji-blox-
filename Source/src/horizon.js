import * as T from 'three';
// The dome is camera-relative. Sky, fog and directional light share a horizon colour.
const looks={
 day:['#3d88db','#c9e4f7','#fff7e4',[-.58,.76,.22]],
 evening:['#2e3c78','#ff9d62','#ffd89e',[-.96,.23,.18]],
 night:['#08132b','#2f4972','#dcebff',[-.92,.39,-.19]]
};
export function skyline(scene,software){
 if(software)return {phase(){},move(){}};
 const wind=scene.userData.wind??={value:0};
 const uniforms={zenith:{value:new T.Color()},rim:{value:new T.Color()},disk:{value:new T.Color()},solar:{value:new T.Vector3()},wind,night:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(239,32,18),new T.ShaderMaterial({
   uniforms,depthWrite:false,side:T.BackSide,toneMapped:false,
   vertexShader:`varying vec3 ray;
    void main(){
     ray=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec3 ray;
    uniform vec3 zenith, rim, disk, solar;
    uniform float wind,night;
    float hash(vec2 p){
     vec3 t=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
     t+=dot(t,t.yzx+33.33);
     return fract((t.x+t.y)*t.z);
    }
    float noise(vec2 p){
     vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 a=floor(p);
     return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
    }
    void main(){
     vec3 d=normalize(ray);
     float alt=max(0.,d.y),s=max(0.,dot(d,solar));
     vec3 col=mix(rim,zenith,1.-exp(-3.6*alt));
     vec2 p=d.xz/(.055+alt)*2.1+vec2(.004*wind,0.);
     float cloud=.59*noise(p)+.25*noise(p*2.3)+.115*noise(p*5.4)+.045*noise(p*11.);
     float density=smoothstep(.49,.77,cloud)*smoothstep(.025,.16,alt);
     vec2 stars=d.xz/(.21+alt)*242.;
     float star=step(.997,hash(floor(stars)))*(1.-smoothstep(.0,.28,length(fract(stars)-.5)));
     col+=night*star*smoothstep(.05,.4,alt)*.56;
     col=mix(col,mix(disk,vec3(1.),.68)*mix(.94,.11,night),density*.44);
     col+=disk*(pow(s,9.)*.16+pow(s,210.)*.68)*mix(1.,.26,night);
     col=mix(col,disk,smoothstep(.99962,.99976,s));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-200;scene.add(sky);
 const phase=t=>{
  const [top,rim,sun,dir]=looks[t];
  uniforms.zenith.value.set(top);uniforms.rim.value.set(rim);uniforms.disk.value.set(sun);
  uniforms.solar.value.fromArray(dir).normalize();uniforms.night.value=t==='night'?1:0;
  scene.fog.color.set(rim);
 };
 phase('day');
 return {phase,move:p=>sky.position.copy(p)};
}
