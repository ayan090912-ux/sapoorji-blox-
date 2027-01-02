"""Checked bridge to the pinned standalone game; keep all legacy movement and collisions."""
def adapt(game):
    def edit(old,new):
        nonlocal game
        assert game.count(old)==1,old
        game=game.replace(old,new)
    def after(a,b): edit(a,a+b)
    after('function s(L,F,U,y,m,R,p){','if(window.Street.pick(w)&&U>D&&F<d+1.8)return;')
    after('function o(L,F,U,y,m,R=1,p=1){','if(window.Street.pick(w)&&y>=D)return;')
    edit('for(let O of Q4)if(O.t===0)for','for(let O of Q4)if(O.t===0&&!window.Street.pick(O))for')
    after('function ZI(){let w=[];for(let A of Q4)for(let B of[-1,1]){','if(B>0&&window.Street.pick(A))continue;')
    after('function v(k,q,AA,_,MA,hA,W,mA,oA=0,uA=0,HA=0,FA=1){','if(window.Street.replaced(q,AA,_,MA,W))return;')
    edit('let C=Math.hypot(e,Q);if(y0)','let C=Math.hypot(e,Q),tour=street.input(C||E1||y0||!s4||G8(),w,B);if(tour)C=1;if(y0)')
    edit('if(f){let n=G8();n&&(Z1.speed=0);','if(tour){E0=E=tour;a0=a=0}if(f){let n=G8();n&&(Z1.speed=0);')
    edit('if(X7.move(J1.position),B4.render(q1,J1),B9','if(street.frame(G4,B),X7.move(J1.position),B4.render(q1,J1),street.measured(w),B9')
    for xy in ['o1,x1','H.x,H.z']:
        a='JQ('+xy+')??f7('+xy+')'
        edit(a,'window.Street.floor('+xy+')??'+a)
    edit('eA=f4(tA,j,.15)?.177:Z?.293:C0(tA,j)||.126;', 'eA=window.Street.floor(tA,j)??(f4(tA,j,.15)?.177:Z?.293:C0(tA,j)||.126);')
    edit('B4.shadowMap.enabled=w,B4.shadowMap.needsUpdate=!0,x5(gA("time").value)',
         'B4.shadowMap.enabled=w,B4.shadowMap.needsUpdate=!0,street.quality(gA("graphics").value),x5(gA("time").value)')
    loop='h4?requestAnimationFrame(Ma):B4.setAnimationLoop(Ma);'
    edit(loop,'''const street=window.Street.mount({
        scene:q1,camera:J1,player:Q1,renderer:B4,software:h4,mobile:H3,blocks:Q4,world:C4,
        valid:(x,z)=>u0(x,z,C4.obstacles,.65),spawn:J5,turn:a=>{c4=a;V0=-.12;A3=4.35},
        day:()=>x5("day"),phase:()=>X3,sun:B8,sky:eC,person:(c,i)=>b0(q1,c,a4[i%5],i%5),
        car:(k,c)=>oO(q1,k,c,h4),stop:()=>{E0=a0=0},
        T:{Group:VA,Box:qA,Cylinder:v1,Ico:d0,Plane:P1,Mesh:UA,Material:LA,Basic:g1,
        Instanced:D1,Object:d1,Vector:fA,Color:SA,Texture:p1,SRGB:b1,Double:L1}
    });'''+loop)
    return game
