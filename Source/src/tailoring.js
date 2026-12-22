import * as T from 'three';

// Ring profiles in the local axes of the animation rig. The fourth coordinate
// moves the centreline, e.g. from the heel to the ball of the foot.
const patterns=new Map();
export function contour(parent,material,rows,n=16){
 const key=JSON.stringify([rows,n]);
 if(!patterns.has(key)){
  const points=[],indices=[];
  for(let i=0;i<rows.length;i++){
   const [y,w,d,z=0]=rows[i];
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n;
    points.push(w*Math.sin(a),y,z+d*Math.cos(a));
    const k=i*n+j,l=i*n+(j+1)%n;
    if(i)indices.push(k-n,l-n,k,k,l-n,l);
   }
  }
  const last=points.length/3-n;
  for(let j=1;j<n-1;j++)indices.push(0,j+1,j,last,last+j,last+j+1);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  patterns.set(key,geo);
 }
 const o=new T.Mesh(patterns.get(key),material);parent.add(o);return o;
}

export function portrait({head,skinM,hair,ink,white,paint,round}){
 contour(head,skinM,[
  [.005,.11,.15,.20],[.035,.21,.25,.14],[.13,.322,.343,.078],
  [.28,.388,.415,.035],[.40,.421,.45,.016],[.5,.419,.459],
  [.63,.428,.466],[.74,.41,.441],[.85,.33,.358],[.92,.18,.2]
 ],28);
 const lip=paint('#764038',.75),iris=paint('#623823',.39),glint=paint('#ffffff');
 glint.emissive.set('#b9bfc2');
 const eyes=[];
 for(const s of [-1,1]){
  round(skinM,[s*.417,.372,.004],[.124,.228,.127],head).rotation.z=-s*.17;
  const eye=new T.Group();eye.position.set(s*.17,.448,.412);eye.rotation.y=s*.38;head.add(eye);
  round(white,[0,0,0],[.166,.077,.052],eye);
  round(iris,[-s*.009,0,.022],[.081,.078,.025],eye);
  round(ink,[-s*.009,0,.034],[.047,.057,.012],eye);
  round(glint,[.008,.016,.042],[.019,.019,.011],eye);
  round(hair,[0,.038,.015],[.178,.014,.024],eye).rotation.z=s*.075;
  eyes.push(eye);
  const brow=round(hair,[s*.178,.535,.418],[.226,.038,.041],head);
  brow.rotation.order='YXZ';brow.rotation.y=s*.42;brow.rotation.z=-s*.085;
 }
 contour(head,skinM,[[.265,.035,.035,.44],[.29,.078,.06,.462],[.333,.056,.068,.468],[.49,.032,.035,.433]],12);
 const mouths=[.22,.02,.38].map((curve,i)=>{
  const g=new T.Group();head.add(g);
  for(const s of [-1,1]){
   const o=round(lip,[s*.049,.177,.429],[.131,i===2?.035:.023,.026],g);
   o.rotation.order='YXZ';o.rotation.y=s*.19;o.rotation.z=curve*s;
  }
  if(i===2)round(white,[0,.17,.44],[.158,.032,.022],g);
  return g;
 });
 return {mouths,blink(t){
  const cycle=(t+head.id*.017)%4.35;
  for(const eye of eyes)eye.scale.y=Math.min(1,.09+Math.abs(cycle-.091)*11);
 }};
}
