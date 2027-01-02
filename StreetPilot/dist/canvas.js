// WebGL-free renderer for the game's scene graph. Reuse the original camera,
// streamed geometry, landmark transforms, joints, colors, and instance buffers.
window.cityCanvas = Base => class extends Base {
  constructor(canvas) {
    super(canvas);
    this.cells = new WeakMap();
    this.textures = new WeakMap();
    this.target = document.createElement('canvas');
    this.paint = this.target.getContext('2d',{alpha:false});
    this.table = new Uint8Array(4096);
    for(let i=0;i<4096;i++)this.table[i]=Math.round(255*Math.pow(i/4095,1/2.2));
    this.tmp = new Float32Array(10000);
  }
  texture(map) {
    const img=map?.image;
    if (!img || !img.width || !img.height) return null;
    if(this.textures.has(img))return this.textures.get(img);
    try{
      const t=document.createElement('canvas'),s=Math.min(1,1024/Math.max(img.width,img.height));
      t.width=Math.max(1,Math.round(img.width*s));t.height=Math.max(1,Math.round(img.height*s));
      const ctx=t.getContext('2d');ctx.drawImage(img,0,0,t.width,t.height);
      const result={w:t.width,h:t.height,buf:ctx.getImageData(0,0,t.width,t.height).data,flip:map.flipY};
      this.textures.set(img,result);return result;
    }catch{this.textures.set(img,null);return null}
  }
  render(scene,camera){
    if(!scene.userData.software || !camera.isPerspectiveCamera)return super.render(scene,camera);
    const now=performance.now();
    if(now-this.last < (scene.userData.rest ? 95:36))return;
    this.last=now;
    const pilot=scene.userData.street&&camera.position.y<28,tier=scene.userData.grade;
    const still=scene.userData.photo||scene.userData.rest;
    const budget=pilot?(tier==="low"?280000:tier==="medium"?520000:940000):490000;
    const scale=Math.min(1,Math.sqrt(budget*(still||!pilot?1:tier==="low"?.42:tier==="medium"?.47:.56)/(this.W*this.H)));
    const w=Math.max(1,Math.round(this.W*scale)),h=Math.max(1,Math.round(this.H*scale));
    if(this.w!==w||this.h!==h){
      this.w=this.target.width=w;this.h=this.target.height=h;
      this.image=this.paint.createImageData(w,h);
      this.rgba=new Uint32Array(this.image.data.buffer);
      this.z=new Float32Array(w*h);
    }
    this.z.fill(0);
    camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
    const projection=camera.projectionMatrix.elements,view=camera.matrixWorldInverse;
    this.cx=w*(1-projection[8])*.5;this.cy=h*(1+projection[9])*.5;
    this.f=h*.5*projection[5];this.far=Math.max(425,Math.min(1500,camera.position.y*3.1));
    this.level=scene.userData.lightLevel||0;
    if(pilot)this.far=tier==="low"?92:tier==="medium"?115:185;
    this.local=!!scene.userData.district;
    const focus=pilot&&!scene.userData.photo;this.moving=focus&&!still;
    const night=this.level>.78,evening=this.level&&!night;
    this.haze=night?[50,66,95]:evening?[255,204,162]:[212,230,239];
    this.tint=night?[.37,.47,.63]:evening?[1,.85,.72]:[1,1,.98];
    const sky=night?[10,22,54]:evening?[106,121,176]:[64,146,217],ground=night?[39,54,58]:evening?[151,132,84]:[141,161,102];
    if(this.local&&!night&&!evening){
      this.haze=[221,224,212];this.tint=[1.06,1.025,.975];
      sky.splice(0,3,89,145,189)
    }
    const up=view.elements[6],hor=this.cy-this.f*up/Math.max(.00001,Math.sqrt(1-up*up));
    for(let y=0;y<h;y++){
      const top=y<hor,src=top?sky:ground;
      let u=Math.min(1,Math.abs(hor-y)/(top?h*.78:Math.max(24,this.f*camera.position.y/Math.min(this.far*.7,58+camera.position.y*3.5))));
      u=top?u*.91:u;
      const r=this.haze[0]+u*(src[0]-this.haze[0]),g=this.haze[1]+u*(src[1]-this.haze[1]),b=this.haze[2]+u*(src[2]-this.haze[2]);
      this.rgba.fill(0xff000000 | b<<16 | g<<8 | r,y*w,(y+1)*w);
    }
    const inst=view.clone(),mv=view.clone(),local=view.clone();
    const draw=(mesh,matrix,id)=>{
      const geo=mesh.geometry,bs=geo.boundingSphere;
      mv.multiplyMatrices(view,matrix);
      const t=mv.elements,p=bs.center;
      const d=-(t[2]*p.x+t[6]*p.y+t[10]*p.z+t[14]);
      const r=bs.radius*matrix.getMaxScaleOnAxis();
      if(d+r<.16||d-r>this.far||r<.0001||r*this.f<d*(focus?(tier==="low"?2.75:1.88):1.05))return;
      const x=t[0]*p.x+t[4]*p.y+t[8]*p.z+t[12];
      if(Math.abs(x)>(d+r)*Math.max(w-this.cx,this.cx)/this.f+r)return;
      const y=t[1]*p.x+t[5]*p.y+t[9]*p.z+t[13];
      if(Math.abs(y)>(d+r)*Math.max(h-this.cy,this.cy)/this.f+r)return;
      if(focus&&d>48&&r<.7||this.moving&&d>31&&r<.37||focus&&d>72&&r<2)return;
      this.mesh(mesh,t,matrix.elements,id,d,r);
    };
    const contacts=[];
    const visit=obj=>{
      if(!obj.isMesh||!obj.geometry.attributes.position||obj.material?.visible===false||obj.material?.opacity<.25)return;
      const geo=obj.geometry;
      if(!geo.boundingSphere)geo.computeBoundingSphere();
      if(obj.isInstancedMesh){
        const arr=obj.instanceMatrix.array;
        const coarse=!!obj.userData.instances;
        if(pilot&&coarse&&obj.count>100){
          let groups=this.cells.get(obj);
          if(!groups){
            const grid=new Map();
            for(let j=0;j<obj.count;j++){
              const a=j*16,x=arr[a+12],z=arr[a+14],big=Math.max(Math.abs(arr[a])+Math.abs(arr[a+8]),Math.abs(arr[a+2])+Math.abs(arr[a+10]))>45;
              const i=Math.floor(x/35),k=Math.floor(z/35),key=big?'*':i+','+k;
              if(!grid.has(key))grid.set(key,{x:i*35+17.5,z:k*35+17.5,big,ids:[]});
              grid.get(key).ids.push(j)
            }
            this.cells.set(obj,groups=[...grid.values()]);
          }
          for(const cell of groups){
            if(!cell.big){
              const dx=cell.x-camera.position.x,dz=cell.z-camera.position.z;
              if(dx*dx+dz*dz>(this.far+42)**2)continue;
              const z=-(view.elements[2]*dx+view.elements[10]*dz);
              if(z< -65||Math.abs(view.elements[0]*dx+view.elements[8]*dz)>Math.max(0,z+60)*w*.5/this.f+65)continue;
            }
            for(let j of cell.ids){
              const k=j*16;
              if(focus&&!cell.big&&camera.position.z>390&&camera.position.z<408&&arr[k+14]<375&&arr[k+13]<14&&Math.abs(arr[k+12]-290)>10)continue;
              inst.fromArray(arr,k);draw(obj,inst,j)
            }
          }
          return;
        }
        for(let i=0;i<obj.count;i++){
          const a=i*16;
          if(coarse&&camera.position.y<65&&(Math.abs(arr[a+12]-camera.position.x)>235||Math.abs(arr[a+14]-camera.position.z)>235)&&Math.abs(arr[a])+Math.abs(arr[a+8])+Math.abs(arr[a+10])<100)continue;
          inst.fromArray(arr,a);local.multiplyMatrices(obj.matrixWorld,inst);
          draw(obj,local,i);
        }
      }else draw(obj,obj.matrixWorld,-1);
    };
    scene.traverseVisible(obj=>obj.material?.userData?.contact?contacts.push(obj):visit(obj));
    for(const obj of contacts)visit(obj);
    if(pilot&&this.local&&tier!=="low"&&(still||tier==="high"))this.ambient(w,h);
    this.paint.putImageData(this.image,0,0);
    this.ctx.setTransform(1,0,0,1,0,0);
    this.ctx.drawImage(this.target,0,0,this.domElement.width,this.domElement.height);
  }
  ambient(w,h){
    const z=this.z,buf=this.rgba;
    for(let y=6;y<h-6;y++)for(let x=6,i=y*w+x;x<w-6;x++,i++){
      let depth=z[i];if(depth<.018)continue;
      let d=Math.min(6,1+(70*depth|0)),v=w*d;
      const m=depth*depth;
      let occ=0;
      for(let j=0;j<4;j++){
        const r=z[i+(j===0?d:j===1?-d:j===2?v:-v)]-depth;
        if(r>m*.08&&r<m*2.75)occ+=Math.min(1,r/(m*.36))*(1-r/(2.75*m))
      }
      if(occ>.01){
        const c=buf[i],f=1-.085*occ;
        buf[i]=0xff000000|((c&255)*f)|((c>>8&255)*f)<<8|((c>>16&255)*f)<<16;
      }
    }
  }
  mesh(obj,t,world,id,distance,radius){
    const geo=obj.geometry,attr=geo.attributes,idx=geo.index?.array;
    const m=Array.isArray(obj.material)?obj.material[0]:obj.material;
    const pos=attr.position.array,n=pos.length/3,N=idx?.length||n;
    if(!m||!n)return;
    const col=attr.color?.array,cc=attr.color?.itemSize;
    const mult=obj.instanceColor?.array,mat=m.color;
    const r=(mat?.r??1)*(mult?mult[id*3]:1),g=(mat?.g??1)*(mult?mult[id*3+1]:1),b=(mat?.b??1)*(mult?mult[id*3+2]:1);
    const light=m.emissiveIntensity>.34&&m.emissive?.getHex()>0;
    this.closed=this.local&&m.side===0&&(geo.type==="BoxGeometry"||geo.type==="CylinderGeometry"||geo.type==="SphereGeometry");
    this.contact=m.userData?.contact;
    const tex=(m.map&&(m.transparent||m.alphaTest>0||m.map.isCanvasTexture))?this.texture(m.map):null;
    const uv=tex?attr.uv?.array:attr.aCell?.array||attr.aRoad?.array;
    const stride=attr.aRoad?4:2;
    const kind=tex&&uv?1:attr.aRoad?2:attr.aCell?3:0;
    if(this.tmp.length<n*5)this.tmp=new Float32Array(n*5+1024);
    const v=this.tmp;
    for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=5){
      const x=pos[j],y=pos[j+1],z=pos[j+2];
      v[k]=x*t[0]+y*t[4]+z*t[8]+t[12];
      v[k+1]=x*t[1]+y*t[5]+z*t[9]+t[13];
      v[k+2]=-(x*t[2]+y*t[6]+z*t[10]+t[14]);
      v[k+3]=uv?uv[i*stride]:0;v[k+4]=uv?uv[i*stride+1]:0;
    }
    const lut=this.table,far=this.far,tint=this.tint,haze=this.haze;
    const wMax=Math.max(this.cx,this.w-this.cx)/this.f,hMax=Math.max(this.cy,this.h-this.cy)/this.f;
    const start=geo.drawRange?.start||0,end=Math.min(N,start+(geo.drawRange?.count??Infinity));
    for(let j=start;j+2<end;j+=3){
      const a=idx?idx[j]:j,b1=idx?idx[j+1]:j+1,c=idx?idx[j+2]:j+2;
      const A=a*5,B=b1*5,C=c*5;
      const da=v[A+2],db=v[B+2],dc=v[C+2];
      const max=Math.max(da,db,dc),min=Math.min(da,db,dc);
      if(max<.16||min>far)continue;
      const x=v[A],y=v[A+1],x1=v[B],y1=v[B+1],x2=v[C],y2=v[C+1];
      if(Math.min(x,x1,x2)>max*wMax||Math.max(x,x1,x2)<-max*wMax||Math.min(y,y1,y2)>max*hMax||Math.max(y,y1,y2)<-max*hMax)continue;
      const a3=a*3,aa=b1*3,bb=c*3;
      const dx=pos[aa]-pos[a3],dy=pos[aa+1]-pos[a3+1],dz=pos[aa+2]-pos[a3+2];
      const ex=pos[bb]-pos[a3],ey=pos[bb+1]-pos[a3+1],ez=pos[bb+2]-pos[a3+2];
      const u=dx*world[0]+dy*world[4]+dz*world[8],v1=dx*world[1]+dy*world[5]+dz*world[9],w1=dx*world[2]+dy*world[6]+dz*world[10];
      const U=ex*world[0]+ey*world[4]+ez*world[8],V=ex*world[1]+ey*world[5]+ez*world[9],W=ex*world[2]+ey*world[6]+ez*world[10];
      const nx=v1*W-w1*V,ny=w1*U-u*W,nz=u*V-v1*U;
      const l=Math.sqrt(nx*nx+ny*ny+nz*nz);
      if(l===0||l*this.f*this.f<min*min*.12)continue;
      const direct=(-.55*nx+.76*ny+.47*nz)/l;
      let shade=light?1:this.local?.65+.43*Math.max(0,direct):.67+.33*Math.max(0,direct);
      if(this.local&&world[12]>190&&world[12]<346&&Math.abs(world[12]-290)>7&&world[14]>375&&world[14]<390&&world[13]<3.65)shade*=.70;
      const fog=this.local?Math.min(.9,Math.max(0,((da+db+dc)*.333-12)/186)):Math.min(.91,Math.max(0,((da+db+dc)*.333-55)/(far*.82)));
      const k=col?a*cc:0;
      const R=lut[Math.min(4095,4095*r*(col?col[k]:1))|0],G=lut[Math.min(4095,4095*g*(col?col[k+1]:1))|0],Z=lut[Math.min(4095,4095*b*(col?col[k+2]:1))|0];
      const red=(light?255:Math.min(255,R*shade*tint[0]))*(1-fog)+haze[0]*fog;
      const green=(light?210:Math.min(255,G*shade*tint[1]))*(1-fog)+haze[1]*fog;
      const blue=(light?135:Z*shade*tint[2])*(1-fog)+haze[2]*fog;
      const rgba=0xff000000 | blue<<16 | green<<8 | red;
      let mode=kind;
      if(mode===3&&(Math.abs(ny/l)>.5||!attr.aInfo||attr.aInfo.array[a3+2]<.5))mode=0;
      if(mode===2&&attr.aRoad.array[a*4+2]>=2.5)mode=0;
      if(min<.16)this.clip(v,A,B,C,rgba,mode,tex);
      else this.tri(v,A,B,C,rgba,mode,tex);
    }
  }
  clip(v,A,B,C,color,kind,tex){
    const p=[];
    for(const [i,j] of [[A,B],[B,C],[C,A]]){
      const z=v[i+2],z2=v[j+2];
      if(z>=.16)for(let k=0;k<5;k++)p.push(v[i+k]);
      if((z>=.16)!==(z2>=.16)){
        const t=(.16-z)/(z2-z);
        for(let k=0;k<5;k++)p.push(v[i+k]+(v[j+k]-v[i+k])*t);
      }
    }
    for(let j=5;j+5<p.length;j+=5)this.tri(p,0,j,j+5,color,kind,tex);
  }
  tri(v,A,B,C,color,kind,tex){
    const f=this.f,w=this.w,h=this.h;
    const ia=1/v[A+2],ib=1/v[B+2],ic=1/v[C+2];
    const x0=this.cx+v[A]*ia*f,y0=this.cy-v[A+1]*ia*f;
    const x1=this.cx+v[B]*ib*f,y1=this.cy-v[B+1]*ib*f;
    const x2=this.cx+v[C]*ic*f,y2=this.cy-v[C+1]*ic*f;
    const xLo=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),xHi=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)));
    const yLo=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),yHi=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)));
    if(xLo>xHi||yLo>yHi)return;
    const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
    if(Math.abs(det)<.045||this.closed&&det>0)return;
    const ax=(y1-y2)/det,ay=(x2-x1)/det,bx=(y2-y0)/det,by=(x0-x2)/det;
    const ua=v[A+3]*ia,ub=v[B+3]*ib,uc=v[C+3]*ic,va=v[A+4]*ia,vb=v[B+4]*ib,vc=v[C+4]*ic;
    const z=this.z,buf=this.rgba,level=this.level;
    for(let y=yLo;y<=yHi;y++){
      let a=ax*(xLo-x2)+ay*(y-y2),b=bx*(xLo-x2)+by*(y-y2);
      for(let x=xLo,p=y*w+xLo;x<=xHi;x++,p++,a+=ax,b+=bx){
        const c=1-a-b;
        if(a<-.00001||b<-.00001||c<-.00001)continue;
        const q=a*ia+b*ib+c*ic;
        if(q<z[p])continue;
        let px=color;
        if(kind){
          const s=(a*ua+b*ub+c*uc)/q,t=(a*va+b*vb+c*vc)/q;
          if(kind===1){
            const j=(Math.min(tex.w-1,Math.max(0,(s*tex.w)|0))+tex.w*Math.min(tex.h-1,Math.max(0,((tex.flip?1-t:t)*tex.h)|0)))*4;
            const rgba=tex.buf;
            if(this.contact){
              if(rgba[j+3]<8)continue;
              let prev=buf[p],f=1-rgba[j+3]*(this.contact===2?.00069:.00153);
              buf[p]=0xff000000|((prev&255)*f)|((prev>>8&255)*f)<<8|((prev>>16&255)*f)<<16;continue;
            }
            if(rgba[j+3]<105)continue;
            px=0xff000000|(rgba[j+2]*(color>>>16&255)/255)<<16|(rgba[j+1]*(color>>>8&255)/255)<<8|rgba[j]*(color&255)/255;
          }else if(kind===2){
            const u=Math.abs(s-.5);
            if((u>.458&&u<.48)||(u<.013&&Math.abs(t%9)<4.3))px=level>.75?0xff8e8173:0xffdde9ec;
          }else{
            const u=s-Math.floor(s),v2=t-Math.floor(t);
            if(u>.22&&u<.78&&v2>.28&&v2<.82)px=level>.75?((Math.floor(s)*11+Math.floor(t)*37)%7<2?0xff9fd7fa:0xff392622):0xff816852;
          }
        }
        z[p]=q;buf[p]=px;
      }
    }
  }
};
