// Shukhobrishti typical plans, in game metres. The landing is on the
// right. Each strip describes a real part of the slab, including returns
// around the stair core. The same outlines drive walking and both maps.
export function apartment({a,h,bhk,unit,color,wall,door,room,part,prop,target,top,areas,slab}){
 function band(l,r,n,s){
  const x=(l+r)/2,z=(n+s)/2,w=r-l,d=s-n;
  slab.push({x,z,w,d});
  part(x,-.064,z,w,.128,d,'#e7deca','tile');
  part(x,3.52,z,w,.14,d,'#f4efe7');
 }
 const across=(l,r,z)=>wall((l+r)/2,z,r-l,.14);
 const along=(x,n,s,c)=>wall(x,(n+s)/2,.14,s-n,c);
 function opening(l,r,z,x,width=1.32){
  across(l,x-width/2,z);across(x+width/2,r,z);
  top(x,z,width,.14);
  for(const sign of [-1,1])part(x+sign*width/2,1.3,z,.066,2.6,.176,'#74533e','wood');
 }
 function sideDoor(x,n,s,z){
  along(x,n,z-.63);along(x,z+.63,s);
  top(x,z,.14,1.26);
  for(const sign of [-1,1])part(x,1.3,z+sign*.63,.176,2.6,.066,'#74533e','wood');
 }
 function windowBay(l,r,z){
  const x=(l+r)/2,w=Math.min(2.32,r-l-.72);
  across(l,x-w/2,z);across(x+w/2,r,z);
  part(x,.47,z,w,.94,.14,'#eee7da','wall',true);
  part(x,3,z,w,.9,.14,'#f7f3ed');
  part(x,1.74,z,w,1.62,.052,'#b0cacc','glass');
  for(const u of [-.5,0,.5])part(x+u*w,1.74,z,.046,1.66,.13,'#536067');
  for(const y of [.94,2.2,2.55])part(x,y,z,w,.048,.13,'#536067');
  part(x,.91,z,w+.13,.07,.29,'#bcae9d','stone')
 }
 function bedroom(id,l,r,n,s,side=false){
  const x=(l+r)/2,entry=l+1.2;
  if(!side)opening(l,r,n,entry);
  windowBay(l,r,s);
  room('Bedroom '+id,x,(n+s)/2,r-l,s-n,entry,n+.81,Math.PI);
  prop('bed',r-1.24,s-1.39,1.85,2.21,Math.PI);
  target('bed','Sleep in bed',r-1.47,s-3.01,0,id);
  const study=id===3;
  prop(study?'desk':'wardrobe',l+.68,s-.65,.92,.73);
  target(study?'desk':'wardrobe',study?'Sit & work':'Change outfit',l+.86,s-1.78,Math.PI,id);
 }
 function balcony(l,r,n,s){
  const x=(l+r)/2,w=r-l;
  opening(l,r,n,x,w-.44);
  room('Balcony',x,(n+s)/2,w,s-n,x,(n+s)/2,Math.PI);
  part(x,.19,s,w,.38,.14,'#d1bc9e','paint',true);
  for(let i=l+.12;i<r;i+=.145)part(i,.74,s,.03,.74,.041,'#414648');
  for(const y of [.42,1.12])part(x,y,s,w,.055,.089,'#414648');
 }
 function kitchen(l,r,n,s){
  const x=(l+r)/2;
  windowBay(l,r,n);opening(l,r,s,r-1.17,1.57);
  room('Kitchen',x,(n+s)/2,r-l,s-n,r-1.17,s-.69);
  prop('kitchen',x,n+.5,r-l-.43,.78);
  target('kitchen','Make chai',x,n+1.59);
 }
 function bath(l,r,n,s,id,title,side=false){
  const x=(l+r)/2;
  across(l,bhk===1?-3.13:r,n);
  part(x,2.52,n+.08,1.08,.5,.06,'#b7c4c3','glass');
  if(side){across(l,r,s);sideDoor(r,n,s,(s+n)/2)}
  else opening(l,r,s,x,1.11);
  room(title,x,(s+n)/2,r-l,s-n,side?r-.72:x,s-.72);
  prop(bhk===2&&id===2?'shower':'bath',side?l+.68:x,n+.6,.68,.88,Math.PI);
  target('bath',bhk===2&&id===2?'Shower':'Freshen up',side?l+.76:x,n+1.56,0,id);
 }
 function living(l,r,n,s,seat){
  const x=(l+r)/2;
  room('Hall',x,(n+s)/2,r-l,s-n,x,(n+s)/2,Math.PI/2);
  prop('sofa',r-.66,seat,.96,2.43,-Math.PI/2);
  target('sofa','Sit on sofa',r-1.72,seat,Math.PI/2)
 }
 function dining(x,z){
  prop('table',x,z,1.03,1.41);
  target('desk','Dining table',x+1.08,z,-Math.PI/2)
 }
 function entrance(x,z){
  door(x,z,2,'Landing','back',unit);
  return {x:x-1.58,z,yaw:bhk===1?-Math.PI*.94:Math.PI*.77}
 }
 if(bhk===1){
  // Spandan — kitchenette projects into the recess beside the lobby.
  band(-3.13,.82,-h,-2.58);band(-a,a,-2.58,3.04);band(-a,2.52,3.04,h);
  along(-3.13,-h,-2.58);along(.82,-h,-2.58);
  across(.82,a,-2.58);along(a,-2.58,3.04,color);
  along(-a,-2.58,h);across(-1.64,.16,-.2);
  kitchen(-3.13,.82,-h,-2.58);
  bath(-a,-1.64,-2.58,-.2,1,'Bath',true);
  sideDoor(.16,-.2,h,.94);bedroom(1,-a,.16,-.2,h,true);
  living(.16,a,-2.58,3.04,.66);
  dining(1.41,-1.34);
  balcony(.16,2.52,3.04,h);
  along(2.52,3.04,h);windowBay(2.52,a,3.04);
  return entrance(.82,-3.76)
 }
 if(bhk===2){
  // Sparsh — independent WC and toilet, two staggered bedroom bays.
  band(-1.41,a,-h,-3.13);band(-a,a,-3.13,3.92);band(-1.41,3.17,3.92,h);
  along(-1.41,-h,-3.13);along(a,-h,3.92,color);along(-a,-3.13,3.92);
  kitchen(-1.41,2.32,-h,-2.88);
  along(2.32,-h,-2.88);across(2.32,a,-h);
  bath(-a,-4.1,-3.13,-.88,1,'WC');
  bath(-4.1,-1.41,-3.13,-.88,2,'Bath');
  along(-4.1,-3.13,-.88);along(-1.41,-3.13,-.88);
  along(-1.41,.51,h);along(3.17,1.16,h);
  bedroom(1,-a,-1.41,.51,3.92);
  bedroom(2,-1.41,3.17,1.16,h);
  balcony(3.17,a,1.16,3.92);
  living(2.32,a,-h,1.16,-.97);
  dining(1.53,-.84);
  areas.push({name:'Passage',x:-3.8,z:-.18,w:4.79,d:1.39});
  return entrance(a,-3.79)
 }
 // Spriha — the baths end short of the kitchen on the service side.
 band(-3.45,a,-h,-3.39);band(-a,a,-3.39,h);
 along(-a,-3.39,h);along(a,-h,h,color);
 bath(-a,-5.51,-3.39,-1.23,1,'Bath 1');
 bath(-5.51,-3.45,-3.39,-1.23,2,'Bath 2');
 along(-5.51,-3.39,-1.23);along(-3.45,-h,-1.23);
 kitchen(-3.45,.66,-h,-2.86);
 along(.66,-h,-2.86);windowBay(.66,a,-h);
 for(const x of [-3.37,.53,3.35])along(x,1,h);
 bedroom(1,-a,-3.37,1,h);bedroom(3,-3.37,.53,1,h);bedroom(2,3.35,a,1,h);
 balcony(.53,3.35,2.68,h);
 living(3.35,a,-h,1,-1.59);
 room('Dining',2,-1.73,2.7,5.46,2.06,-.27);
 dining(1.95,-2.16);
 areas.push({name:'Passage',x:-3.58,z:-.1,w:8.23,d:2.2});
 return entrance(a,-4.27)
}
